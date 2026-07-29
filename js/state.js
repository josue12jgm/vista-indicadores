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
    if (!['inicio', 'programas', 'indicadores', 'reportes'].includes(section)) return false;

    state.activeSection = section;
    state.expandedIndicatorId = null;

    if (section === 'inicio') {
        state.viewLevel = 'rectores';
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.expandedProgramRector = null;
        return true;
    }

    const selectedProgram = state.filteredPrograms.find(program => program.numero === state.selectedProgramId);

    if (section === 'programas') {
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

export function restoreRoute(state, route) {
    state.activeSection = ['inicio', 'programas', 'indicadores', 'reportes'].includes(route.activeSection)
        ? route.activeSection
        : 'inicio';
    state.viewLevel = ['rectores', 'generales', 'programas', 'indicadores'].includes(route.viewLevel)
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

export function revealProgramInSidebar(state, program) {
    if (!program) return;

    state.expandedSidebarRectors.clear();
    state.expandedSidebarGenerals.clear();
    state.expandedSidebarRectors.add(program.ejeRector);
    state.expandedSidebarGenerals.add(`${program.ejeRector}::${program.ejeGeneral}`);
}
