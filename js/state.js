import { normalizeEjeRector } from './catalog.js';

const APP_SECTIONS = ['inicio', 'programas', 'indicadores', 'descargas', 'metodologia'];

function normalizeSection(section) {
    return section === 'reportes' ? 'descargas' : section;
}

export function createAppState(programs) {
    return {
        activeSection: 'inicio',
        viewLevel: 'rectores',
        selectedRector: null,
        selectedGeneral: null,
        selectedProgramId: null,
        expandedProgramRector: null,
        expandedIndicatorId: null,
        fichaChartModes: {},
        fichaAnnualYears: {},
        filteredPrograms: [...programs],
        expandedSidebarRectors: new Set(),
        expandedSidebarGenerals: new Set(),
        sidebarOpen: false,
        sidebarCompact: false
    };
}

export function currentPrograms(state) {
    return state.filteredPrograms.filter(program =>
        (!state.selectedRector || program.ejeRector === state.selectedRector) &&
        (!state.selectedGeneral || program.ejeGeneral === state.selectedGeneral) &&
        (!state.selectedProgramId || program.numero === state.selectedProgramId)
    );
}

export function programDirectoryPrograms(state) {
    if (!state.selectedRector) return state.filteredPrograms;

    return state.filteredPrograms.filter(program => program.ejeRector === state.selectedRector);
}

export function activateSection(state, section) {
    const normalizedSection = normalizeSection(section);
    if (!APP_SECTIONS.includes(normalizedSection)) return false;

    state.activeSection = normalizedSection;
    state.expandedIndicatorId = null;

    if (normalizedSection === 'inicio') {
        state.viewLevel = 'rectores';
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.expandedProgramRector = null;
        return true;
    }

    if (normalizedSection === 'metodologia') {
        state.viewLevel = 'metodologia';
        state.selectedProgramId = null;
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.expandedProgramRector = null;
        return true;
    }

    const selectedProgram = state.filteredPrograms.find(program => program.numero === state.selectedProgramId);

    if (normalizedSection === 'programas') {
        if (!selectedProgram) {
            state.viewLevel = 'generales';
            state.selectedProgramId = null;
            state.selectedRector = null;
            state.selectedGeneral = null;
            state.expandedProgramRector = null;
            return true;
        }

        state.viewLevel = 'programas';
        state.selectedRector = selectedProgram.ejeRector;
        state.selectedGeneral = selectedProgram.ejeGeneral;
        state.expandedProgramRector = selectedProgram.ejeRector;
        return true;
    }

    state.viewLevel = 'indicadores';
    if (!selectedProgram) {
        state.selectedProgramId = null;
        state.selectedRector = null;
        state.selectedGeneral = null;
        return true;
    }

    state.selectedRector = selectedProgram.ejeRector;
    state.selectedGeneral = selectedProgram.ejeGeneral;
    return true;
}

export function showAllProgramGenerals(state) {
    state.activeSection = 'programas';
    state.viewLevel = 'generales';
    state.selectedRector = null;
    state.selectedGeneral = null;
    state.expandedProgramRector = null;
    state.expandedIndicatorId = null;
}

export function toggleProgramRector(state, rector) {
    const nextRector = state.expandedProgramRector === rector ? null : rector;

    state.expandedProgramRector = nextRector;
    state.selectedRector = nextRector;
    state.selectedGeneral = null;
    state.viewLevel = 'generales';

    return nextRector;
}

export function routeSnapshot(state) {
    return {
        activeSection: state.activeSection,
        viewLevel: state.viewLevel,
        selectedRector: state.selectedRector,
        selectedGeneral: state.selectedGeneral,
        selectedProgramId: state.selectedProgramId,
        expandedProgramRector: state.expandedProgramRector,
        expandedIndicatorId: state.expandedIndicatorId
    };
}

export function routeFromSearch(search = '') {
    const params = new URLSearchParams(search);
    const activeSection = normalizeSection(params.get('seccion') || 'inicio');
    const selectedRector = normalizeEjeRector(params.get('rector'));
    const selectedGeneral = params.get('general');

    return {
        activeSection,
        viewLevel: activeSection === 'programas'
            ? (selectedGeneral ? 'programas' : 'generales')
            : (activeSection === 'inicio'
                ? 'rectores'
                : (activeSection === 'metodologia' ? 'metodologia' : 'indicadores')),
        selectedRector,
        selectedGeneral,
        selectedProgramId: params.get('programa'),
        expandedProgramRector: selectedRector,
        expandedIndicatorId: activeSection === 'indicadores' ? params.get('indicador') : null
    };
}

