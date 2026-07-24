import test from 'node:test';
import assert from 'node:assert/strict';
import {
    mergeCatalogWithIndicators,
    normalizeIndicatorsData,
    normalizeProgramsData
} from '../js/api.js';
import { programCatalog } from '../js/catalog.js';

function programFixture(overrides = {}) {
    return {
        numero: '1',
        nombre: 'Programa',
        ejeRector: 'Rector',
        ejeGeneral: 'General',
        indicadores: [{
            id: 'ind-1',
            nombre: 'Indicador',
            sentido: 'Ascendente',
            lineaBase: '5',
            meta2027: '20',
            FichaTecnica: true,
            fichaUrl: '/api/indicadores/ind-1/ficha',
            avance: '99.9',
            historico: [
                { anio: '2024', programado: '12', resultado: '10' },
                { anio: '2023', programado: 9, resultado: 8 },
                { anio: '2027', programado: 20, resultado: null }
            ]
        }],
        ...overrides
    };
}

function indicatorFixture(overrides = {}) {
    const [indicator] = programFixture().indicadores;
    return {
        ...indicator,
        programaNumero: '20',
        ...overrides
    };
}

test('normaliza números y ordena históricos de la API', () => {
    const [program] = normalizeProgramsData([programFixture()]);

    assert.equal(program.numero, 1);
    assert.equal(program.indicadores[0].resultadoAnual, 10);
    assert.equal(program.indicadores[0].metaAnual, 12);
    assert.equal(program.indicadores[0].avanceProgramado, '83.3');
    assert.equal(program.indicadores[0].avanceMeta, '33.3');
    assert.equal(program.indicadores[0].fichaTecnica, true);
    assert.equal(program.indicadores[0].fichaUrl, '/api/indicadores/ind-1/ficha');
    assert.ok(!('FichaTecnica' in program.indicadores[0]));
    assert.ok(!('avance' in program.indicadores[0]));
    assert.deepEqual(program.indicadores[0].historico.map(point => point.anio), [2023, 2024, 2027]);
});

test('rechaza años fuera de rango antes de construir una gráfica', () => {
    const fixture = programFixture();
    fixture.indicadores[0].historico[0].anio = 1000000000;

    assert.throws(() => normalizeProgramsData([fixture]), /año/i);
});

test('rechaza identificadores de indicadores repetidos', () => {
    const first = programFixture();
    const second = programFixture({ numero: 2 });

    assert.throws(() => normalizeProgramsData([first, second]), /repetido/i);
});

test('normaliza indicadores relacionados por número de programa', () => {
    const [indicator] = normalizeIndicatorsData([indicatorFixture()]);

    assert.equal(indicator.programaNumero, 20);
    assert.equal(indicator.resultadoAnual, 10);
    assert.equal(indicator.avanceProgramado, '83.3');
    assert.equal(indicator.avanceMeta, '33.3');
    assert.equal(indicator.fichaTecnica, true);
    assert.equal(indicator.fichaUrl, '/api/indicadores/ind-1/ficha');
    assert.ok(!('avance' in indicator));
    assert.deepEqual(indicator.historico.map(point => point.anio), [2023, 2024, 2027]);
});

test('usa la ficha local cuando la API no entrega un archivo oficial', () => {
    const [indicator] = normalizeIndicatorsData([
        indicatorFixture({ FichaTecnica: false, fichaUrl: null })
    ]);

    assert.equal(indicator.fichaTecnica, false);
    assert.equal(indicator.fichaUrl, null);
});

test('combina indicadores con el catálogo y conserva programas vacíos', () => {
    const indicators = normalizeIndicatorsData([indicatorFixture()]);
    const programs = mergeCatalogWithIndicators(programCatalog, indicators);

    assert.equal(programs.length, 40);
    assert.ok(programCatalog.every(program => !('indicadores' in program)));
    assert.deepEqual(programs.find(program => program.numero === 20).indicadores, indicators);
    assert.deepEqual(programs.find(program => program.numero === 19).indicadores, []);
});

test('rechaza indicadores asociados a programas fuera del catálogo', () => {
    const indicators = normalizeIndicatorsData([indicatorFixture({ programaNumero: 999 })]);

    assert.throws(
        () => mergeCatalogWithIndicators(programCatalog, indicators),
        /no existe en el catálogo/i
    );
});
