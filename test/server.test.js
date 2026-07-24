import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeCatalogWithIndicators, normalizeIndicatorsData } from '../js/api.js';
import { programCatalog } from '../js/catalog.js';
import { app } from '../server/app.js';

test('sirve y comprime los indicadores que se asocian al catálogo estático', async t => {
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
    assert.match(page, /icon_names=csv,description,download,folder_zip,menu,monitoring/);
    assert.match(page, /<body class="sidebar-hidden">/);
    assert.match(page, /data-section="reportes"/);
    assert.doesNotMatch(page, /breadcrumb-progress/);
    assert.doesNotMatch(page, /id="breadcrumbs"|class="breadcrumbs"/);
    assert.equal((page.match(/class="identity-rule"/g) || []).length, 2);

    const indicatorsResponse = await fetch(`http://127.0.0.1:${port}/api/indicadores`, {
        headers: { 'Accept-Encoding': 'gzip' }
    });
    assert.equal(indicatorsResponse.status, 200);
    assert.equal(indicatorsResponse.headers.get('content-encoding'), 'gzip');

    const indicators = normalizeIndicatorsData(await indicatorsResponse.json());
    const programs = mergeCatalogWithIndicators(programCatalog, indicators);

    assert.equal(programs.length, 40);
    assert.ok(programs.every(program => Array.isArray(program.indicadores)));
});
