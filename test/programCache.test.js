import test from 'node:test';
import assert from 'node:assert/strict';
import {
    PROGRAM_CACHE_MAX_AGE_MS,
    clearProgramsCache,
    readProgramsCache,
    writeProgramsCache
} from '../js/services/programCache.js';

function createStorage() {
    const values = new Map();
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: key => values.delete(key)
    };
}

const programs = Array.from({ length: 40 }, (_, index) => {
    const number = index + 1;
    return {
        id: number,
        tipo: 'sectoriales',
        key: `sectoriales:${number}`,
        numero: number,
        nombre: `Programa ${number}`,
        ejeRector: 'Eje rector',
        ejeGeneral: 'Eje general',
        numeroIndicadores: number === 38 ? 1 : 0,
        indicatorsLoaded: true,
        indicatorsSavedAt: number === 38 ? 1000 : null,
        indicadores: number === 38
            ? [{
                id: '4',
                nombre: 'Indicador de prueba',
                objetivoEspecifico: 'Objetivo de prueba',
                usuarioResponsable: 'Enlace responsable',
                historico: []
            }]
            : []
    };
});

test('conserva y recupera programas durante la vigencia de la caché', () => {
    const storage = createStorage();
    const savedAt = 1000;

    assert.equal(writeProgramsCache(programs, { storage, now: savedAt }), true);
    assert.deepEqual(readProgramsCache({
        storage,
        now: savedAt + PROGRAM_CACHE_MAX_AGE_MS
    }), { programs, savedAt });
});

test('no renueva la vigencia del catálogo al guardar otro detalle', () => {
    const storage = createStorage();
    const catalogSavedAt = 1000;

    writeProgramsCache(programs, { storage, now: 2000, catalogSavedAt });

    assert.equal(readProgramsCache({
        storage,
        now: catalogSavedAt + PROGRAM_CACHE_MAX_AGE_MS + 1
    }), null);
});

test('descarta detalles vencidos sin perder un catálogo vigente', () => {
    const storage = createStorage();
    const now = PROGRAM_CACHE_MAX_AGE_MS + 2000;
    const loadedPrograms = programs.map(program => program.numero === 38
        ? { ...program, indicatorsLoaded: true, indicatorsSavedAt: 1000 }
        : program);

    writeProgramsCache(loadedPrograms, {
        storage,
        now,
        catalogSavedAt: now - 1000
    });
    const cached = readProgramsCache({ storage, now });
    const program = cached.programs.find(item => item.numero === 38);

    assert.equal(program.indicatorsLoaded, false);
    assert.deepEqual(program.indicadores, []);
});

test('acepta catálogos oficiales sin exigir exactamente 40 programas', () => {
    const storage = createStorage();
    const officialPrograms = programs.slice(0, 2);

    writeProgramsCache(officialPrograms, { storage, now: 1000 });

    assert.equal(readProgramsCache({ storage, now: 1001 }).programs.length, 2);
});

test('conserva catálogos con detalles pendientes de carga', () => {
    const storage = createStorage();
    const partialPrograms = programs.map(program => program.numero === 38
        ? { ...program, indicadores: [], indicatorsLoaded: false }
        : { ...program, indicatorsLoaded: true });

    assert.equal(writeProgramsCache(partialPrograms, { storage, now: 1000 }), true);
    assert.deepEqual(readProgramsCache({ storage, now: 1001 }), {
        programs: partialPrograms,
        savedAt: 1000
    });
});

test('permite IDs y números repetidos cuando pertenecen a tipos diferentes', () => {
    const storage = createStorage();
    const mixedPrograms = [...programs, {
        id: 38,
        tipo: 'regionales',
        key: 'regionales:38',
        numero: 38,
        nombre: 'Programa regional',
        ejeRector: null,
        ejeGeneral: null,
        numeroIndicadores: 0,
        indicadores: []
    }];

    assert.equal(writeProgramsCache(mixedPrograms, { storage, now: 1000 }), true);
    assert.deepEqual(readProgramsCache({ storage, now: 1001 })?.programs, mixedPrograms);
});

test('descarta la caché vencida o corrupta', () => {
    const storage = createStorage();
    const savedAt = 1000;
    writeProgramsCache(programs, { storage, now: savedAt });

    assert.equal(readProgramsCache({
        storage,
        now: savedAt + PROGRAM_CACHE_MAX_AGE_MS + 1
    }), null);

    storage.setItem('sira:programs-with-indicators:v6', '{contenido inválido');
    assert.equal(readProgramsCache({ storage, now: savedAt }), null);
});

test('descarta datos cacheados con una estructura interna inválida', () => {
    const storage = createStorage();
    const invalidPrograms = [{ numero: 38, numeroIndicadores: 1, indicadores: [{ id: '4' }] }];
    writeProgramsCache(invalidPrograms, { storage, now: 1000 });

    assert.equal(readProgramsCache({ storage, now: 1001 }), null);

    const invalidLoadState = programs.map(program => ({ ...program }));
    invalidLoadState[0].indicatorsLoaded = 'pendiente';
    writeProgramsCache(invalidLoadState, { storage, now: 1000 });
    assert.equal(readProgramsCache({ storage, now: 1001 }), null);
});

test('ignora de forma segura un almacenamiento no disponible', () => {
    const storage = {
        getItem() { throw new Error('Bloqueado'); },
        setItem() { throw new Error('Bloqueado'); },
        removeItem() { throw new Error('Bloqueado'); }
    };

    assert.equal(readProgramsCache({ storage }), null);
    assert.equal(writeProgramsCache(programs, { storage }), false);
    assert.doesNotThrow(() => clearProgramsCache({ storage }));
});
