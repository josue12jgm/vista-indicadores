import test from 'node:test';
import assert from 'node:assert/strict';
import {
    applyIndicatorMetrics,
    calculateExerciseProgress,
    calculateProgress,
    clampProgress,
    latestReportedPoint,
    statusFromProgress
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

test('no utiliza la línea base como resultado anual', () => {
    const indicator = applyIndicatorMetrics({
        sentido: 'Ascendente',
        lineaBase: 68.39,
        meta2027: null,
        historico: [{
            anio: 2021,
            programado: null,
            resultado: 68.39,
            tipo: 'base'
        }]
    });

    assert.equal(indicator.lineaBase, 68.39);
    assert.equal(indicator.resultadoAnual, null);
    assert.equal(indicator.metaAnual, null);
    assert.equal(indicator.avanceProgramado, null);
    assert.equal(indicator.avanceMeta, null);
    assert.equal(indicator.semaforo, 'gray');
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

test('calcula el cumplimiento anual según el sentido del indicador', () => {
    assert.equal(calculateExerciseProgress('Ascendente', 100, 80), 80);
    assert.equal(calculateExerciseProgress('Descendente', 100, 80), 125);
    assert.equal(calculateExerciseProgress('Constante', 100, 95), 95);
});

test('respeta el sentido de indicadores con metas negativas', () => {
    assert.equal(calculateExerciseProgress('Ascendente', -2, -3), 50);
    assert.equal(calculateExerciseProgress('Ascendente', -2, -1), 150);
    assert.equal(calculateExerciseProgress('Descendente', -2, -3), 150);
    assert.equal(calculateExerciseProgress('Descendente', -2, -1), 50);
});

test('excluye la línea base del último resultado reportado', () => {
    assert.equal(latestReportedPoint([{ anio: 2021, resultado: 10, tipo: 'base' }]), null);
});

test('busca hacia atrás el último resultado anual disponible', () => {
    const indicator = applyIndicatorMetrics({
        sentido: 'Ascendente',
        lineaBase: 5,
        meta2027: 20,
        historico: [
            { anio: 2021, resultado: 5, tipo: 'base' },
            { anio: 2022, programado: 8, resultado: 7 },
            { anio: 2023, programado: 10, resultado: null },
            { anio: 2024, programado: 12, resultado: 11 }
        ]
    });

    assert.equal(indicator.baseAnual, 7);
});

test('calcula el avance hacia Meta 2027 según el sentido del indicador', () => {
    assert.equal(calculateProgress('Ascendente', 50, 100, 80), 60);
    assert.equal(calculateProgress('Descendente', 100, 50, 70), 60);
    assert.equal(calculateProgress('Constante', 100, 100, 95), 95);
    assert.equal(calculateProgress('Constante', 100, null, 95), null);
});

test('aplica los casos especiales con cero y el límite de presentación', () => {
    assert.equal(calculateExerciseProgress('Ascendente', 0, 0), 100);
    assert.equal(calculateExerciseProgress('Ascendente', 0, 1), null);
    assert.equal(calculateExerciseProgress('Descendente', 10, 0), 150);
    assert.equal(clampProgress(-5), '0.0');
    assert.equal(clampProgress(180), '150.0');
});

test('clasifica los umbrales del semáforo anual', () => {
    assert.equal(statusFromProgress(null), 'gray');
    assert.equal(statusFromProgress(59.9), 'red');
    assert.equal(statusFromProgress(60), 'yellow');
    assert.equal(statusFromProgress(89.9), 'yellow');
    assert.equal(statusFromProgress(90), 'green');
});
