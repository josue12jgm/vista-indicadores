/** Punto de entrada del tablero y orquestación de sus vistas. */
import { loadIndicatorsData, loadProgramsCatalog, mergeCatalogWithPrograms } from './api.js';
import { DEFAULT_PROGRAM_TYPE, PROGRAM_TYPES, programCatalog } from './catalog.js';
import { createAnnualChart } from './components/annualChart.js';
import { createHistoricChart } from './components/historicChart.js';
import { INDICATORS_API_BASE_URL } from './config.js';
import { createIndicatorController } from './controllers/indicatorController.js';
import { createReportController } from './controllers/reportController.js';
import { clearProgramsCache, readProgramsCache, writeProgramsCache } from './services/programCache.js';
import { escapeHtml, formatValue } from './utils/format.js';
import { createColorThemeController } from './utils/colorTheme.js';
import { activateMotionMoments } from './utils/motion.js';
import { createThemeByRector, getEjeTheme as getTheme, getShortRectorLabel as getShortThemeLabel, themeStyle as getThemeStyle } from './utils/theme.js';
import {
    activateSection,
    createAppState,
    findProgram,
    reconcileRoute,
    restoreRoute,
    routeFromLocation,
    revealProgramInSidebar,
    routeSnapshot,
    routeUrl,
    selectProgramType as selectProgramTypeState,
} from './state.js';
import {
    renderAnnualChart,
    renderAnnualKpis,
    renderHistoricChart,
    renderIndicatorsView
} from './views/indicators.js';
import { renderLandingView } from './views/home.js';
import { renderMethodologyView } from './views/methodology.js';
import {
    renderDirectProgramsView,
    renderHomeView,
    renderProgramPicker as renderProgramPickerView,
    renderProgramsDirectory,
    renderProgramSelection as renderProgramSelectionView
} from './views/programs.js';
import { renderReportsView } from './views/reports.js';
import { renderSidebar } from './views/sidebar.js';

let programsData = [];
let themeByRector = new Map();
let state = null;
let indicatorLoadStatus = 'loading';
let indicatorLoadMessage = '';
let colorThemeController = null;
let catalogCacheSavedAt = null;
const indicatorRequests = new Map();

const ui = {};
const annualChart = createAnnualChart();
const historicChart = createHistoricChart();
const getSelectedProgram = () => findProgram(
    programsData,
    state?.selectedProgramType,
    state?.selectedProgramId
);
const getProgramsWithIndicators = () => programsData.filter(program =>
    program.numeroIndicadores > 0 || program.indicadores?.length > 0
);
const indicatorController = createIndicatorController({
    getSelectedProgram,
    apiBaseUrl: INDICATORS_API_BASE_URL
});
const reportController = createReportController({
    getSelectedProgram,
    apiBaseUrl: INDICATORS_API_BASE_URL
});
const clickActionHandlers = {
    'select-section': ({ section }) => selectSection(section),
    'select-program-type': ({ programType }) => selectProgramType(programType),
    'select-rector': ({ value }) => selectRector(value),
    'change-rector': () => revealRectorSelector(),
    'select-general-tab': ({ general }) => selectGeneralTab(general),
    'select-program': ({ id }) => selectProgram(id),
    'toggle-ficha': ({ id }) => toggleFicha(id),
    'retry-indicators': () => retrySelectedProgramIndicators(),
    'chart-mode': ({ id, mode }) => setFichaChartMode(id, mode),
    'download-ficha': ({ id }) => indicatorController.downloadFicha(id),
    'download-generated-ficha': ({ id }) => indicatorController.downloadGeneratedFicha(id),
    'close-ficha-error-alert': ({ id }) => indicatorController.closeFichaErrorAlert(id),
    'close-missing-ficha-alert': ({ id }) => indicatorController.closeMissingFichaAlert(id),
    'download-history-csv': ({ id }) => indicatorController.downloadHistoryCsv(id),
    'download-program-package': ({ type, target }) => reportController.downloadProgramPackage(type, target),
    'toggle-sidebar-rector': ({ value }) => toggleSidebarBranch(state.expandedSidebarRectors, value),
    'toggle-sidebar-general': ({ target }) => toggleSidebarGeneral(target),
    'close-sidebar': () => setSidebarOpen(false),
    'toggle-sidebar-compact': () => toggleSidebarCompact(),
    'toggle-color-theme': () => colorThemeController?.toggle()
};



