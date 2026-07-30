import test from 'node:test';
import assert from 'node:assert/strict';
import { programCatalog } from '../js/catalog.js';
import { groupBy } from '../js/utils/collections.js';

test('la portada de Programas crea una fila por Rector y conserva sus Ejes Generales', () => {
    const rectorGroups = groupBy(programCatalog, program => program.ejeRector);
    const generalCounts = [...rectorGroups.values()].map(programs => (
        groupBy(programs, program => program.ejeGeneral).size
    ));
    const generalGroups = groupBy(programCatalog, program => `${program.ejeRector}::${program.ejeGeneral}`);

    assert.equal(rectorGroups.size, 5);
    assert.deepEqual(generalCounts, [2, 4, 3, 3, 1]);
    assert.equal(generalGroups.size, 13);
    assert.equal([...rectorGroups.values()].flat().length, 40);
    assert.ok([...generalGroups.values()].every(programs => (
        programs.every(program => (
            program.ejeRector === programs[0].ejeRector
            && program.ejeGeneral === programs[0].ejeGeneral
        ))
    )));
});

test('cada programa resuelve una única ruta de Rector y Eje General', () => {
    const programsById = new Map(programCatalog.map(program => [program.numero, program]));

    assert.equal(programsById.size, 40);
    assert.equal(programsById.get(20).ejeGeneral, 'Educación');
    assert.equal(programsById.get(24).nombre, 'Servicios públicos de calidad');
    assert.equal(programsById.get(24).ejeGeneral, 'Infraestructura y Ordenamiento Territorial');
    assert.equal(programsById.get(24).ejeRector, 'Desarrollo Regional Sostenible');
    assert.equal(programsById.get(38).ejeRector, 'Ejes Transversales');
    assert.ok(programCatalog.every(program => program.ejeRector && program.ejeGeneral));
});
