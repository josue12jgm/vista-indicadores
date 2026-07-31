import test from 'node:test';
import assert from 'node:assert/strict';
import {
    activateSection,
    createAppState,
    programDirectoryPrograms,
    reconcileRoute,
    restoreRoute,
    routeFromSearch,
    routeSnapshot,
    routeUrl,
    showAllProgramGenerals,
    toggleProgramRector
} from '../js/state.js';

test('no convierte un programa nulo en el programa cero', () => {
    const state = createAppState([]);
    restoreRoute(state, { selectedProgramId: null });
    assert.equal(state.selectedProgramId, null);

    restoreRoute(state, { selectedProgramId: '20' });
    assert.equal(state.selectedProgramId, 20);
});

test('conserva la sección primaria en el historial y descarta secciones desconocidas', () => {
    const state = createAppState([]);
    state.activeSection = 'descargas';
    state.selectedProgramId = 22;
    state.expandedProgramRector = 'Ejes Transversales';

    const route = routeSnapshot(state);
    assert.equal(route.activeSection, 'descargas');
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
    assert.equal(state.selectedRector, 'Ejes Transversales');
    assert.equal(state.selectedGeneral, 'Igualdad e Inclusión');
    assert.equal(state.expandedProgramRector, 'Ejes Transversales');
    assert.equal(state.viewLevel, 'programas');

    assert.equal(activateSection(state, 'descargas'), true);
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

test('Metodología usa una ruta independiente y limpia el contexto del programa', () => {
    const programs = [{
        numero: 38,
        ejeRector: 'Ejes Transversales',
        ejeGeneral: 'Igualdad e Inclusión',
        indicadores: [{ id: '4' }]
    }];
    const state = createAppState(programs);
    state.selectedProgramId = 38;
    state.selectedRector = 'Ejes Transversales';
    state.selectedGeneral = 'Igualdad e Inclusión';
    state.expandedIndicatorId = '4';

    assert.equal(activateSection(state, 'metodologia'), true);
    assert.equal(state.activeSection, 'metodologia');
    assert.equal(state.viewLevel, 'metodologia');
    assert.equal(state.selectedProgramId, null);
    assert.equal(state.selectedRector, null);
    assert.equal(state.selectedGeneral, null);
    assert.equal(state.expandedIndicatorId, null);

    const url = new URL(routeUrl(
        'https://example.test/?origen=resumen&seccion=indicadores&programa=38&indicador=4',
        routeSnapshot(state)
    ));
    assert.equal(url.searchParams.get('origen'), 'resumen');
    assert.equal(url.searchParams.get('seccion'), 'metodologia');
    assert.equal(url.searchParams.has('programa'), false);
    assert.equal(url.searchParams.has('indicador'), false);
});

test('restaura Metodología desde la URL y descarta parámetros de contexto', () => {
    const state = createAppState([{ numero: 38 }]);
    restoreRoute(state, routeFromSearch('?seccion=metodologia&programa=38&indicador=4'));
    reconcileRoute(state, [{ numero: 38 }], { validateIndicator: true });

    assert.equal(state.activeSection, 'metodologia');
    assert.equal(state.viewLevel, 'metodologia');
    assert.equal(state.selectedProgramId, null);
    assert.equal(state.expandedIndicatorId, null);
});

test('filtra el directorio solo por el Eje Rector seleccionado', () => {
    const programs = [
        { numero: 1, ejeRector: 'Rector 1', ejeGeneral: 'General 1' },
        { numero: 2, ejeRector: 'Rector 1', ejeGeneral: 'General 2' },
        { numero: 3, ejeRector: 'Rector 2', ejeGeneral: 'General 3' }
    ];
    const state = createAppState(programs);

    assert.equal(programDirectoryPrograms(state).length, 3);

    state.selectedRector = 'Rector 1';
    state.selectedGeneral = 'General 1';
    state.selectedProgramId = 1;

    assert.deepEqual(programDirectoryPrograms(state).map(program => program.numero), [1, 2]);
});

test('mostrar todos limpia el contexto del directorio y conserva el programa global', () => {
    const state = createAppState([]);
    state.activeSection = 'programas';
    state.viewLevel = 'programas';
    state.selectedProgramId = 20;
    state.selectedRector = 'Rector';
    state.selectedGeneral = 'General';
    state.expandedProgramRector = 'Rector';

    showAllProgramGenerals(state);

    assert.equal(state.activeSection, 'programas');
    assert.equal(state.viewLevel, 'generales');
    assert.equal(state.selectedProgramId, 20);
    assert.equal(state.selectedRector, null);
    assert.equal(state.selectedGeneral, null);
    assert.equal(state.expandedProgramRector, null);
});

test('un programa inválido no deja el directorio en un estado vacío', () => {
    const state = createAppState([]);
    state.selectedProgramId = 999;
    state.selectedRector = 'Rector inexistente';

    assert.equal(activateSection(state, 'programas'), true);
    assert.equal(state.selectedProgramId, null);
    assert.equal(state.selectedRector, null);
    assert.equal(state.viewLevel, 'generales');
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

test('serializa y restaura un indicador expandido desde la URL', () => {
    const programs = [{
        numero: 38,
        ejeRector: 'Ejes Transversales',
        ejeGeneral: 'Igualdad e Inclusión',
        indicadores: [{ id: '4' }]
    }];
    const state = createAppState(programs);
    restoreRoute(state, routeFromSearch('?seccion=indicadores&programa=38&indicador=4'));
    reconcileRoute(state, programs, { validateIndicator: true });

    assert.equal(state.activeSection, 'indicadores');
    assert.equal(state.selectedProgramId, 38);
    assert.equal(state.selectedRector, 'Ejes Transversales');
    assert.equal(state.selectedGeneral, 'Igualdad e Inclusión');
    assert.equal(state.expandedIndicatorId, '4');

    const url = new URL(routeUrl(
        'https://example.test/tablero?origen=prueba',
        routeSnapshot(state)
    ));
    assert.equal(url.pathname, '/tablero');
    assert.equal(url.searchParams.get('origen'), 'prueba');
    assert.equal(url.searchParams.get('seccion'), 'indicadores');
    assert.equal(url.searchParams.get('programa'), '38');
    assert.equal(url.searchParams.get('indicador'), '4');
});

test('restaura Descargas con programa y elimina parámetros ajenos a la sección', () => {
    const route = {
        activeSection: 'descargas',
        selectedProgramId: 38,
        selectedRector: 'Ejes Transversales',
        selectedGeneral: 'Igualdad e Inclusión',
        expandedIndicatorId: '4'
    };
    const url = new URL(routeUrl(
        'https://example.test/?seccion=indicadores&indicador=4&rector=Anterior',
        route
    ));

    assert.equal(url.searchParams.get('seccion'), 'descargas');
    assert.equal(url.searchParams.get('programa'), '38');
    assert.equal(url.searchParams.has('indicador'), false);
    assert.equal(url.searchParams.has('rector'), false);
    assert.equal(url.searchParams.has('general'), false);
});

test('genera una URL limpia para Inicio y conserva parámetros externos', () => {
    const route = {
        activeSection: 'inicio',
        selectedProgramId: 38,
        selectedRector: 'Ejes Transversales',
        selectedGeneral: 'Igualdad e Inclusión',
        expandedIndicatorId: '4'
    };
    const cleanUrl = new URL(routeUrl(
        'https://example.test/?seccion=indicadores&programa=38&indicador=4',
        route
    ));
    const urlWithExternalParam = new URL(routeUrl(
        'https://example.test/?origen=campana&seccion=descargas&programa=38',
        route
    ));

    assert.equal(cleanUrl.href, 'https://example.test/');
    assert.equal(urlWithExternalParam.search, '?origen=campana');
});

test('conserva un Eje General abierto con nombres acentuados', () => {
    const route = {
        activeSection: 'programas',
        selectedProgramId: null,
        selectedRector: 'Disminuir la Pobreza y Desigualdad',
        selectedGeneral: 'Educación',
        expandedIndicatorId: null
    };
    const url = new URL(routeUrl('https://example.test/', route));
    const restoredRoute = routeFromSearch(url.search);

    assert.equal(restoredRoute.activeSection, 'programas');
    assert.equal(restoredRoute.selectedRector, 'Disminuir la Pobreza y Desigualdad');
    assert.equal(restoredRoute.selectedGeneral, 'Educación');
    assert.equal(restoredRoute.viewLevel, 'programas');
});

test('restaura el nombre anterior del Eje Rector con su alias corto', () => {
    const route = routeFromSearch(
        '?seccion=programas&rector=Desarrollo+Regional+Sostenible+para+el+Bienestar&general=Movilidad'
    );

    assert.equal(route.selectedRector, 'Desarrollo Regional Sostenible');
    assert.equal(route.selectedGeneral, 'Movilidad');
});

test('descarta programas e indicadores inexistentes al reconciliar una ruta', () => {
    const programs = [{
        numero: 38,
        ejeRector: 'Ejes Transversales',
        ejeGeneral: 'Igualdad e Inclusión',
        indicadores: [{ id: '4' }]
    }];
    const state = createAppState(programs);
    restoreRoute(state, routeFromSearch('?seccion=indicadores&programa=38&indicador=999'));
    reconcileRoute(state, programs, { validateIndicator: true });

    assert.equal(state.selectedProgramId, 38);
    assert.equal(state.expandedIndicatorId, null);

    restoreRoute(state, routeFromSearch('?seccion=descargas&programa=999'));
    reconcileRoute(state, programs, { validateIndicator: true });
    assert.equal(state.activeSection, 'descargas');
    assert.equal(state.selectedProgramId, null);
});

test('migra la ruta anterior de Reportes a Descargas', () => {
    const route = routeFromSearch('?seccion=reportes&programa=38');
    const url = new URL(routeUrl('https://example.test/?seccion=reportes&programa=38', route));

    assert.equal(route.activeSection, 'descargas');
    assert.equal(route.selectedProgramId, '38');
    assert.equal(url.searchParams.get('seccion'), 'descargas');
    assert.equal(url.searchParams.get('programa'), '38');
});

test('conserva un programa de la URL hasta recibir el catálogo oficial', () => {
    const state = createAppState([]);
    restoreRoute(state, routeFromSearch('?seccion=indicadores&programa=41'));

    reconcileRoute(state, [], { validateProgram: false });
    assert.equal(state.selectedProgramId, 41);

    reconcileRoute(state, [], { validateProgram: true });
    assert.equal(state.selectedProgramId, null);
});
