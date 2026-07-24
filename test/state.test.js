import test from 'node:test';
import assert from 'node:assert/strict';
import { activateSection, createAppState, restoreRoute, routeSnapshot, toggleProgramRector } from '../js/state.js';

test('no convierte un programa nulo en el programa cero', () => {
    const state = createAppState([]);
    restoreRoute(state, { selectedProgramId: null });
    assert.equal(state.selectedProgramId, null);

    restoreRoute(state, { selectedProgramId: '20' });
    assert.equal(state.selectedProgramId, 20);
});

test('conserva la sección primaria en el historial y descarta secciones desconocidas', () => {
    const state = createAppState([]);
    state.activeSection = 'reportes';
    state.selectedProgramId = 22;
    state.expandedProgramRector = 'Ejes Transversales';

    const route = routeSnapshot(state);
    assert.equal(route.activeSection, 'reportes');
    assert.equal(route.expandedProgramRector, 'Ejes Transversales');

    restoreRoute(state, { ...route, activeSection: 'indicadores' });
    assert.equal(state.activeSection, 'indicadores');
    assert.equal(state.selectedProgramId, 22);
    assert.equal(state.expandedProgramRector, 'Ejes Transversales');

    restoreRoute(state, { activeSection: 'desconocida' });
    assert.equal(state.activeSection, 'inicio');
});

test('conserva el programa entre pestañas y reconstruye su contexto donde se necesita', () => {
    const programs = [{
        numero: 38,
        ejeRector: 'Ejes Transversales',
        ejeGeneral: 'Igualdad e Inclusión'
    }];
    const state = createAppState(programs);
    state.selectedProgramId = 38;
    state.selectedRector = 'Ejes Transversales';
    state.selectedGeneral = 'Igualdad e Inclusión';
    state.expandedProgramRector = 'Ejes Transversales';

    assert.equal(activateSection(state, 'programas'), true);
    assert.equal(state.selectedProgramId, 38);
    assert.equal(state.selectedRector, null);
    assert.equal(state.selectedGeneral, null);
    assert.equal(state.expandedProgramRector, null);

    assert.equal(activateSection(state, 'reportes'), true);
    assert.equal(state.selectedProgramId, 38);
    assert.equal(state.selectedRector, 'Ejes Transversales');
    assert.equal(state.selectedGeneral, 'Igualdad e Inclusión');

    assert.equal(activateSection(state, 'inicio'), true);
    assert.equal(state.selectedProgramId, 38);
    assert.equal(state.selectedRector, null);

    assert.equal(activateSection(state, 'indicadores'), true);
    assert.equal(state.selectedProgramId, 38);
    assert.equal(state.selectedGeneral, 'Igualdad e Inclusión');
    assert.equal(state.expandedProgramRector, null);
});

test('mantiene un solo Eje Rector desplegado y permite cerrarlo', () => {
    const state = createAppState([]);

    assert.equal(toggleProgramRector(state, 'Eje Rector 1'), 'Eje Rector 1');
    assert.equal(state.expandedProgramRector, 'Eje Rector 1');
    assert.equal(state.selectedRector, 'Eje Rector 1');

    assert.equal(toggleProgramRector(state, 'Eje Rector 2'), 'Eje Rector 2');
    assert.equal(state.expandedProgramRector, 'Eje Rector 2');
    assert.equal(state.selectedRector, 'Eje Rector 2');

    assert.equal(toggleProgramRector(state, 'Eje Rector 2'), null);
    assert.equal(state.expandedProgramRector, null);
    assert.equal(state.selectedRector, null);
});
