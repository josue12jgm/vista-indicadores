import { DEFAULT_PROGRAM_TYPE, getProgramType, normalizeEjeRector } from './catalog.js';

const APP_SECTIONS = ['portada', 'inicio', 'indicadores', 'descargas', 'metodologia'];
const ROUTE_PARAMS = ['seccion', 'tipo', 'programa', 'indicador', 'rector', 'general', 'abierto'];

function normalizeSection(section) {
    if (section === 'programas') return 'inicio';
    return section === 'reportes' ? 'descargas' : section;
}

function normalizeProgramType(type) {
    return getProgramType(type)?.id || DEFAULT_PROGRAM_TYPE;
}

export function programIdentity(program) {
    return program?.id ?? program?.numero ?? null;
}

function programTypeOf(program) {
    return program?.tipo || DEFAULT_PROGRAM_TYPE;
}

export function programMatches(program, type, id) {
    return Boolean(
        program
        && programTypeOf(program) === type
        && id !== null
        && id !== undefined
        && String(programIdentity(program)) === String(id)
    );
}

export function findProgram(programs, type, id) {
    return (Array.isArray(programs) ? programs : []).find(program => programMatches(program, type, id)) || null;
}

export function createAppState(programs) {
    return {
        activeSection: 'portada',
        selectedProgramType: DEFAULT_PROGRAM_TYPE,
        viewLevel: 'portada',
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
        programTypeOf(program) === state.selectedProgramType
        && (!state.selectedRector || program.ejeRector === state.selectedRector)
        && (!state.selectedGeneral || program.ejeGeneral === state.selectedGeneral)
        && (!state.selectedProgramId || String(programIdentity(program)) === String(state.selectedProgramId))
    );
}

export function programDirectoryPrograms(state) {
    const typePrograms = state.filteredPrograms.filter(program => programTypeOf(program) === state.selectedProgramType);
    if (!state.selectedRector) return typePrograms;
    return typePrograms.filter(program => program.ejeRector === state.selectedRector);
}

export function selectProgramType(state, type) {
    const normalizedType = normalizeProgramType(type);
    if (normalizedType === state.selectedProgramType && state.activeSection === 'inicio') return false;

    state.activeSection = 'inicio';
    state.selectedProgramType = normalizedType;
    state.viewLevel = getProgramType(normalizedType)?.hierarchical ? 'rectores' : 'programas';
    state.selectedRector = null;
    state.selectedGeneral = null;
    state.selectedProgramId = null;
    state.expandedProgramRector = null;
    state.expandedIndicatorId = null;
    return true;
}