function getEjeTheme(name) {
    return getTheme(themeByRector, name);
}

function getShortRectorLabel(name) {
    return getShortThemeLabel(themeByRector, name);
}

function themeStyle(theme) {
    return getThemeStyle(theme);
}

function prepareCachedPrograms(programs) {
    return programs.map(program => ({
        ...program,
        indicatorsLoaded: program.numeroIndicadores === 0 || program.indicatorsLoaded !== false,
        indicatorLoadError: false
    }));
}

function prepareCatalogPrograms(apiPrograms) {
    return mergeCatalogWithPrograms(programCatalog, apiPrograms).map(program => ({
        ...program,
        indicatorsLoaded: program.numeroIndicadores === 0,
        indicatorLoadError: false
    }));
}

function programIndicatorLoadStatus(program) {
    if (indicatorLoadStatus !== 'loaded') return indicatorLoadStatus;
    if (program.indicatorLoadError) return 'error';
    return program.indicatorsLoaded === false ? 'loading' : 'loaded';
}

async function ensureProgramIndicators(programNumber) {
    const program = findProgram(programsData, state.selectedProgramType, programNumber);
    if (!program || program.indicatorsLoaded !== false || program.numeroIndicadores === 0) return;
    if (program.tipo !== DEFAULT_PROGRAM_TYPE) return;
    const requestKey = program.key;
    if (indicatorRequests.has(requestKey)) return indicatorRequests.get(requestKey);

    program.indicatorLoadError = false;
    program.indicatorLoadMessage = '';
    if (String(state?.selectedProgramId) === String(programNumber)) renderMainContent(false);

    const request = loadIndicatorsData({
        baseUrl: INDICATORS_API_BASE_URL,
        programNumber: program.numero
    }).then(indicators => {
        program.indicadores = indicators;
        program.numeroIndicadores = indicators.length;
        program.indicatorsLoaded = true;
        program.indicatorLoadError = false;
        program.indicatorLoadMessage = '';
        program.indicatorLoadWarning = indicators.normalizationIssues?.length
            ? `${indicators.normalizationIssues.length} registros no pudieron procesarse.`
            : '';
        program.indicatorsSavedAt = Date.now();
        writeProgramsCache(programsData, { catalogSavedAt: catalogCacheSavedAt });
    }).catch(error => {
        program.indicatorLoadError = true;
        program.indicatorLoadMessage = error.message || 'No fue posible consultar los indicadores.';
    }).finally(() => {
        indicatorRequests.delete(requestKey);
        if (String(state?.selectedProgramId) !== String(programNumber)) return;

        reconcileRoute(state, programsData, { validateIndicator: program.indicatorsLoaded });
        renderProgramSidebar();
        renderMainContent(false);
        revealRestoredContent();
    });

    indicatorRequests.set(requestKey, request);
    return request;
}

function ensureSelectedProgramIndicators() {
    if (!['indicadores', 'descargas'].includes(state.activeSection) || !state.selectedProgramId) return;
    void ensureProgramIndicators(state.selectedProgramId);
}

function retrySelectedProgramIndicators() {
    const program = getSelectedProgram();
    if (!program) return;
    program.indicatorLoadError = false;
    program.indicatorsLoaded = false;
    renderMainContent(false);
    void ensureProgramIndicators(program.id ?? program.numero);
}

