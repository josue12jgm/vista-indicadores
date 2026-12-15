import { Router } from 'express';

const DEFAULT_UPSTREAM_BASE_URL = 'https://sira.iplanay.gob.mx';
const DEFAULT_CACHE_TTL_MS = 60 * 1000;
const DEFAULT_TIMEOUT_MS = 10000;
const MAX_CACHE_ENTRIES = 64;
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_FICHA_BYTES = 20 * 1024 * 1024;
const DEFAULT_MAX_CONCURRENT_REQUESTS = 16;
const DEFAULT_RATE_LIMIT_MAX = 120;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60 * 1000;

class ProxyRequestError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

async function readBody(response, maxBytes) {
    const declaredLength = Number(response.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
        throw new ProxyRequestError(502, 'La respuesta del servicio SIRA excede el tamaño permitido');
    }
    if (!response.body) return Buffer.alloc(0);

    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
            await reader.cancel();
            throw new ProxyRequestError(502, 'La respuesta del servicio SIRA excede el tamaño permitido');
        }
        chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks, total);
}

function createCachedFetcher({ fetchImpl, cacheTtlMs, timeoutMs, now }) {
    const cache = new Map();
    const inFlight = new Map();

    return async function fetchResource(url, {
        cacheable = true,
        maxBytes = MAX_JSON_BYTES,
        allowedContentTypes = []
    } = {}) {
        const requestUrl = new URL(url);
        requestUrl.hash = '';
        const key = requestUrl.href;
        const cached = cache.get(key);
        if (cacheable && cached && cached.expiresAt >= now()) {
            return { ...cached.response, cacheStatus: 'hit' };
        }
        if (cached) cache.delete(key);

        if (cacheable && inFlight.has(key)) {
            const response = await inFlight.get(key);
            return { ...response, cacheStatus: 'shared' };
        }

        const request = (async () => {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), timeoutMs);

            try {
                const upstream = await fetchImpl(requestUrl, {
                    headers: { Accept: 'application/json, application/pdf, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/octet-stream' },
                    redirect: 'manual',
                    signal: controller.signal
                });
                if (upstream.status >= 300 && upstream.status < 400) {
                    throw new ProxyRequestError(502, 'El servicio SIRA devolvió una redirección no permitida');
                }
                const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
                if (upstream.ok && allowedContentTypes.length && !allowedContentTypes.some(type => contentType.toLowerCase().includes(type))) {
                    throw new ProxyRequestError(502, 'El servicio SIRA devolvió un formato inesperado');
                }
                const response = {
                    status: upstream.status,
                    contentType,
                    contentDisposition: upstream.headers.get('content-disposition'),
                    body: await readBody(upstream, maxBytes)
                };

                if (cacheable && upstream.ok) {
                    if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
                    cache.set(key, {
                        expiresAt: now() + cacheTtlMs,
                        response
                    });
                }
                return response;
            } finally {
                clearTimeout(timeout);
            }
        })();

        if (cacheable) inFlight.set(key, request);
        try {
            return { ...await request, cacheStatus: 'miss' };
        } finally {
            if (cacheable) inFlight.delete(key);
        }
    };
}

function sendUpstreamResponse(res, response) {
    res.status(response.status);
    res.set('Content-Type', response.contentType);
    res.set('X-SIRA-Cache', response.cacheStatus);
    if (response.contentDisposition) res.set('Content-Disposition', response.contentDisposition);
    res.send(response.body);
}

function sendProxyError(res, error) {
    const timedOut = error?.name === 'AbortError';
    res.status(timedOut ? 504 : (error?.status || 502)).json({
        error: timedOut
            ? 'La consulta al servicio SIRA tardó demasiado en responder'
            : (error instanceof ProxyRequestError
                ? error.message
                : 'No fue posible consultar el servicio SIRA')
    });
}