export function activateSection(state, section) {
    const normalizedSection = normalizeSection(section);
    if (!APP_SECTIONS.includes(normalizedSection)) return false;

    state.activeSection = normalizedSection;
    state.expandedIndicatorId = null;

    if (normalizedSection === 'portada') {
        state.viewLevel = 'portada';
        state.selectedProgramType = DEFAULT_PROGRAM_TYPE;
        state.selectedProgramId = null;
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

    const selectedProgram = findProgram(
        state.filteredPrograms,
        state.selectedProgramType,
        state.selectedProgramId
    );

    if (normalizedSection === 'inicio') {
        const hierarchical = getProgramType(state.selectedProgramType)?.hierarchical;
        if (!hierarchical) {
            state.viewLevel = 'programas';
            state.selectedProgramId = null;
            return true;
        }

        if (!selectedProgram) {
            if (!state.filteredPrograms.some(program => (
                programTypeOf(program) === state.selectedProgramType && program.ejeRector === state.selectedRector
            ))) {
                state.selectedRector = null;
                state.selectedGeneral = null;
                state.expandedProgramRector = null;
            }
            state.viewLevel = state.selectedRector ? 'generales' : 'rectores';
            state.selectedProgramId = null;
            return true;
        }

        state.viewLevel = 'programas';
        state.selectedRector = selectedProgram.ejeRector;
        state.selectedGeneral = selectedProgram.ejeGeneral;
        state.expandedProgramRector = selectedProgram.ejeRector;
        return true;
    }

    state.viewLevel = 'indicadores';
    state.expandedProgramRector = null;
    if (!selectedProgram) {
        state.selectedProgramId = null;
        state.selectedRector = null;
        state.selectedGeneral = null;
        return true;
    }

    state.selectedRector = selectedProgram.ejeRector ?? null;
    state.selectedGeneral = selectedProgram.ejeGeneral ?? null;
    return true;
}

export function showAllProgramGenerals(state) {
    state.activeSection = 'inicio';
    state.viewLevel = 'rectores';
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
        selectedProgramType: state.selectedProgramType,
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
    const hasLegacyContext = ['tipo', 'programa', 'indicador', 'rector', 'general']
        .some(name => params.has(name));
    const activeSection = normalizeSection(
        params.get('seccion') || (hasLegacyContext ? 'inicio' : 'portada')
    );
    const selectedProgramType = normalizeProgramType(params.get('tipo'));
    const selectedRector = normalizeEjeRector(params.get('rector'));
    const selectedGeneral = params.get('general');

    return {
        activeSection,
        selectedProgramType,
        viewLevel: activeSection === 'portada'
            ? 'portada'
            : activeSection === 'inicio'
            ? (getProgramType(selectedProgramType)?.hierarchical
                ? (selectedRector ? (selectedGeneral ? 'programas' : 'generales') : 'rectores')
                : 'programas')
            : (activeSection === 'metodologia' ? 'metodologia' : 'indicadores'),
        selectedRector,
        selectedGeneral,
        selectedProgramId: params.get('programa'),
        expandedProgramRector: selectedRector,
        expandedIndicatorId: activeSection === 'indicadores' ? params.get('indicador') : null
    };
}

export function routeFromLocation(pathname = '/', search = '') {
    const segments = pathname.split('/').filter(Boolean).map(segment => decodeURIComponent(segment));
    if (!segments.length) return routeFromSearch(search);

    if (segments[0] === 'metodologia') {
        return {
            ...routeFromSearch(''),
            activeSection: 'metodologia',
            viewLevel: 'metodologia'
        };
    }

    if (segments[0] === 'descargas') {
        const selectedProgramType = normalizeProgramType(segments[1]);
        return {
            ...routeFromSearch(''),
            activeSection: 'descargas',
            selectedProgramType,
            viewLevel: 'indicadores',
            selectedProgramId: segments[2] || null
        };
    }

    if (!getProgramType(segments[0])) return routeFromSearch(search);

    const [selectedProgramType, selectedProgramId = null, expandedIndicatorId = null] = segments;
    return {
        activeSection: selectedProgramId ? 'indicadores' : 'inicio',
        selectedProgramType,
        viewLevel: selectedProgramId ? 'indicadores' : (getProgramType(selectedProgramType).hierarchical ? 'rectores' : 'programas'),
        selectedRector: null,
        selectedGeneral: null,
        selectedProgramId,
        expandedProgramRector: null,
        expandedIndicatorId
    };
}

export function routeUrl(currentHref, route) {
    const url = new URL(currentHref);
    const requestedSection = normalizeSection(route.activeSection);
    const section = APP_SECTIONS.includes(requestedSection) ? requestedSection : 'inicio';
    const type = normalizeProgramType(route.selectedProgramType);
    const programId = route.selectedProgramId;
    const indicatorId = route.expandedIndicatorId;

    ROUTE_PARAMS.forEach(name => url.searchParams.delete(name));
    url.hash = '';

    if (section === 'portada') {
        url.pathname = '/';
    } else if (section === 'metodologia') {
        url.pathname = '/metodologia';
    } else if (section === 'descargas') {
        const parts = ['descargas'];
        if (programId !== null && programId !== undefined) parts.push(type, String(programId));
        url.pathname = `/${parts.map(encodeURIComponent).join('/')}`;
    } else if (section === 'indicadores' && programId !== null && programId !== undefined) {
        const parts = [type, String(programId)];
        if (indicatorId) parts.push(String(indicatorId));
        url.pathname = `/${parts.map(encodeURIComponent).join('/')}`;
    } else {
        url.pathname = `/${encodeURIComponent(type)}`;
    }

    return url.href;
}

export function restoreRoute(state, route) {
    const activeSection = normalizeSection(route.activeSection);
    state.activeSection = APP_SECTIONS.includes(activeSection) ? activeSection : 'portada';
    state.selectedProgramType = normalizeProgramType(route.selectedProgramType);
    state.viewLevel = ['portada', 'rectores', 'generales', 'programas', 'indicadores', 'metodologia'].includes(route.viewLevel)
        ? route.viewLevel
        : (state.activeSection === 'portada' ? 'portada' : 'rectores');
    state.selectedRector = route.selectedRector || null;
    state.selectedGeneral = route.selectedGeneral || null;
    state.selectedProgramId = route.selectedProgramId == null || route.selectedProgramId === ''
        ? null
        : String(route.selectedProgramId);
    state.expandedProgramRector = typeof route.expandedProgramRector === 'string' && route.expandedProgramRector.trim()
        ? route.expandedProgramRector
        : null;
    state.expandedIndicatorId = route.expandedIndicatorId == null ? null : String(route.expandedIndicatorId);
}

export function reconcileRoute(
    state,
    programs,
    { validateIndicator = false, validateProgram = validateIndicator } = {}
) {
    const availablePrograms = Array.isArray(programs) ? programs : [];
    const selectedProgram = findProgram(availablePrograms, state.selectedProgramType, state.selectedProgramId);

    if (state.activeSection === 'portada') {
        state.viewLevel = 'portada';
        state.selectedProgramType = DEFAULT_PROGRAM_TYPE;
        state.selectedProgramId = null;
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.expandedProgramRector = null;
        state.expandedIndicatorId = null;
        return;
    }

    if (state.selectedProgramId !== null && !selectedProgram && validateProgram) {
        state.selectedProgramId = null;
        if (state.activeSection === 'indicadores') state.activeSection = 'inicio';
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
            && !selectedProgram.indicadores?.some(indicator => String(indicator.id) === state.expandedIndicatorId)
        ) {
            state.expandedIndicatorId = null;
        }
        return;
    }

    if (!getProgramType(state.selectedProgramType)?.hierarchical) {
        state.viewLevel = 'programas';
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.expandedProgramRector = null;
        state.expandedIndicatorId = null;
        return;
    }

    const typePrograms = availablePrograms.filter(program => programTypeOf(program) === state.selectedProgramType);
    const rectorPrograms = typePrograms.filter(program => program.ejeRector === state.selectedRector);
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
    state.viewLevel = state.selectedRector ? (state.selectedGeneral ? 'programas' : 'generales') : 'rectores';
    state.expandedIndicatorId = null;
}

export function revealProgramInSidebar(state, program) {
    if (!program?.ejeRector || !program?.ejeGeneral) return;
    state.expandedSidebarRectors.clear();
    state.expandedSidebarGenerals.clear();
    state.expandedSidebarRectors.add(program.ejeRector);
    state.expandedSidebarGenerals.add(`${program.ejeRector}::${program.ejeGeneral}`);
}
