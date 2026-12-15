import compression from 'compression';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { consultaRouter } from './routes/consulta.routes.js';
import { indicadoresRouter } from './routes/indicadores.routes.js';
import { programasRouter } from './routes/programas.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const chartJsPath = path.join(rootDir, 'node_modules', 'chart.js', 'dist', 'chart.umd.min.js');
const jsZipPath = path.join(rootDir, 'node_modules', 'jszip', 'dist', 'jszip.min.js');
const app = express();
const staticOptions = { etag: true, maxAge: '5m' };

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
    res.set({
        'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Strict-Transport-Security': 'max-age=15552000',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY'
    });
    next();
});
app.use(compression());

app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

app.use('/api/consulta', consultaRouter);
app.use('/api/demo/programas', programasRouter);
app.use('/api/demo/indicadores', indicadoresRouter);
app.get('/vendor/chart.js', (_req, res) => res.sendFile(chartJsPath));
app.get('/vendor/jszip.js', (_req, res) => res.sendFile(jsZipPath));
app.use('/assets', express.static(path.join(rootDir, 'assets'), staticOptions));
app.use('/css', express.static(path.join(rootDir, 'css'), staticOptions));
app.use('/js', express.static(path.join(rootDir, 'js'), staticOptions));

app.get([
    '/',
    '/index.html',
    '/sectoriales',
    '/sectoriales/{*splat}',
    '/regionales',
    '/regionales/{*splat}',
    '/especiales',
    '/especiales/{*splat}',
    '/institucionales',
    '/institucionales/{*splat}',
    '/descargas',
    '/descargas/{*splat}',
    '/metodologia'
], (_req, res) => {
    res.sendFile(path.join(rootDir, 'index.html'));
});

export { app };
