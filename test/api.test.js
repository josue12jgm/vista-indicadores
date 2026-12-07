import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    loadProgramsCatalog,
    loadProgramsWithIndicators,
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

test('rechaza indicadores sin objetivo específico o usuario responsable', () => {
    const payloadWithoutObjective = structuredClone(indicatorsPayload);
    const payloadWithoutResponsibleUser = structuredClone(indicatorsPayload);
    delete payloadWithoutObjective.data[0].objetivo_especifico;
    delete payloadWithoutResponsibleUser.data[0].usuario_responsable;

    assert.throws(
        () => normalizeIndicatorsData(payloadWithoutObjective, 38),
        /objetivo_especifico/i
    );
    assert.throws(
        () => normalizeIndicatorsData(payloadWithoutResponsibleUser, 38),
        /usuario_responsable/i
    );
});

test('rechaza respuestas sin el envoltorio data', () => {
    assert.throws(() => normalizeProgramsData(programsPayload.data), /lista de programas/i);
    assert.throws(() => normalizeIndicatorsData(indicatorsPayload.data, 38), /lista de indicadores/i);
});

test('rechaza programas e indicadores repetidos', () => {
    const duplicatePrograms = { data: [programsPayload.data[0], programsPayload.data[0]] };
    const duplicateIndicators = { data: [indicatorsPayload.data[0], indicatorsPayload.data[0]] };

    assert.throws(() => normalizeProgramsData(duplicatePrograms), /repetido/i);
    assert.throws(() => normalizeIndicatorsData(duplicateIndicators, 38), /repetido/i);
});

test('rechaza años fuera de rango antes de construir las gráficas', () => {
    const payload = structuredClone(indicatorsPayload);
    payload.data[0].resultados[0].anio = '1800';

    assert.throws(() => normalizeIndicatorsData(payload, 38), /año válido/i);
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

test('consulta los indicadores por programa y omite programas vacíos', async t => {
    const requests = [];
    const programPayload = {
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
        if (String(url).endsWith('/api/consulta/programas')) {
            return new Response(JSON.stringify(programPayload), {
                headers: { 'content-type': 'application/json' }
            });
        }
        const payload = String(url).endsWith('/programa/38/indicadores') ? indicatorsPayload : { data: [] };
        return new Response(JSON.stringify(payload), {
            headers: { 'content-type': 'application/json' }
        });
    };

    const result = await loadProgramsWithIndicators({ baseUrl: 'https://api.example.test/' });
    const { programs } = result;

    assert.equal(programs.length, 40);
    assert.deepEqual(result.failedProgramNumbers, []);
    assert.equal(programs.find(program => program.numero === 38).indicadores.length, 4);
    assert.deepEqual(programs.find(program => program.numero === 22).indicadores, []);
    assert.deepEqual(requests.sort(), [
        'https://api.example.test/api/consulta/programa/38/indicadores',
        'https://api.example.test/api/consulta/programas'
    ]);
});

test('conserva resultados válidos cuando falla el detalle de un programa', async t => {
    const originalFetch = globalThis.fetch;
    t.after(() => {
        globalThis.fetch = originalFetch;
    });
    const payload = {
        data: programCatalog.map(program => ({
            numero: program.numero,
            nombre: program.nombre,
            eje_general: program.ejeGeneral,
            eje_rector: program.ejeRector,
            numero_indicadores: [22, 38].includes(program.numero) ? 1 : 0
        }))
    };
    globalThis.fetch = async url => {
        if (String(url).endsWith('/api/consulta/programas')) return Response.json(payload);
        if (String(url).endsWith('/programa/22/indicadores')) return new Response('', { status: 503 });
        return Response.json(indicatorsPayload);
    };

    const result = await loadProgramsWithIndicators({ baseUrl: 'https://api.example.test' });

    assert.deepEqual(result.failedProgramNumbers, [22]);
    assert.equal(result.programs.find(program => program.numero === 22).indicatorLoadError, true);
    assert.equal(result.programs.find(program => program.numero === 38).indicadores.length, 4);
});

test('rechaza un listado oficial incompleto antes de reemplazar la navegación', async t => {
    const originalFetch = globalThis.fetch;
    t.after(() => {
        globalThis.fetch = originalFetch;
    });
    globalThis.fetch = async () => Response.json({ data: programsPayload.data });

    await assert.rejects(
        loadProgramsWithIndicators({ baseUrl: 'https://api.example.test' }),
        /listado oficial está incompleto/i
    );
});

test('conserva el catálogo completo y agrega únicamente los indicadores disponibles', () => {
    const apiPrograms = normalizeProgramsData(programsPayload);
    const program38 = apiPrograms.find(program => program.numero === 38);
    program38.indicadores = normalizeIndicatorsData(indicatorsPayload, 38);

    const programs = mergeCatalogWithPrograms(programCatalog, [program38]);

    assert.equal(programs.length, 40);
    assert.equal(new Set(programs.map(program => program.ejeRector)).size, 5);
    assert.equal(new Set(programs.map(program => `${program.ejeRector}::${program.ejeGeneral}`)).size, 13);
    assert.equal(programs.find(program => program.numero === 22).nombre, 'Arte y Cultura');
    assert.equal(programs.find(program => program.numero === 35).nombre, 'Desarrollo integral de ciencia, tecnología e innovación para la competitividad');
    assert.equal(programs.find(program => program.numero === 24).ejeGeneral, 'Infraestructura y Ordenamiento Territorial');
    assert.equal(programs.find(program => program.numero === 38).indicadores.length, 4);
    assert.deepEqual(programs.find(program => program.numero === 37).indicadores, []);
});

test('rechaza programas de la API que no pertenecen al catálogo institucional', () => {
    assert.throws(
        () => mergeCatalogWithPrograms(programCatalog, [{ numero: 999, indicadores: [] }]),
        /no existe en el catálogo/i
    );
});
