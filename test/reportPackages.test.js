import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
    addHistoryCsvFiles,
    indicatorsWithHistory,
    indicatorsWithOfficialFicha,
    numberedFileName,
    reportPackageFileName
} from '../js/utils/reportPackages.js';

const indicators = [
    {
        nombre: 'Cobertura / avance',
        historico: [
            { anio: 2023, programado: 10, resultado: 9 },
            { anio: 2024, programado: 12, resultado: null }
        ]
    },
    { nombre: 'Sin datos', historico: [{ anio: 2024 }] },
    { nombre: 'Sin histórico', historico: [] }
];

test('identifica únicamente indicadores con datos históricos exportables', () => {
    assert.deepEqual(indicatorsWithHistory(indicators), [indicators[0]]);
});

test('identifica únicamente indicadores con ficha oficial registrada', () => {
    const official = { fichaTecnica: true, fichaUrl: '/storage/ficha.xlsx' };
    const available = [
        official,
        { fichaTecnica: false, fichaUrl: null },
        { fichaTecnica: true, fichaUrl: '' }
    ];

    assert.deepEqual(indicatorsWithOfficialFicha(available), [official]);
});

test('crea un CSV independiente y numerado dentro del ZIP', async () => {
    const zip = new JSZip();
    assert.equal(addHistoryCsvFiles(zip, indicators), 1);

    const archive = await zip.generateAsync({ type: 'nodebuffer' });
    const generatedZip = await JSZip.loadAsync(archive);
    const names = Object.keys(generatedZip.files);

    assert.deepEqual(names, ['01-Cobertura - avance.csv']);
    const csv = await generatedZip.file(names[0]).async('uint8array');
    assert.match(new TextDecoder('utf-16le').decode(csv), /2023;10;9/);
});

test('genera nombres estables para archivos y paquetes', () => {
    assert.equal(numberedFileName(1, 'ficha.html'), '02-ficha.html');
    assert.equal(reportPackageFileName(22, 'fichas'), 'programa-22-fichas-tecnicas.zip');
    assert.equal(reportPackageFileName(22, 'csv'), 'programa-22-csv-indicadores.zip');
});
