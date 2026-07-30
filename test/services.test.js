import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { fetchOfficialFicha, fichaFileName, generatedFichaBlob } from '../js/services/fichaService.js';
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

    const content = await generatedFichaBlob(program, indicator).text();
    assert.match(content, /Ficha técnica del indicador/);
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
        return new Response(isPdf ? '%PDF-1.7' : 'xlsx', {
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
    assert.equal(await xlsx.blob.text(), 'xlsx');
    assert.match(requests[0], /^https:\/\/api\.example\.test\/api\/consulta\/ficha\?url=/);
    assert.match(requests[1], /^\/api\/consulta\/ficha\?url=/);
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
