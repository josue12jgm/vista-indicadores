import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { createIndicatorController } from '../js/controllers/indicatorController.js';
import {
    fetchOfficialFicha,
    fichaFileName,
    generatedFichaBlob,
    generatedFichaFileName
} from '../js/services/fichaService.js';
import { createReportPackage } from '../js/services/reportPackageService.js';

const indicator = {
    id: 'ind-1',
    nombre: 'Índice / de prueba',
    sentido: 'Ascendente',
    unidad: 'Porcentaje',
    lineaBase: 5,
    meta2027: 10,
    metaAnual: 8,
    resultadoAnual: 7,
    avanceProgramado: 87.5,
    avanceMeta: 40,
    historico: [{ anio: 2024, programado: 8, resultado: 7 }]
};

const program = {
    numero: 20,
    nombre: 'Programa de prueba',
    ejeRector: 'Eje rector',
    ejeGeneral: 'Eje general',
    indicadores: [indicator]
};

test('el servicio de fichas genera nombres y documentos autocontenidos', async () => {
    assert.equal(fichaFileName(indicator.nombre, 'html'), 'ficha-tecnica-indice-de-prueba.html');
    assert.equal(generatedFichaFileName(indicator.nombre), 'resumen-no-oficial-indice-de-prueba.html');

    const content = await generatedFichaBlob(program, indicator).text();
    assert.match(content, /Resumen del indicador/);
    assert.match(content, /No sustituye la ficha técnica oficial/);
    assert.match(content, /Programa de prueba/);
    assert.match(content, /Índice \/ de prueba/);

    const contentWithThousands = await generatedFichaBlob(program, {
        ...indicator,
        lineaBase: 146911,
        meta2027: 220000,
        resultadoAnual: 208559
    }).text();
    assert.match(contentWithThousands, /146,911/);
    assert.match(contentWithThousands, /208,559/);
});

test('el servicio de reportes construye un ZIP sin depender de la interfaz', async () => {
    const progress = [];
    const result = await createReportPackage({
        type: 'csv',
        program,
        ZipConstructor: JSZip,
        onProgress: event => progress.push(event)
    });
    const zip = await JSZip.loadAsync(await result.archive.arrayBuffer());

    assert.equal(result.fileCount, 1);
    assert.equal(result.fileName, 'programa-20-csv-indicadores.zip');
    assert.equal(Object.keys(zip.files).length, 1);
    assert.ok(progress.some(event => event.phase === 'files'));
    assert.ok(progress.some(event => event.phase === 'compression'));
});

test('descarga fichas PDF y XLSX conservando su extensión', async t => {
    const originalFetch = globalThis.fetch;
    const requests = [];
    t.after(() => {
        globalThis.fetch = originalFetch;
    });
    globalThis.fetch = async url => {
        requests.push(String(url));
        const isPdf = decodeURIComponent(String(url)).endsWith('.pdf');
        return new Response(isPdf
            ? new TextEncoder().encode('%PDF-1.7')
            : new Uint8Array([0x50, 0x4B, 0x03, 0x04, 0x00]), {
            headers: {
                'content-type': isPdf ? 'application/pdf' : 'application/octet-stream'
            }
        });
    };

    const pdf = await fetchOfficialFicha(
        { fichaUrl: 'https://files.example.test/ficha.pdf' },
        'https://api.example.test'
    );
    const xlsx = await fetchOfficialFicha(
        { fichaUrl: '/storage/fichas_indicadores/ficha.xlsx' },
        ''
    );

    assert.equal(pdf.extension, 'pdf');
    assert.equal(pdf.blob.type, 'application/pdf');
    assert.equal(xlsx.extension, 'xlsx');
    assert.deepEqual(
        [...new Uint8Array(await xlsx.blob.arrayBuffer()).slice(0, 4)],
        [0x50, 0x4B, 0x03, 0x04]
    );
    assert.match(requests[0], /^https:\/\/api\.example\.test\/api\/consulta\/ficha\?url=/);
    assert.match(requests[1], /^\/api\/consulta\/ficha\?url=/);
});

test('rechaza fichas cuyo contenido no coincide con la extensión', async t => {
    const originalFetch = globalThis.fetch;
    t.after(() => {
        globalThis.fetch = originalFetch;
    });
    globalThis.fetch = async () => new Response('<html>Error</html>', {
        headers: { 'content-type': 'application/octet-stream' }
    });

    await assert.rejects(
        fetchOfficialFicha({ fichaUrl: '/storage/fichas_indicadores/ficha.pdf' }, ''),
        /no coincide con su formato/i
    );
});

test('el paquete de fichas conserva el formato del archivo oficial', async () => {
    const officialProgram = {
        ...program,
        indicadores: [{ ...indicator, fichaTecnica: true, fichaUrl: '/ficha.pdf' }]
    };
    const result = await createReportPackage({
        type: 'fichas',
        program: officialProgram,
        ZipConstructor: JSZip,
        fetchFicha: async () => ({
            blob: new TextEncoder().encode('%PDF-1.7'),
            extension: 'pdf'
        })
    });
    const zip = await JSZip.loadAsync(await result.archive.arrayBuffer());
    const [name] = Object.keys(zip.files);

    assert.match(name, /\.pdf$/);
    assert.equal(await zip.file(name).async('string'), '%PDF-1.7');
});

