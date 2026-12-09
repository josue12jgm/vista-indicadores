import test from 'node:test';
import assert from 'node:assert/strict';
import {
    activateSection,
    createAppState,
    findProgram,
    programDirectoryPrograms,
    reconcileRoute,
    restoreRoute,
    routeFromLocation,
    routeFromSearch,
    routeSnapshot,
    routeUrl,
    selectProgramType,
    toggleProgramRector
} from '../js/state.js';

const sectorial = {
    id: 38,
    tipo: 'sectoriales',
    key: 'sectoriales:38',
    numero: 38,
    nombre: 'Programa sectorial',
    ejeRector: 'Ejes Transversales',
    ejeGeneral: 'Igualdad e Inclusión',
    indicadores: [{ id: '4', nombre: 'Indicador cuatro' }]
};

const regional = {
    id: 38,
    tipo: 'regionales',
    key: 'regionales:38',
    numero: 38,
    nombre: 'Programa regional',
    ejeRector: null,
    ejeGeneral: null,
    indicadores: [{ id: '9', nombre: 'Indicador nueve' }]
};

test('conserva IDs de programa genéricos y no convierte un valor nulo', () => {
    const state = createAppState([]);
    restoreRoute(state, { selectedProgramId: null });
    assert.equal(state.selectedProgramId, null);

    restoreRoute(state, { selectedProgramType: 'regionales', selectedProgramId: 'norte' });
    assert.equal(state.selectedProgramType, 'regionales');
    assert.equal(state.selectedProgramId, 'norte');
});

test('interpreta rutas canónicas de tipo, programa e indicador', () => {
    assert.equal(routeFromLocation('/').activeSection, 'portada');
    assert.equal(routeFromLocation('/').viewLevel, 'portada');

    assert.deepEqual(routeFromLocation('/regionales'), {
        activeSection: 'inicio',
        selectedProgramType: 'regionales',
        viewLevel: 'programas',
        selectedRector: null,
        selectedGeneral: null,
        selectedProgramId: null,
        expandedProgramRector: null,
        expandedIndicatorId: null
    });

    const indicatorRoute = routeFromLocation('/sectoriales/38/4');
    assert.equal(indicatorRoute.activeSection, 'indicadores');
    assert.equal(indicatorRoute.selectedProgramType, 'sectoriales');
    assert.equal(indicatorRoute.selectedProgramId, '38');
    assert.equal(indicatorRoute.expandedIndicatorId, '4');
});

test('Inicio usa la raíz y limpia cualquier selección previa', () => {
    const state = createAppState([sectorial]);
    state.activeSection = 'indicadores';
    state.selectedProgramId = '38';
    state.selectedRector = sectorial.ejeRector;
    state.selectedGeneral = sectorial.ejeGeneral;
    state.expandedIndicatorId = '4';

    assert.equal(activateSection(state, 'portada'), true);
    assert.equal(state.activeSection, 'portada');
    assert.equal(state.viewLevel, 'portada');
    assert.equal(state.selectedProgramId, null);
    assert.equal(state.selectedRector, null);
    assert.equal(state.selectedGeneral, null);
    assert.equal(state.expandedIndicatorId, null);
    assert.equal(new URL(routeUrl('https://example.test/sectoriales/38', routeSnapshot(state))).pathname, '/');
});

test('genera URLs cortas, conserva parámetros externos y limpia hashes anteriores', () => {
    const programUrl = new URL(routeUrl('https://example.test/?origen=campana#consulta-indicadores', {
        activeSection: 'indicadores',
        selectedProgramType: 'sectoriales',
        selectedProgramId: 38
    }));
    const indicatorUrl = new URL(routeUrl(programUrl.href, {
        activeSection: 'indicadores',
        selectedProgramType: 'sectoriales',
        selectedProgramId: 38,
        expandedIndicatorId: '4'
    }));

    assert.equal(programUrl.pathname, '/sectoriales/38');
    assert.equal(programUrl.searchParams.get('origen'), 'campana');
    assert.equal(programUrl.hash, '');
    assert.equal(indicatorUrl.pathname, '/sectoriales/38/4');
});

test('mantiene compatibilidad con las URLs anteriores y las normaliza', () => {
    const legacy = routeFromSearch('?seccion=indicadores&programa=38&indicador=4');
    const canonical = new URL(routeUrl('https://example.test/?seccion=indicadores&programa=38', legacy));

    assert.equal(legacy.selectedProgramType, 'sectoriales');
    assert.equal(legacy.selectedProgramId, '38');
    assert.equal(legacy.expandedIndicatorId, '4');
    assert.equal(canonical.pathname, '/sectoriales/38/4');
    assert.equal(canonical.search, '');
});