async function init() {
    ui.primaryNav = document.getElementById('primary-nav');
    ui.mainContent = document.getElementById('main-content');
    ui.workspace = document.querySelector('.main-workspace');
    ui.sidebar = document.getElementById('program-sidebar');
    ui.sidebarTree = document.getElementById('sidebar-tree');
    ui.sidebarToggle = document.getElementById('sidebar-toggle');
    ui.sidebarCollapse = document.getElementById('sidebar-collapse');
    ui.sidebarBackdrop = document.getElementById('sidebar-backdrop');
    ui.colorThemeToggle = document.getElementById('color-theme-toggle');
    ui.colorThemeIcon = document.getElementById('color-theme-icon');

    let cachedPrograms = readProgramsCache();
    catalogCacheSavedAt = cachedPrograms?.savedAt ?? null;
    try {
        programsData = cachedPrograms
            ? prepareCachedPrograms(cachedPrograms.programs)
            : mergeCatalogWithPrograms(programCatalog, []);
    } catch {
        clearProgramsCache();
        cachedPrograms = null;
        programsData = mergeCatalogWithPrograms(programCatalog, []);
    }
    indicatorLoadStatus = cachedPrograms ? 'loaded' : 'loading';
    themeByRector = createThemeByRector(programsData);
    state = createAppState(programsData);
    restoreRoute(state, routeFromLocation(window.location.pathname, window.location.search));
    const restoredProgram = getSelectedProgram();
    reconcileRoute(state, programsData, {
        validateIndicator: Boolean(cachedPrograms) && restoredProgram?.indicatorsLoaded !== false,
        validateProgram: state.selectedProgramType !== DEFAULT_PROGRAM_TYPE || Boolean(cachedPrograms)
    });
    revealProgramInSidebar(state, restoredProgram);
    colorThemeController = createColorThemeController({ onChange: handleColorThemeChange });
    syncColorThemeControl(colorThemeController.theme);

    ui.sidebarToggle.addEventListener('click', () => setSidebarOpen(true));
    document.addEventListener('click', onActionClick);
    document.addEventListener('change', onActionChange);
    document.addEventListener('keydown', onActionKeydown);
    window.addEventListener('popstate', onBrowserHistoryChange);

    renderAll(true);
    syncBrowserHistory(true);

    if (!cachedPrograms) {
        try {
            const apiPrograms = await loadProgramsCatalog({ baseUrl: INDICATORS_API_BASE_URL });
            programsData = prepareCatalogPrograms(apiPrograms);
            catalogCacheSavedAt = Date.now();
            writeProgramsCache(programsData, { catalogSavedAt: catalogCacheSavedAt });
            themeByRector = createThemeByRector(programsData);
            state.filteredPrograms = [...programsData];
            indicatorLoadStatus = 'loaded';
            indicatorLoadMessage = '';
            reconcileRoute(state, programsData, { validateProgram: true });
            revealProgramInSidebar(state, getSelectedProgram());
        } catch (error) {
            indicatorLoadStatus = 'error';
            indicatorLoadMessage = error.message || 'Verifica que el servidor de indicadores esté disponible.';
            reconcileRoute(state, programsData, { validateProgram: true });
        }
    }

    renderAll(false);
    syncBrowserHistory(true);
    revealRestoredContent();
    ensureSelectedProgramIndicators();
}

function handleColorThemeChange(theme) {
    syncColorThemeControl(theme);
    if (state && ui.mainContent) {
        renderProgramSidebar();
        renderMainContent(false);
    }
}

function syncColorThemeControl(theme) {
    if (!ui.colorThemeToggle) return;

    const isDark = theme === 'dark';
    const title = isDark ? 'Activar modo claro' : 'Activar modo oscuro';
    ui.colorThemeToggle.setAttribute('aria-pressed', String(isDark));
    ui.colorThemeToggle.setAttribute('aria-label', title);
    ui.colorThemeToggle.title = title;
    ui.colorThemeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
}

function onActionClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    const handler = clickActionHandlers[target.dataset.action];
    if (!handler) return;

    if (target.matches('a[href]')) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
    }

    handler({ ...target.dataset, target });
}

function onActionChange(event) {
    const target = event.target.closest('[data-action="annual-year"]');
    if (target) setFichaAnnualYear(target.dataset.id, target.value);

    const programPicker = event.target.closest('[data-action="select-program-picker"]');
    if (programPicker) selectProgramForSection(programPicker.value, programPicker.dataset.section);

}

function onActionKeydown(event) {
    if (event.key === 'Escape' && state.sidebarOpen) {
        setSidebarOpen(false);
        ui.sidebarToggle.focus();
        return;
    }

    const tab = event.target.closest?.('[role="tab"][data-action="select-general-tab"]');
    if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        moveTabFocus(tab, event.key);
        return;
    }

}

function moveTabFocus(currentTab, key) {
    const tablist = currentTab.closest('[role="tablist"]');
    if (!tablist) return;

    const tabs = [...tablist.querySelectorAll('[role="tab"][data-action="select-general-tab"]')];
    const index = tabs.indexOf(currentTab);
    if (index < 0) return;

    let nextIndex = index;
    if (key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    else if (key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    else if (key === 'Home') nextIndex = 0;
    else if (key === 'End') nextIndex = tabs.length - 1;

    const nextTab = tabs[nextIndex];
    if (!nextTab || nextTab === currentTab) return;

    nextTab.focus();
    nextTab.click();
}

function renderAll(animateMain = true) {
    renderPrimaryNavigation();
    renderProgramSidebar();
    renderMainContent(animateMain);
    syncDocumentTitle();
}

function syncDocumentTitle() {
    const program = getSelectedProgram();
    const sectionTitle = {
        portada: 'Inicio',
        descargas: 'Descargas',
        metodologia: 'Metodología'
    }[state.activeSection];
    const title = program?.nombre || sectionTitle || PROGRAM_TYPES.find(type => type.id === state.selectedProgramType)?.label;
    document.title = title
        ? `${title} · SIRA Nayarit`
        : 'SIRA · Seguimiento de Indicadores · Nayarit';
}

function renderPrimaryNavigation() {
    ui.primaryNav.querySelectorAll('[data-program-type]').forEach(link => {
        const isActive = ['inicio', 'indicadores'].includes(state.activeSection)
            && link.dataset.programType === state.selectedProgramType;
        link.classList.toggle('active', isActive);
        if (isActive) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
    });

    ui.primaryNav.querySelectorAll('[data-section]').forEach(button => {
        const isActive = button.dataset.section === state.activeSection;
        button.classList.toggle('active', isActive);
        if (isActive) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
    });

    window.requestAnimationFrame(() => {
        ui.primaryNav.querySelector('[aria-current="page"]')?.scrollIntoView({
            behavior: 'auto',
            block: 'nearest',
            inline: 'nearest'
        });
    });
}

function renderProgramSidebar() {
    const sidebarPrograms = state.filteredPrograms.filter(program => (
        program.tipo === state.selectedProgramType && program.ejeRector && program.ejeGeneral
    ));
    ui.sidebarTree.innerHTML = renderSidebar(sidebarPrograms, state, themeByRector)
        || '<p class="sidebar-empty">Sin programas disponibles.</p>';
}

function toggleSidebarBranch(branches, value) {
    if (branches.has(value)) branches.delete(value);
    else branches.add(value);

    renderProgramSidebar();
}

function toggleSidebarGeneral(button) {
    const { rector, general } = button.dataset;
    if (!rector || !general) return;

    const key = `${rector}::${general}`;
    const isOpen = button.getAttribute('aria-expanded') !== 'true';
    const branch = button.closest('.sidebar-general');
    const programs = button.nextElementSibling;

    if (isOpen) state.expandedSidebarGenerals.add(key);
    else state.expandedSidebarGenerals.delete(key);

    if (!branch || !programs?.classList.contains('sidebar-programs')) {
        renderProgramSidebar();
        return;
    }

    button.setAttribute('aria-expanded', String(isOpen));
    branch.classList.toggle('is-expanded', isOpen);
    programs.classList.toggle('is-expanded', isOpen);
    programs.hidden = !isOpen;
}

function setSidebarOpen(isOpen) {
    state.sidebarOpen = isOpen;
    ui.sidebar.classList.toggle('is-open', isOpen);
    ui.sidebarBackdrop.hidden = !isOpen;
    ui.sidebarToggle.setAttribute('aria-expanded', String(isOpen));
}

function toggleSidebarCompact() {
    state.sidebarCompact = !state.sidebarCompact;
    ui.workspace.classList.toggle('sidebar-collapsed', state.sidebarCompact);

    const label = state.sidebarCompact ? 'Expandir navegación' : 'Contraer navegación';
    ui.sidebarCollapse.setAttribute('aria-label', label);
    ui.sidebarCollapse.setAttribute('aria-pressed', String(state.sidebarCompact));
    ui.sidebarCollapse.title = label;
}

function syncBrowserHistory(replace = false) {
    if (!window.history?.pushState) return;

    const method = replace ? 'replaceState' : 'pushState';
    const route = routeSnapshot(state);
    window.history[method]({ appRoute: route }, '', routeUrl(window.location.href, route));
}

function onBrowserHistoryChange(event) {
    restoreRoute(state, event.state?.appRoute || routeFromLocation(window.location.pathname, window.location.search));
    const selectedProgram = getSelectedProgram();
    reconcileRoute(state, programsData, {
        validateIndicator: indicatorLoadStatus === 'loaded' && selectedProgram?.indicatorsLoaded !== false,
        validateProgram: indicatorLoadStatus === 'loaded'
    });
    revealProgramInSidebar(state, selectedProgram);

    renderAll(false);
    syncBrowserHistory(true);
    revealRestoredContent();
    ensureSelectedProgramIndicators();
}

function revealRestoredContent() {
    window.requestAnimationFrame(() => {
        if (state.activeSection === 'metodologia') {
            revealMethodologyHeading();
            return;
        }

        if (state.activeSection === 'indicadores' && state.expandedIndicatorId) {
            document.getElementById(`ficha-${state.expandedIndicatorId}`)?.scrollIntoView({
                behavior: 'auto',
                block: 'start'
            });
            return;
        }

        if (state.activeSection === 'inicio' && state.selectedGeneral) {
            const panel = [...ui.mainContent.querySelectorAll('.general-program-group')]
                .find(item => item.dataset.rector === state.selectedRector && item.dataset.general === state.selectedGeneral);
            panel?.scrollIntoView({
                behavior: 'auto',
                block: 'nearest'
            });
        }
    });
}

function revealMethodologyHeading() {
    const heading = document.getElementById('methodology-heading');
    window.scrollTo({
        top: 0,
        behavior: 'auto',
    });
    heading?.focus({ preventScroll: true });
}

function commitNavigation(animate = true) {
    renderAll(animate);
    syncBrowserHistory();
}

function selectProgramType(programType) {
    if (!PROGRAM_TYPES.some(item => item.id === programType)) return;
    if (!selectProgramTypeState(state, programType)) return;
    setSidebarOpen(false);
    commitNavigation();
    window.requestAnimationFrame(() => {
        ui.mainContent.querySelector('h1')?.focus({ preventScroll: true });
    });
}

function selectSection(section) {
    const previousSection = state.activeSection;
    if (!activateSection(state, section)) return;

    setSidebarOpen(false);
    commitNavigation();
    ensureSelectedProgramIndicators();

    if (section === 'metodologia') {
        window.requestAnimationFrame(revealMethodologyHeading);
    } else if (section === 'portada') {
        window.requestAnimationFrame(() => {
            document.getElementById('home-landing-title')?.focus({ preventScroll: true });
        });
    } else if (previousSection === 'metodologia' && section === 'indicadores') {
        window.requestAnimationFrame(() => {
            document.getElementById('indicadores-heading')?.focus({ preventScroll: true });
        });
    } else if (section === 'inicio' && state.selectedProgramId) {
        window.requestAnimationFrame(focusSelectedProgram);
    }
}

function selectRector(name) {
    state.activeSection = 'inicio';
    state.expandedProgramRector = name;
    state.selectedRector = name;
    state.selectedGeneral = null;
    state.expandedIndicatorId = null;
    state.viewLevel = 'generales';
    commitNavigation();

    window.requestAnimationFrame(() => {
        document.getElementById('programs-directory-heading')?.focus({ preventScroll: true });
        document.getElementById('home-programs')?.scrollIntoView({ behavior: reducedMotionBehavior(), block: 'start' });
    });
}

function selectGeneralTab(general) {
    if (!general || general === state.selectedGeneral) {
        if (general) {
            window.requestAnimationFrame(() => {
                document.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
            });
        }
        return;
    }

    state.selectedGeneral = general;
    state.viewLevel = 'programas';
    state.expandedIndicatorId = null;

    const homePrograms = document.getElementById('home-programs');
    if (homePrograms) {
        homePrograms.innerHTML = renderProgramsDirectory({
            programs: programsData.filter(program => program.ejeRector === state.selectedRector),
            themeByRector,
            state,
            loadStatus: indicatorLoadStatus,
            animate: false
        });
        syncBrowserHistory();
    } else {
        commitNavigation(false);
    }

    window.requestAnimationFrame(() => {
        document.querySelector('[role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
    });
}

function revealRectorSelector() {
    const selector = document.getElementById('rector-selector');
    const selected = selector?.querySelector('.card-rector[aria-expanded="true"]');
    selected?.focus({ preventScroll: true });
    selector?.scrollIntoView({ behavior: reducedMotionBehavior(), block: 'start' });
}

function reducedMotionBehavior() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function focusSelectedProgram() {
    const card = [...ui.mainContent.querySelectorAll('.card-programa[data-id]')]
        .find(item => Number(item.dataset.id) === state.selectedProgramId);
    if (!card) return;

    card.focus({ preventScroll: true });
    card.scrollIntoView({ behavior: reducedMotionBehavior(), block: 'nearest' });
}

function selectProgram(id) {
    const program = findProgram(programsData, state.selectedProgramType, id);
    if (!program) return;

    state.selectedRector = program.ejeRector ?? null;
    state.selectedGeneral = program.ejeGeneral ?? null;
    state.selectedProgramId = String(program.id ?? program.numero);
    state.expandedIndicatorId = null;
    state.activeSection = 'indicadores';
    state.viewLevel = 'indicadores';
    revealProgramInSidebar(state, program);
    setSidebarOpen(false);
    commitNavigation();
    ensureSelectedProgramIndicators();
    window.requestAnimationFrame(() => {
        document.getElementById(`program-title-${program.numero}`)?.focus({ preventScroll: true });
    });
}

function selectProgramForSection(id, section) {
    if (!['indicadores', 'descargas'].includes(section)) return;

    const [type, ...idParts] = String(id).split(':');
    const selectedId = idParts.join(':');
    const program = findProgram(programsData, type, selectedId);
    if (!program) {
        state.activeSection = section;
        state.viewLevel = 'indicadores';
        state.selectedRector = null;
        state.selectedGeneral = null;
        state.selectedProgramId = null;
        state.expandedIndicatorId = null;
        commitNavigation();
        return;
    }

    state.activeSection = section;
    state.viewLevel = 'indicadores';
    state.selectedProgramType = program.tipo;
    state.selectedRector = program.ejeRector ?? null;
    state.selectedGeneral = program.ejeGeneral ?? null;
    state.selectedProgramId = String(program.id ?? program.numero);
    state.expandedIndicatorId = null;
    revealProgramInSidebar(state, program);
    commitNavigation();
    ensureSelectedProgramIndicators();
    window.requestAnimationFrame(() => {
        const headingId = section === 'descargas'
            ? 'report-program-title'
            : `program-title-${program.numero}`;
        document.getElementById(headingId)?.focus({ preventScroll: true });
    });
}

function renderMainContent(animate = true) {
    annualChart.destroy();
    historicChart.destroy();

    if (state.activeSection === 'portada') {
        ui.mainContent.innerHTML = renderLandingView(animate);
    } else if (state.activeSection === 'indicadores') {
        const program = getSelectedProgram();
        if (program) renderIndicadores(program, animate);
        else renderProgramSelection('indicadores', animate);
    } else if (state.activeSection === 'descargas') {
        renderDescargas(animate);
    } else if (state.activeSection === 'metodologia') {
        ui.mainContent.innerHTML = renderMethodologyView(animate);
    } else {
        renderProgramTypeDirectory(animate);
    }

    if (
        ['inicio', 'indicadores', 'descargas'].includes(state.activeSection)
        && state.selectedProgramType === DEFAULT_PROGRAM_TYPE
        && indicatorLoadStatus !== 'loaded'
    ) {
        ui.mainContent.insertAdjacentHTML('afterbegin', renderIndicatorLoadNotice());
    }

    activateMotionMoments(ui.mainContent);
}

function renderIndicatorLoadNotice() {
    const failed = indicatorLoadStatus === 'error';
    const title = failed ? 'Indicadores no disponibles' : 'Cargando indicadores';
    const message = failed
        ? indicatorLoadMessage
        : 'Consultando los programas disponibles.';

    return `
        <div class="data-notice ${failed ? 'is-error' : ''}" role="${failed ? 'alert' : 'status'}">
            <strong>${title}</strong>
            <span>${escapeHtml(message)}</span>
        </div>`;
}

function renderProgramSelection(section, animate = true) {
    ui.mainContent.innerHTML = renderProgramSelectionView(getProgramsWithIndicators(), section, animate);
}

function renderProgramPicker(section, selectedProgramId = null, animationClass = '') {
    const selectedProgram = findProgram(programsData, state.selectedProgramType, selectedProgramId);
    return renderProgramPickerView(
        getProgramsWithIndicators(),
        section,
        selectedProgramId,
        animationClass,
        selectedProgram
    );
}

function renderProgramTypeDirectory(animate = true) {
    const programs = state.filteredPrograms.filter(program => program.tipo === state.selectedProgramType);
    if (state.selectedProgramType === DEFAULT_PROGRAM_TYPE) {
        ui.mainContent.innerHTML = renderHomeView({
            programs,
            themeByRector,
            state,
            loadStatus: indicatorLoadStatus,
            animate
        });
        return;
    }

    ui.mainContent.innerHTML = renderDirectProgramsView({
        programs,
        programType: state.selectedProgramType,
        loadStatus: 'loaded',
        animate
    });
}

function renderIndicadores(program, animate = true) {
    const theme = getEjeTheme(state.selectedRector);
    const indicators = program.indicadores || [];
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';

    ui.mainContent.innerHTML = renderIndicatorsView({
        program,
        pickerMarkup: renderProgramPicker('indicadores', program.id ?? program.numero, animationClass),
        methodologyHref: routeUrl(window.location.href, { activeSection: 'metodologia' }),
        themeStyle: themeStyle(theme),
        loadStatus: programIndicatorLoadStatus(program),
        expandedIndicatorId: state.expandedIndicatorId,
        chartModes: Object.fromEntries(indicators.map(indicator => [
            indicator.id,
            state.fichaChartModes[indicatorStateKey(program, indicator.id)]
        ])),
        annualYears: Object.fromEntries(indicators.map(indicator => [
            indicator.id,
            state.fichaAnnualYears[indicatorStateKey(program, indicator.id)]
        ])),
        errorMessage: program.indicatorLoadMessage,
        animate
    });

    const chartIndicator = indicators.find(indicator => indicator.id === state.expandedIndicatorId);
    if (!chartIndicator) return;

    const stateKey = indicatorStateKey(program, chartIndicator.id);
    const chartMode = state.fichaChartModes[stateKey] || 'historic';
    if (chartMode === 'historic') historicChart.mount(chartIndicator);
    else annualChart.mount(chartIndicator, state.fichaAnnualYears[stateKey]);
}

function renderDescargas(animate = true) {
    const program = getSelectedProgram();
    if (!program) {
        renderProgramSelection('descargas', animate);
        return;
    }

    const theme = getEjeTheme(program.ejeRector);
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';

    ui.mainContent.innerHTML = renderReportsView({
        program,
        pickerMarkup: renderProgramPicker('descargas', program.id ?? program.numero, animationClass),
        themeStyle: themeStyle(theme),
        indicatorLoadStatus: programIndicatorLoadStatus(program),
        downloadActive: reportController.isActive(),
        animate
    });
}

function toggleFicha(id) {
    const isClosing = state.expandedIndicatorId === id;
    state.expandedIndicatorId = isClosing ? null : id;
    renderMainContent(false);
    syncBrowserHistory(true);

    if (state.expandedIndicatorId) {
        window.requestAnimationFrame(() => {
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            document.getElementById(`ficha-${id}`)?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
                block: 'start'
            });
            document.getElementById(`ficha-${id}`)?.querySelector('.btn-close-ficha')?.focus({ preventScroll: true });
        });
    } else {
        window.requestAnimationFrame(() => {
            document.getElementById(`row-${id}`)?.querySelector('.indicator-row-toggle')?.focus({ preventScroll: true });
        });
    }
}

function indicatorStateKey(program, indicatorId) {
    return `${program?.key || program?.numero || 'program'}:${indicatorId}`;
}

function setFichaChartMode(id, mode) {
    if (!['annual', 'historic'].includes(mode)) return;
    const key = indicatorStateKey(getSelectedProgram(), id);
    if ((state.fichaChartModes[key] || 'historic') === mode) return;

    state.fichaChartModes[key] = mode;
    if (!updateFichaChart(id)) renderAll(false);
}

function setFichaAnnualYear(id, year) {
    const selectedYear = Number.parseInt(year, 10);
    const key = indicatorStateKey(getSelectedProgram(), id);
    if (!Number.isFinite(selectedYear) || state.fichaAnnualYears[key] === selectedYear) return;

    state.fichaAnnualYears[key] = selectedYear;
    if (!updateFichaChart(id)) renderAll(false);
}

function updateFichaChart(id) {
    const program = getSelectedProgram();
    const indicator = program?.indicadores?.find(item => item.id === id);
    const ficha = document.getElementById(`ficha-${id}`);
    const chartBody = ficha?.querySelector('.chart-body');
    const kpis = ficha?.querySelector('.ficha-kpis');
    if (!indicator || !ficha || !chartBody || !kpis) return false;

    const key = indicatorStateKey(program, id);
    const mode = state.fichaChartModes[key] || 'historic';
    const selectedYear = state.fichaAnnualYears[key];
    annualChart.destroy();
    historicChart.destroy();
    chartBody.innerHTML = mode === 'historic'
        ? renderHistoricChart(indicator)
        : renderAnnualChart(indicator, selectedYear);
    kpis.innerHTML = renderAnnualKpis(indicator, selectedYear);

    ficha.querySelectorAll('[data-action="chart-mode"]').forEach(button => {
        const isActive = button.dataset.mode === mode;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
    });

    if (mode === 'historic') historicChart.mount(indicator);
    else annualChart.mount(indicator, selectedYear);

    return true;
}

document.addEventListener('DOMContentLoaded', init);