export function routeUrl(currentHref, route) {
    const url = new URL(currentHref);
    const params = url.searchParams;
    const requestedSection = normalizeSection(route.activeSection);
    const section = APP_SECTIONS.includes(requestedSection)
        ? requestedSection
        : 'inicio';

    for (const name of ['seccion', 'programa', 'indicador', 'rector', 'general']) {
        params.delete(name);
    }
    if (section !== 'inicio') params.set('seccion', section);

    if (section === 'programas') {
        if (route.selectedRector) params.set('rector', route.selectedRector);
        if (route.selectedRector && route.selectedGeneral) params.set('general', route.selectedGeneral);
        if (route.selectedProgramId !== null && route.selectedProgramId !== undefined) {
            params.set('programa', String(route.selectedProgramId));
        }
    }

    if (section === 'indicadores' || section === 'descargas') {
        if (route.selectedProgramId !== null && route.selectedProgramId !== undefined) {
            params.set('programa', String(route.selectedProgramId));
        }
        if (section === 'indicadores' && route.expandedIndicatorId) {
            params.set('indicador', route.expandedIndicatorId);
        }
    }

    return url.href;
}

export function restoreRoute(state, route) {
    const activeSection = normalizeSection(route.activeSection);
    state.activeSection = APP_SECTIONS.includes(activeSection)
        ? activeSection
        : 'inicio';
    state.viewLevel = ['rectores', 'generales', 'programas', 'indicadores', 'metodologia'].includes(route.viewLevel)
        ? route.viewLevel
        : 'rectores';
    state.selectedRector = route.selectedRector || null;
    state.selectedGeneral = route.selectedGeneral || null;
    const selectedProgramId = route.selectedProgramId == null
        ? null
        : Number(route.selectedProgramId);
    state.selectedProgramId = Number.isInteger(selectedProgramId) ? selectedProgramId : null;
    state.expandedProgramRector = typeof route.expandedProgramRector === 'string' && route.expandedProgramRector.trim()
        ? route.expandedProgramRector
        : null;
    state.expandedIndicatorId = route.expandedIndicatorId || null;
}

export function reconcileRoute(
    state,
    programs,
    { validateIndicator = false, validateProgram = validateIndicator } = {}
) {
    const availablePrograms = Array.isArray(programs) ? programs : [];
    const selectedProgram = availablePrograms.find(program => program.numero === state.selectedProgramId) || null;

    if (state.selectedProgramId !== null && !selectedProgram && validateProgram) state.selectedProgramId = null;

    if (state.activeSection === 'inicio') {
        state.viewLevel = 'rectores';
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.expandedProgramRector = null;
        state.expandedIndicatorId = null;
        return;
    }

    if (state.activeSection === 'metodologia') {
        state.viewLevel = 'metodologia';
        state.selectedProgramId = null;
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.expandedProgramRector = null;
        state.expandedIndicatorId = null;
        return;
    }

    if (state.activeSection === 'indicadores' || state.activeSection === 'descargas') {
        state.viewLevel = 'indicadores';
        state.selectedRector = selectedProgram?.ejeRector ?? null;
        state.selectedGeneral = selectedProgram?.ejeGeneral ?? null;
        state.expandedProgramRector = null;

        if (state.activeSection !== 'indicadores' || !selectedProgram) {
            state.expandedIndicatorId = null;
        } else if (
            validateIndicator
            && state.expandedIndicatorId
            && !selectedProgram.indicadores?.some(indicator => indicator.id === state.expandedIndicatorId)
        ) {
            state.expandedIndicatorId = null;
        }
        return;
    }

    const rectorPrograms = availablePrograms.filter(program => program.ejeRector === state.selectedRector);
    if (!rectorPrograms.length) {
        state.selectedRector = null;
        state.selectedGeneral = null;
    } else if (
        state.selectedGeneral
        && !rectorPrograms.some(program => program.ejeGeneral === state.selectedGeneral)
    ) {
        state.selectedGeneral = null;
    }

    state.expandedProgramRector = state.selectedRector;
    state.viewLevel = state.selectedGeneral ? 'programas' : 'generales';
    state.expandedIndicatorId = null;
}

export function revealProgramInSidebar(state, program) {
    if (!program) return;

    state.expandedSidebarRectors.clear();
    state.expandedSidebarGenerals.clear();
    state.expandedSidebarRectors.add(program.ejeRector);
    state.expandedSidebarGenerals.add(`${program.ejeRector}::${program.ejeGeneral}`);
}
