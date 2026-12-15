import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    loadProgramsCatalog,
    mergeCatalogWithPrograms,
    normalizeIndicatorsData,
    normalizeProgramsData
} from '../js/api.js';
import { programCatalog } from '../js/catalog.js';

const programsPayload = JSON.parse(readFileSync(
    new URL('../ejemplo json/api-programas.json', import.meta.url),
    'utf8'
));
const indicatorsPayload = JSON.parse(readFileSync(
    new URL('../ejemplo json/api-indicadores.json', import.meta.url),
    'utf8'
));

test('normaliza el catálogo de programas de producción', () => {
    const programs = normalizeProgramsData(programsPayload);
    const program = programs.find(item => item.numero === 38);

    assert.equal(programs.length, 4);
    assert.deepEqual(program, {
        id: 38,
        tipo: 'sectoriales',
        key: 'sectoriales:38',
        numero: 38,
        nombre: 'Para la Igualdad entre Mujeres y Hombres',
        ejeRector: 'Ejes Transversales',
        ejeGeneral: 'Igualdad e Inclusión',
        numeroIndicadores: 4,
        indicadores: []
    });
});

test('acepta programas directos sin ejes y conserva una identidad compuesta', () => {
    const [program] = normalizeProgramsData({
        data: [{
            id: 'norte',
            numero: 1,
            nombre: 'Programa Regional Norte',
            eje_general: null,
            eje_rector: null,
            numero_indicadores: 2
        }]
    }, 'regionales');

    assert.equal(program.id, 'norte');
    assert.equal(program.tipo, 'regionales');
    assert.equal(program.key, 'regionales:norte');
    assert.equal(program.ejeRector, null);
    assert.equal(program.ejeGeneral, null);
});

test('normaliza la ubicación del programa 24 y el nombre corto del Eje Rector', () => {
    const [program] = normalizeProgramsData({
        data: [{
            numero: 24,
            nombre: 'Servicios públicos de calidad',
            eje_general: 'Infraestructura y Ordenamiento Territorial',
            eje_rector: 'Desarrollo Regional Sostenible para el Bienestar',
            numero_indicadores: 0
        }]
    });

    assert.equal(program.nombre, 'Servicios públicos de calidad');
    assert.equal(program.ejeGeneral, 'Infraestructura y Ordenamiento Territorial');
    assert.equal(program.ejeRector, 'Desarrollo Regional Sostenible');
});

test('normaliza indicadores anidados y deriva sus métricas', () => {
    const indicators = normalizeIndicatorsData(indicatorsPayload, 38);
    const first = indicators[0];

    assert.equal(indicators.length, 4);
    assert.equal(first.id, '4');
    assert.equal(first.programaNumero, 38);
    assert.equal(first.objetivoEspecifico, 'O.E. 1: Fortalecer la igualdad sustantiva entre mujeres y hombres.');
    assert.equal(first.sentido, 'Descendente');
    assert.equal(first.unidad, 'Razón');
    assert.equal(first.siglas, null);
    assert.deepEqual(first.dependencia, {
        nombre: 'Instituto para la Mujer Nayarita',
        siglas: 'INMUNAY'
    });
    assert.equal(first.usuarioResponsable, 'enlace de indicadores de INMUNAY');
    assert.equal(first.lineaBase, 3.3);
    assert.equal(first.lineaBaseAnio, 2021);
    assert.equal(first.meta2027, 3);
    assert.equal(first.resultadoAnual, 3.04);
    assert.equal(first.metaAnual, 3.1);
    assert.equal(first.avanceProgramado, '102.0');
    assert.equal(first.avanceMeta, '86.7');
    assert.deepEqual(first.historico.map(point => point.anio), [2021, 2022, 2023, 2024, 2025, 2026, 2027]);
    assert.equal(first.historico[0].tipo, 'base');
    assert.equal(first.historico[0].fechaReporte, '2026-07-20');
    assert.equal(first.historico.at(-1).resultado, null);
});

test('identifica las fichas oficiales sin asumir su formato', () => {
    const indicators = normalizeIndicatorsData(indicatorsPayload, 38);

    assert.equal(indicators[0].fichaTecnica, false);
    assert.equal(indicators[0].fichaUrl, null);
    assert.equal(indicators[3].fichaTecnica, true);
    assert.match(indicators[3].fichaUrl, /\.pdf$/);
});

test('acepta indicadores sin dependencia asignada', () => {
    const payload = structuredClone(indicatorsPayload);
    payload.data[0].dependencia = null;

    const [indicator] = normalizeIndicatorsData(payload, 38);

    assert.equal(indicator.dependencia, null);
});

