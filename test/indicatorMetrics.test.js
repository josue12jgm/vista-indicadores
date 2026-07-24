import test from 'node:test';
import assert from 'node:assert/strict';
import {
    applyIndicatorMetrics,
    calculateProgress
} from '../js/utils/indicatorMetrics.js';

test('conserva los resultados ausentes como datos no disponibles', () => {
    const indicator = applyIndicatorMetrics({
        sentido: 'Ascendente',
        lineaBase: 10,
        metaAnual: 20,
        meta2027: 30,
        resultadoAnual: null
    });

    assert.equal(indicator.resultadoAnual, null);
    assert.equal(indicator.avanceProgramado, null);
    assert.equal(indicator.avanceMeta, null);
    assert.equal(indicator.semaforo, 'gray');
    assert.ok(!('avance' in indicator));
});

test('acepta cero como un resultado válido', () => {
    const indicator = applyIndicatorMetrics({
        sentido: 'Ascendente',
        lineaBase: 0,
        metaAnual: 10,
        meta2027: 20,
        resultadoAnual: 0
    });

    assert.equal(indicator.resultadoAnual, 0);
    assert.equal(indicator.avanceProgramado, '0.0');
    assert.equal(indicator.semaforo, 'red');
});

test('ordena el histórico antes de obtener el último ejercicio', () => {
    const indicator = applyIndicatorMetrics({
        sentido: 'Ascendente',
        lineaBase: 5,
        meta2027: 20,
        historico: [
            { anio: 2024, programado: 12, resultado: 12 },
            { anio: 2023, programado: 10, resultado: 10 }
        ]
    });

    assert.deepEqual(indicator.historico.map(point => point.anio), [2023, 2024]);
    assert.equal(indicator.resultadoAnual, 12);
    assert.equal(indicator.baseAnual, 10);
});

test('ignora periodos futuros sin resultado al calcular los avances', () => {
    const indicator = applyIndicatorMetrics({
        sentido: 'Ascendente',
        lineaBase: 5,
        meta2027: 20,
        historico: [
            { anio: 2024, programado: 12, resultado: 12 },
            { anio: 2025, programado: 15, resultado: null },
            { anio: 2027, programado: 20, resultado: null }
        ]
    });

    assert.equal(indicator.resultadoAnual, 12);
    assert.equal(indicator.metaAnual, 12);
    assert.equal(indicator.avanceProgramado, '100.0');
    assert.equal(indicator.avanceMeta, '46.7');
    assert.equal(indicator.semaforo, 'green');
});

test('no reporta cumplimiento cuando la meta no tiene rango y el resultado difiere', () => {
    assert.equal(calculateProgress('Ascendente', 10, 10, 12), null);
    assert.equal(calculateProgress('Ascendente', 10, 10, 10), 100);
});