test('el paquete omite fichas nulas y descargas oficiales fallidas', async t => {
    const originalError = console.error;
    t.after(() => {
        console.error = originalError;
    });
    console.error = () => {};

    const mixedProgram = {
        ...program,
        indicadores: [
            { ...indicator, id: 'missing', nombre: 'Sin ficha', fichaTecnica: false, fichaUrl: null },
            { ...indicator, id: 'available', nombre: 'Ficha disponible', fichaTecnica: true, fichaUrl: '/available.xlsx' },
            { ...indicator, id: 'failed', nombre: 'Ficha no encontrada', fichaTecnica: true, fichaUrl: '/failed.pdf' }
        ]
    };
    const result = await createReportPackage({
        type: 'fichas',
        program: mixedProgram,
        ZipConstructor: JSZip,
        fetchFicha: async item => {
            if (item.id === 'failed') throw new Error('404');
            return { blob: new TextEncoder().encode('xlsx'), extension: 'xlsx' };
        }
    });
    const zip = await JSZip.loadAsync(await result.archive.arrayBuffer());
    const names = Object.keys(zip.files);

    assert.equal(result.fileCount, 1);
    assert.equal(result.skippedCount, 1);
    assert.deepEqual(names, ['01-ficha-tecnica-ficha-disponible.xlsx']);
    assert.equal(await zip.file(names[0]).async('string'), 'xlsx');
    assert.doesNotMatch(names.join(' '), /\.html$/);
});

test('el paquete no genera un ZIP vacío cuando fallan todas las fichas oficiales', async t => {
    const originalError = console.error;
    t.after(() => {
        console.error = originalError;
    });
    console.error = () => {};

    const unavailableProgram = {
        ...program,
        indicadores: [{ ...indicator, fichaTecnica: true, fichaUrl: '/failed.xlsx' }]
    };

    await assert.rejects(
        createReportPackage({
            type: 'fichas',
            program: unavailableProgram,
            ZipConstructor: JSZip,
            fetchFicha: async () => {
                throw new Error('404');
            }
        }),
        /No hay fichas técnicas disponibles/
    );
});

test('la descarga individual informa y permite cerrar una ficha ausente', async t => {
    const originalDocument = globalThis.document;
    t.after(() => {
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
    });

    let closeFocused = false;
    let downloadFocused = false;
    const closeButton = { focus: () => { closeFocused = true; } };
    const downloadButton = { focus: () => { downloadFocused = true; } };
    const alert = {
        hidden: true,
        querySelector: () => closeButton
    };
    const detail = { querySelector: () => downloadButton };
    globalThis.document = {
        getElementById: id => {
            if (id === 'missing-ficha-alert-ind-1') return alert;
            if (id === 'ficha-ind-1') return detail;
            return null;
        }
    };

    const controller = createIndicatorController({
        getSelectedProgram: () => ({
            ...program,
            indicadores: [{ ...indicator, fichaTecnica: false, fichaUrl: null }]
        }),
        apiBaseUrl: ''
    });

    await controller.downloadFicha('ind-1');
    assert.equal(alert.hidden, false);
    assert.equal(closeFocused, true);

    controller.closeMissingFichaAlert('ind-1');
    assert.equal(alert.hidden, true);
    assert.equal(downloadFocused, true);
});

test('una ficha oficial fallida ofrece un resumen no oficial sin descargarlo automáticamente', async t => {
    const originalDocument = globalThis.document;
    const originalFetch = globalThis.fetch;
    const originalError = console.error;
    t.after(() => {
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
        globalThis.fetch = originalFetch;
        console.error = originalError;
    });

    let fallbackFocused = false;
    const label = { textContent: '' };
    const button = {
        disabled: false,
        setAttribute() {},
        removeAttribute() {},
        querySelector: () => label
    };
    const detail = { querySelector: selector => selector === '[data-action="download-ficha"]' ? button : null };
    const errorAlert = {
        hidden: true,
        querySelector: () => ({ focus: () => { fallbackFocused = true; } })
    };
    globalThis.document = {
        getElementById: id => {
            if (id === 'ficha-ind-1') return detail;
            if (id === 'ficha-error-alert-ind-1') return errorAlert;
            return null;
        }
    };
    globalThis.fetch = async () => new Response('', { status: 503 });
    console.error = () => {};

    const controller = createIndicatorController({
        getSelectedProgram: () => ({
            ...program,
            indicadores: [{
                ...indicator,
                fichaTecnica: true,
                fichaUrl: '/storage/fichas_indicadores/ficha.pdf'
            }]
        }),
        apiBaseUrl: ''
    });

    await controller.downloadFicha('ind-1');

    assert.equal(errorAlert.hidden, false);
    assert.equal(fallbackFocused, true);
    assert.equal(label.textContent, 'Descargar ficha técnica');
});