test('conserva indicadores válidos e informa registros incompletos', () => {
    const payloadWithoutObjective = structuredClone(indicatorsPayload);
    const payloadWithoutResponsibleUser = structuredClone(indicatorsPayload);
    delete payloadWithoutObjective.data[0].objetivo_especifico;
    delete payloadWithoutResponsibleUser.data[0].usuario_responsable;

    const withoutObjective = normalizeIndicatorsData(payloadWithoutObjective, 38);
    const withoutResponsible = normalizeIndicatorsData(payloadWithoutResponsibleUser, 38);

    assert.equal(withoutObjective.length, indicatorsPayload.data.length - 1);
    assert.match(withoutObjective.normalizationIssues[0].message, /objetivo_especifico/i);
    assert.equal(withoutResponsible.length, indicatorsPayload.data.length - 1);
    assert.match(withoutResponsible.normalizationIssues[0].message, /usuario_responsable/i);
});

test('rechaza respuestas sin el envoltorio data', () => {
    assert.throws(() => normalizeProgramsData(programsPayload.data), /lista de programas/i);
    assert.throws(() => normalizeIndicatorsData(indicatorsPayload.data, 38), /lista de indicadores/i);
});

test('rechaza programas repetidos y omite indicadores repetidos', () => {
    const duplicatePrograms = { data: [programsPayload.data[0], programsPayload.data[0]] };
    const duplicateIndicators = { data: [indicatorsPayload.data[0], indicatorsPayload.data[0]] };

    assert.throws(() => normalizeProgramsData(duplicatePrograms), /repetido/i);
    const indicators = normalizeIndicatorsData(duplicateIndicators, 38);
    assert.equal(indicators.length, 1);
    assert.match(indicators.normalizationIssues[0].message, /repetido/i);
});

test('omite años fuera de rango antes de construir las gráficas', () => {
    const payload = structuredClone(indicatorsPayload);
    payload.data[0].resultados[0].anio = '1800';

    const indicators = normalizeIndicatorsData(payload, 38);
    assert.equal(indicators.length, indicatorsPayload.data.length - 1);
    assert.match(indicators.normalizationIssues[0].message, /año válido/i);
});

test('la pantalla principal consulta únicamente el catálogo de programas', async t => {
    const requests = [];
    const payload = {
        data: programCatalog.map(program => ({
            numero: program.numero,
            nombre: program.nombre,
            eje_general: program.ejeGeneral,
            eje_rector: program.ejeRector,
            numero_indicadores: program.numero === 38 ? 4 : 0
        }))
    };
    const originalFetch = globalThis.fetch;
    t.after(() => {
        globalThis.fetch = originalFetch;
    });
    globalThis.fetch = async url => {
        requests.push(String(url));
        return Response.json(payload);
    };

    const programs = await loadProgramsCatalog({ baseUrl: 'https://api.example.test/' });

    assert.equal(programs.length, 40);
    assert.equal(programs.find(program => program.numero === 38).numeroIndicadores, 4);
    assert.deepEqual(requests, ['https://api.example.test/api/consulta/programas']);
});

test('acepta el catálogo dinámico publicado por la API oficial', async t => {
    const originalFetch = globalThis.fetch;
    t.after(() => {
        globalThis.fetch = originalFetch;
    });
    globalThis.fetch = async () => Response.json({ data: programsPayload.data });

    const programs = await loadProgramsCatalog({ baseUrl: 'https://api.example.test' });
    assert.equal(programs.length, programsPayload.data.length);
});

test('la API oficial prevalece sobre el catálogo local', () => {
    const apiPrograms = normalizeProgramsData(programsPayload);
    const program38 = apiPrograms.find(program => program.numero === 38);
    program38.indicadores = normalizeIndicatorsData(indicatorsPayload, 38);

    const programs = mergeCatalogWithPrograms(programCatalog, [program38]);

    assert.equal(programs.length, 1);
    assert.equal(programs[0].nombre, program38.nombre);
    assert.equal(programs[0].ejeRector, program38.ejeRector);
    assert.equal(programs[0].indicadores.length, 4);
});

test('acepta altas oficiales sin exigir una copia local previa', () => {
    const programs = mergeCatalogWithPrograms(programCatalog, [{
        id: 999,
        tipo: 'sectoriales',
        key: 'sectoriales:999',
        numero: 999,
        nombre: 'Nuevo programa oficial',
        ejeRector: 'Nuevo eje',
        ejeGeneral: 'Nueva agrupación',
        numeroIndicadores: 0,
        indicadores: []
    }]);

    assert.equal(programs.length, 1);
    assert.equal(programs[0].nombre, 'Nuevo programa oficial');
});
