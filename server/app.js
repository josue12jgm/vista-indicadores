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
const staticOptions = { etag: true, maxAge: '1h' };

app.use(compression());

app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

app.use('/api/consulta', consultaRouter);
app.use('/api/programas', programasRouter);
app.use('/api/indicadores', indicadoresRouter);
app.get('/vendor/chart.js', (_req, res) => res.sendFile(chartJsPath));
app.get('/vendor/jszip.js', (_req, res) => res.sendFile(jsZipPath));
app.use('/assets', express.static(path.join(rootDir, 'assets'), staticOptions));
app.use('/css', express.static(path.join(rootDir, 'css'), staticOptions));
app.use('/js', express.static(path.join(rootDir, 'js'), staticOptions));

app.get([
    '/',
    '/index.html',
    '/sectoriales',
    '/sectoriales/*',
    '/regionales',
    '/regionales/*',
    '/especiales',
    '/especiales/*',
    '/institucionales',
    '/institucionales/*',
    '/descargas',
    '/descargas/*',
    '/metodologia'
], (_req, res) => {
    res.sendFile(path.join(rootDir, 'index.html'));
});

export { app };
