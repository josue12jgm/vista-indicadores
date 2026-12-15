import test from 'node:test';
import assert from 'node:assert/strict';
import { groupBy } from '../js/utils/collections.js';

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
