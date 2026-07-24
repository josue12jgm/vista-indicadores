import test from 'node:test';
import assert from 'node:assert/strict';
import {
    getIndicatorById,
    getIndicators,
    getProgramByNumber,
    getPrograms
} from '../server/services/programRepository.js';

test('reutiliza el catálogo precalculado y sus índices', () => {
    assert.strictEqual(getPrograms(), getPrograms());
    assert.strictEqual(getIndicators(), getIndicators());
    assert.strictEqual(getProgramByNumber('1'), getPrograms()[0]);
    assert.equal(getProgramByNumber('1abc'), null);
    assert.equal(getProgramByNumber('1.0'), null);
    assert.equal(getIndicatorById('inexistente'), null);
});

test('mantiene en gris todos los indicadores sin resultado', () => {
    const withoutResult = getIndicators().filter(indicator => indicator.resultadoAnual === null);

    assert.ok(withoutResult.length > 0);
    assert.ok(withoutResult.every(indicator =>
        indicator.avanceProgramado === null && indicator.semaforo === 'gray'
    ));
});
