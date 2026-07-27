import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { fichaFileName, generatedFichaBlob } from '../js/services/fichaService.js';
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
