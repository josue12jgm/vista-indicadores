import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAverageProgress, getIndicators, groupBy } from '../js/utils/collections.js';

test('groupBy agrupa elementos por la clave seleccionada', () => {
    const items = [
        { id: 1, group: 'A' },
        { id: 2, group: 'B' },
        { id: 3, group: 'A' }
    ];
    const result = groupBy(items, item => item.group);

    assert.equal(result.size, 2);
    assert.deepEqual(result.get('A'), [{ id: 1, group: 'A' }, { id: 3, group: 'A' }]);
    assert.deepEqual(result.get('B'), [{ id: 2, group: 'B' }]);
});

test('getIndicators aplanar la lista de indicadores de los programas', () => {
    const programs = [
        { indicadores: [{ id: 'a' }] },
        { indicadores: [{ id: 'b' }, { id: 'c' }] }
    ];
    const result = getIndicators(programs);

    assert.deepEqual(result, [{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
});

test('calculateAverageProgress calcula el promedio basado en avanceMeta (avance hacia 2027)', () => {
    const programs = [
        {
            indicadores: [
                { avanceMeta: '50.0', avanceProgramado: '100.0' },
                { avanceMeta: '70.0', avanceProgramado: '80.0' }
            ]
        }
    ];

    const average = calculateAverageProgress(programs);
    assert.equal(average, 60);
});

test('calculateAverageProgress retorna null cuando no existen valores válidos', () => {
    const programs = [{ indicadores: [{ avanceMeta: null }] }];
    assert.equal(calculateAverageProgress(programs), null);
});