export function createConsultaRouter({
    upstreamBaseUrl = process.env.SIRA_API_BASE_URL || DEFAULT_UPSTREAM_BASE_URL,
    fetchImpl = globalThis.fetch,
    cacheTtlMs = DEFAULT_CACHE_TTL_MS,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    now = Date.now,
    maxConcurrentRequests = DEFAULT_MAX_CONCURRENT_REQUESTS,
    rateLimitMax = DEFAULT_RATE_LIMIT_MAX,
    rateLimitWindowMs = DEFAULT_RATE_LIMIT_WINDOW_MS
} = {}) {
    const router = Router();
    const upstreamBase = new URL(upstreamBaseUrl);
    if (!upstreamBase.pathname.endsWith('/')) upstreamBase.pathname += '/';
    const fetchResource = createCachedFetcher({ fetchImpl, cacheTtlMs, timeoutMs, now });
    const clients = new Map();
    let activeRequests = 0;

    router.use((req, res, next) => {
        const currentTime = now();
        const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
        const current = clients.get(clientKey);
        const client = !current || currentTime - current.startedAt >= rateLimitWindowMs
            ? { startedAt: currentTime, count: 0 }
            : current;
        client.count += 1;
        clients.set(clientKey, client);
        if (clients.size > 1000) clients.delete(clients.keys().next().value);

        if (client.count > rateLimitMax) {
            res.set('Retry-After', String(Math.ceil(rateLimitWindowMs / 1000)));
            res.status(429).json({ error: 'Se alcanzó el límite temporal de consultas' });
            return;
        }
        if (activeRequests >= maxConcurrentRequests) {
            res.status(503).json({ error: 'El servicio tiene demasiadas consultas simultáneas' });
            return;
        }

        activeRequests += 1;
        let released = false;
        const release = () => {
            if (released) return;
            released = true;
            activeRequests -= 1;
        };
        res.once('finish', release);
        res.once('close', release);
        next();
    });

    router.get('/programas', async (req, res) => {
        const filter = req.query.con_indicadores;
        if (filter !== undefined && filter !== '1') {
            res.status(400).json({ error: 'El parámetro con_indicadores debe ser 1' });
            return;
        }

        const url = new URL('api/consulta/programas', upstreamBase);
        if (filter === '1') url.searchParams.set('con_indicadores', '1');

        try {
            sendUpstreamResponse(res, await fetchResource(url, {
                allowedContentTypes: ['application/json']
            }));
        } catch (error) {
            sendProxyError(res, error);
        }
    });

    router.get('/programa/:numero/indicadores', async (req, res) => {
        const number = Number(req.params.numero);
        if (!Number.isInteger(number) || number <= 0) {
            res.status(400).json({ error: 'El número de programa no es válido' });
            return;
        }

        const url = new URL(`api/consulta/programa/${number}/indicadores`, upstreamBase);
        try {
            sendUpstreamResponse(res, await fetchResource(url, {
                allowedContentTypes: ['application/json']
            }));
        } catch (error) {
            sendProxyError(res, error);
        }
    });

    router.get('/ficha', async (req, res) => {
        if (typeof req.query.url !== 'string') {
            res.status(400).json({ error: 'La URL de la ficha es obligatoria' });
            return;
        }

        let url;
        try {
            url = new URL(req.query.url, upstreamBase);
        } catch {
            res.status(400).json({ error: 'La URL de la ficha no es válida' });
            return;
        }

        if (url.origin !== upstreamBase.origin || !url.pathname.startsWith('/storage/fichas_indicadores/')) {
            res.status(400).json({ error: 'La ficha solicitada no pertenece al servicio SIRA' });
            return;
        }

        try {
            sendUpstreamResponse(res, await fetchResource(url, {
                cacheable: false,
                maxBytes: MAX_FICHA_BYTES,
                allowedContentTypes: [
                    'application/pdf',
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'application/octet-stream'
                ]
            }));
        } catch (error) {
            sendProxyError(res, error);
        }
    });

    return router;
}

export const consultaRouter = createConsultaRouter();
