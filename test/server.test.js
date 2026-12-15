import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server/app.js';

test('sirve y comprime los indicadores de la API local demostrativa', async t => {
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
    });
    t.after(() => new Promise(resolve => server.close(resolve)));

    const { port } = server.address();
    const healthResponse = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.deepEqual(await healthResponse.json(), { status: 'ok' });

    const chartResponse = await fetch(`http://127.0.0.1:${port}/vendor/chart.js`);
    assert.equal(chartResponse.status, 200);
    assert.match(chartResponse.headers.get('content-type'), /javascript/);
    assert.match(await chartResponse.text(), /v4\.5\.1/);

    const zipResponse = await fetch(`http://127.0.0.1:${port}/vendor/jszip.js`);
    assert.equal(zipResponse.status, 200);
    assert.match(zipResponse.headers.get('content-type'), /javascript/);
    assert.match(await zipResponse.text(), /JSZip/);

    const pageResponse = await fetch(`http://127.0.0.1:${port}/`);
    const page = await pageResponse.text();
    assert.match(page, /src="\/vendor\/chart\.js"/);
    assert.match(page, /src="\/vendor\/jszip\.js"/);
    assert.match(page, /icon_names=csv,dark_mode,description,download,folder_zip,light_mode,menu,monitoring/);
    assert.match(page, /data-action="toggle-color-theme"/);
    assert.match(page, /<link rel="icon" type="image\/x-icon" href="\/assets\/images\/favicon\.ico">/);
    assert.match(page, /<body class="sidebar-hidden">/);
    assert.match(page, /data-section="portada">Inicio/);
    assert.match(page, /data-section="descargas">Descargas/);
    assert.match(page, /data-program-type="sectoriales">Sectoriales/);
    assert.match(page, /data-program-type="regionales">Regionales/);
    assert.match(page, /data-program-type="especiales">Especiales/);
    assert.match(page, /data-program-type="institucionales">Institucionales/);
    assert.doesNotMatch(page, /Próximamente|nav-status/);
    assert.equal(pageResponse.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(pageResponse.headers.get('x-frame-options'), 'DENY');
    assert.equal(pageResponse.headers.get('x-powered-by'), null);
    assert.match(pageResponse.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.doesNotMatch(page, /breadcrumb-progress/);
    assert.doesNotMatch(page, /id="breadcrumbs"|class="breadcrumbs"/);
    assert.equal((page.match(/class="identity-rule"/g) || []).length, 2);

    const directRouteResponse = await fetch(`http://127.0.0.1:${port}/sectoriales/38/4`);
    assert.equal(directRouteResponse.status, 200);
    assert.doesNotMatch(await directRouteResponse.text(), /id="breadcrumbs"|class="breadcrumbs"/);

    const faviconResponse = await fetch(`http://127.0.0.1:${port}/assets/images/favicon.ico`);
    const favicon = new Uint8Array(await faviconResponse.arrayBuffer());
    assert.equal(faviconResponse.status, 200);
    assert.match(faviconResponse.headers.get('content-type'), /image\/(?:x-icon|vnd\.microsoft\.icon)/);
    assert.deepEqual([...favicon.slice(0, 4)], [0, 0, 1, 0]);

    const legacyDemoResponse = await fetch(`http://127.0.0.1:${port}/api/indicadores`);
    assert.equal(legacyDemoResponse.status, 404);

    const indicatorsResponse = await fetch(`http://127.0.0.1:${port}/api/demo/indicadores`, {
        headers: { 'Accept-Encoding': 'gzip' }
    });
    assert.equal(indicatorsResponse.status, 200);
    assert.equal(indicatorsResponse.headers.get('content-encoding'), 'gzip');

    const indicators = await indicatorsResponse.json();
    assert.ok(Array.isArray(indicators));
    assert.ok(indicators.length > 0);
    assert.ok(indicators.every(indicator => Number.isInteger(indicator.programaNumero)));
});
