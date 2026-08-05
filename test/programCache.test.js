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
        numero: number,
        nombre: `Programa ${number}`,
        ejeRector: 'Eje rector',
        ejeGeneral: 'Eje general',
        numeroIndicadores: number === 38 ? 1 : 0,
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

test('descarta la caché vencida o corrupta', () => {
    const storage = createStorage();
    const savedAt = 1000;
    writeProgramsCache(programs, { storage, now: savedAt });

    assert.equal(readProgramsCache({
        storage,
        now: savedAt + PROGRAM_CACHE_MAX_AGE_MS + 1
    }), null);

    storage.setItem('sira:programs-with-indicators:v4', '{contenido inválido');
    assert.equal(readProgramsCache({ storage, now: savedAt }), null);
});

test('descarta datos cacheados con una estructura interna inválida', () => {
    const storage = createStorage();
    const invalidPrograms = [{ numero: 38, numeroIndicadores: 1, indicadores: [{ id: '4' }] }];
    writeProgramsCache(invalidPrograms, { storage, now: 1000 });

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