test('cambiar el tipo reinicia las selecciones anteriores', () => {
    const state = createAppState([sectorial]);
    state.activeSection = 'indicadores';
    state.selectedProgramId = '38';
    state.selectedRector = sectorial.ejeRector;
    state.selectedGeneral = sectorial.ejeGeneral;
    state.expandedIndicatorId = '4';

    assert.equal(selectProgramType(state, 'regionales'), true);
    assert.equal(state.activeSection, 'inicio');
    assert.equal(state.selectedProgramType, 'regionales');
    assert.equal(state.viewLevel, 'programas');
    assert.equal(state.selectedProgramId, null);
    assert.equal(state.selectedRector, null);
    assert.equal(state.selectedGeneral, null);
    assert.equal(state.expandedIndicatorId, null);
});

test('resuelve IDs repetidos dentro de su tipo', () => {
    assert.equal(findProgram([sectorial, regional], 'sectoriales', 38), sectorial);
    assert.equal(findProgram([sectorial, regional], 'regionales', 38), regional);
});

test('reconstruye el contexto sectorial al abrir un programa', () => {
    const state = createAppState([sectorial]);
    restoreRoute(state, routeFromLocation('/sectoriales/38'));
    reconcileRoute(state, [sectorial], { validateProgram: true });

    assert.equal(state.selectedRector, sectorial.ejeRector);
    assert.equal(state.selectedGeneral, sectorial.ejeGeneral);
    assert.equal(state.viewLevel, 'indicadores');

    assert.equal(activateSection(state, 'inicio'), true);
    assert.equal(state.viewLevel, 'programas');
    assert.equal(state.selectedRector, sectorial.ejeRector);
});

test('los tipos directos no introducen niveles de ejes', () => {
    const state = createAppState([regional]);
    restoreRoute(state, routeFromLocation('/regionales'));
    reconcileRoute(state, [regional], { validateProgram: true });

    assert.equal(state.viewLevel, 'programas');
    assert.equal(state.selectedRector, null);
    assert.equal(state.selectedGeneral, null);
    assert.deepEqual(programDirectoryPrograms(state), [regional]);
});

test('Metodología y Descargas usan rutas independientes', () => {
    const methodology = routeFromLocation('/metodologia');
    const downloads = routeFromLocation('/descargas/sectoriales/38');

    assert.equal(methodology.activeSection, 'metodologia');
    assert.equal(new URL(routeUrl('https://example.test/', methodology)).pathname, '/metodologia');
    assert.equal(downloads.activeSection, 'descargas');
    assert.equal(downloads.selectedProgramType, 'sectoriales');
    assert.equal(downloads.selectedProgramId, '38');
});

test('descarta programas e indicadores inexistentes al reconciliar', () => {
    const state = createAppState([sectorial]);
    restoreRoute(state, routeFromLocation('/sectoriales/38/999'));
    reconcileRoute(state, [sectorial], { validateIndicator: true, validateProgram: true });
    assert.equal(state.selectedProgramId, '38');
    assert.equal(state.expandedIndicatorId, null);

    restoreRoute(state, routeFromLocation('/sectoriales/999'));
    reconcileRoute(state, [sectorial], { validateProgram: true });
    assert.equal(state.selectedProgramId, null);
});

test('filtra el directorio por tipo y Eje Rector', () => {
    const sibling = { ...sectorial, id: 39, key: 'sectoriales:39', numero: 39 };
    const otherRector = { ...sectorial, id: 40, key: 'sectoriales:40', numero: 40, ejeRector: 'Otro eje' };
    const state = createAppState([sectorial, sibling, otherRector, regional]);

    assert.equal(programDirectoryPrograms(state).length, 3);
    state.selectedRector = sectorial.ejeRector;
    assert.deepEqual(programDirectoryPrograms(state).map(program => program.id), [38, 39]);
});

test('mantiene un solo Eje Rector desplegado y serializa el tipo', () => {
    const state = createAppState([sectorial]);
    assert.equal(toggleProgramRector(state, 'Eje 1'), 'Eje 1');
    assert.equal(toggleProgramRector(state, 'Eje 2'), 'Eje 2');
    assert.equal(state.expandedProgramRector, 'Eje 2');

    state.selectedProgramType = 'sectoriales';
    const snapshot = routeSnapshot(state);
    assert.equal(snapshot.selectedProgramType, 'sectoriales');
});
