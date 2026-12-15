import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createConsultaRouter } from '../server/routes/consulta.routes.js';

async function withServer(router, callback) {
    const app = express();
    app.use('/api/consulta', router);
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
    });

    try {
        await callback(`http://127.0.0.1:${server.address().port}`);
    } finally {
        await new Promise(resolve => server.close(resolve));
    }
}

test('el proxy consulta las rutas oficiales y reutiliza la respuesta durante un minuto', async () => {
    const requests = [];
    let currentTime = 1000;
    const router = createConsultaRouter({
        now: () => currentTime,
        fetchImpl: async url => {
            requests.push(String(url));
            return Response.json({ data: [{ numero: 38 }] });
        }
    });

    await withServer(router, async baseUrl => {
        const first = await fetch(`${baseUrl}/api/consulta/programas?con_indicadores=1`);
        const second = await fetch(`${baseUrl}/api/consulta/programas?con_indicadores=1`);

        assert.equal(first.headers.get('x-sira-cache'), 'miss');
        assert.equal(second.headers.get('x-sira-cache'), 'hit');
        assert.deepEqual(await second.json(), { data: [{ numero: 38 }] });
        assert.deepEqual(requests, [
            'https://sira.iplanay.gob.mx/api/consulta/programas?con_indicadores=1'
        ]);

        currentTime += 60 * 1000 + 1;
        await fetch(`${baseUrl}/api/consulta/programas?con_indicadores=1`);
        assert.equal(requests.length, 2);
    });
});

test('el proxy deduplica consultas simultáneas al mismo recurso', async () => {
    let requestCount = 0;
    const router = createConsultaRouter({
        fetchImpl: async () => {
            requestCount += 1;
            await new Promise(resolve => setTimeout(resolve, 10));
            return Response.json({ data: [] });
        }
    });

    await withServer(router, async baseUrl => {
        const responses = await Promise.all([
            fetch(`${baseUrl}/api/consulta/programas`),
            fetch(`${baseUrl}/api/consulta/programas`)
        ]);

        assert.equal(requestCount, 1);
        assert.deepEqual(
            responses.map(response => response.headers.get('x-sira-cache')).sort(),
            ['miss', 'shared']
        );
    });
});

test('el proxy valida programas y restringe las fichas al almacenamiento oficial', async () => {
    const requests = [];
    const router = createConsultaRouter({
        fetchImpl: async url => {
            requests.push(String(url));
            return new Response('xlsx', {
                headers: { 'content-type': 'application/octet-stream' }
            });
        }
    });

    await withServer(router, async baseUrl => {
        assert.equal((await fetch(`${baseUrl}/api/consulta/programa/invalido/indicadores`)).status, 400);
        assert.equal((await fetch(`${baseUrl}/api/consulta/ficha?url=${encodeURIComponent('https://example.test/file.xlsx')}`)).status, 400);

        const fileUrl = 'https://sira.iplanay.gob.mx/storage/fichas_indicadores/file.xlsx';
        const first = await fetch(`${baseUrl}/api/consulta/ficha?url=${encodeURIComponent(`${fileUrl}#primera`)}`);
        const second = await fetch(`${baseUrl}/api/consulta/ficha?url=${encodeURIComponent(`${fileUrl}#segunda`)}`);
        assert.equal(first.status, 200);
        assert.equal(second.status, 200);
        assert.equal(await first.text(), 'xlsx');
        assert.deepEqual(requests, [fileUrl, fileUrl]);
    });
});

test('el proxy no sigue redirecciones del upstream', async () => {
    const router = createConsultaRouter({
        fetchImpl: async () => new Response(null, {
            status: 302,
            headers: { location: 'http://127.0.0.1/private' }
        })
    });

    await withServer(router, async baseUrl => {
        const response = await fetch(`${baseUrl}/api/consulta/programas`);
        assert.equal(response.status, 502);
        assert.match((await response.json()).error, /redirección no permitida/);
    });
});

test('el proxy traduce un timeout del servicio SIRA a 504', async () => {
    const router = createConsultaRouter({
        timeoutMs: 5,
        fetchImpl: (_url, { signal }) => new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => reject(new DOMException('Timeout', 'AbortError')));
        })
    });

    await withServer(router, async baseUrl => {
        const response = await fetch(`${baseUrl}/api/consulta/programas`);
        assert.equal(response.status, 504);
        assert.match((await response.json()).error, /tardó demasiado/);
    });
});

test('el proxy rechaza HTML exitoso en endpoints JSON', async () => {
    const router = createConsultaRouter({
        fetchImpl: async () => new Response('<html>Error</html>', {
            headers: { 'content-type': 'text/html' }
        })
    });

    await withServer(router, async baseUrl => {
        const response = await fetch(`${baseUrl}/api/consulta/programas`);
        assert.equal(response.status, 502);
        assert.match((await response.json()).error, /formato inesperado/);
    });
});

test('el proxy respeta el prefijo configurado del upstream', async () => {
    const requests = [];
    const router = createConsultaRouter({
        upstreamBaseUrl: 'https://example.test/sira',
        fetchImpl: async url => {
            requests.push(String(url));
            return Response.json({ data: [] });
        }
    });

    await withServer(router, async baseUrl => {
        await fetch(`${baseUrl}/api/consulta/programas`);
    });
    assert.deepEqual(requests, ['https://example.test/sira/api/consulta/programas']);
});

test('el proxy limita la frecuencia por cliente', async () => {
    const router = createConsultaRouter({
        rateLimitMax: 1,
        fetchImpl: async () => Response.json({ data: [] })
    });

    await withServer(router, async baseUrl => {
        assert.equal((await fetch(`${baseUrl}/api/consulta/programas`)).status, 200);
        assert.equal((await fetch(`${baseUrl}/api/consulta/programas`)).status, 429);
    });
});
