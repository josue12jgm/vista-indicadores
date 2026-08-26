/** Punto de entrada del tablero y orquestación de sus vistas. */
import { loadProgramsWithIndicators, mergeCatalogWithPrograms } from './api.js';
import { programCatalog } from './catalog.js';
import { createAnnualChart } from './components/annualChart.js';
import { createHistoricChart } from './components/historicChart.js';
import { INDICATORS_API_BASE_URL } from './config.js';
import { createIndicatorController } from './controllers/indicatorController.js';
import { createReportController } from './controllers/reportController.js';
import { clearProgramsCache, readProgramsCache, writeProgramsCache } from './services/programCache.js';
import { escapeHtml, formatValue } from './utils/format.js';
import { createColorThemeController } from './utils/colorTheme.js';
import { createThemeByRector, getEjeTheme as getTheme, getShortRectorLabel as getShortThemeLabel, themeStyle as getThemeStyle } from './utils/theme.js';
import {
    activateSection,
    createAppState,
    programDirectoryPrograms,
    reconcileRoute,
    restoreRoute,
    routeFromSearch,
    revealProgramInSidebar,
    routeSnapshot,
    routeUrl,
    showAllProgramGenerals as showAllProgramGeneralsState,
    toggleProgramRector as toggleProgramRectorState
} from './state.js';
import {
    renderAnnualChart,
    renderAnnualKpis,
    renderHistoricChart,
    renderIndicatorsView
} from './views/indicators.js';
import { renderMethodologyView } from './views/methodology.js';
import {
    renderHomeView,
    renderProgramPicker as renderProgramPickerView,
    renderProgramSelection as renderProgramSelectionView,
    renderProgramsDirectory
} from './views/programs.js';
import { renderReportsView } from './views/reports.js';
import { renderSidebar } from './views/sidebar.js';

let programsData = [];
let themeByRector = new Map();
let state = null;
let indicatorLoadStatus = 'loading';
let indicatorLoadMessage = '';
let indicatorLoadNoticeTitle = '';
let colorThemeController = null;

const ui = {};
const annualChart = createAnnualChart();
const historicChart = createHistoricChart();
const getSelectedProgram = () => programsData.find(item => item.numero === state?.selectedProgramId);
const getProgramsWithIndicators = () => programsData.filter(program => program.indicadores?.length > 0);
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
    'select-rector': ({ value }) => selectRector(value),
    'toggle-program-rector': ({ value }) => toggleProgramRector(value),
    'select-general': ({ value, rector }) => selectGeneral(value, rector),
    'select-program': ({ id }) => selectProgram(Number(id)),
    'show-all-generals': () => showAllProgramGenerals(),
    'toggle-ficha': ({ id }) => toggleFicha(id),
    'chart-mode': ({ id, mode }) => setFichaChartMode(id, mode),
    'download-ficha': ({ id }) => indicatorController.downloadFicha(id),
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
    try {
        programsData = cachedPrograms?.programs || mergeCatalogWithPrograms(programCatalog, []);
    } catch {
        clearProgramsCache();
        cachedPrograms = null;
        programsData = mergeCatalogWithPrograms(programCatalog, []);
    }
    indicatorLoadStatus = cachedPrograms ? 'loaded' : 'loading';
    themeByRector = createThemeByRector(programsData);
    state = createAppState(programsData);
    restoreRoute(state, routeFromSearch(window.location.search));
    reconcileRoute(state, programsData, { validateIndicator: Boolean(cachedPrograms) });
    revealProgramInSidebar(state, programsData.find(program => program.numero === state.selectedProgramId));
    colorThemeController = createColorThemeController({ onChange: handleColorThemeChange });
    syncColorThemeControl(colorThemeController.theme);

    ui.sidebarToggle.addEventListener('click', () => setSidebarOpen(true));
    document.addEventListener('click', onActionClick);
    document.addEventListener('change', onActionChange);
    document.addEventListener('keydown', onActionKeydown);
    window.addEventListener('popstate', onBrowserHistoryChange);

    renderAll(true);
    syncBrowserHistory(true);

    try {
        const { programs: apiPrograms, failedProgramNumbers } = await loadProgramsWithIndicators({
            baseUrl: INDICATORS_API_BASE_URL
        });
        if (!failedProgramNumbers.length) writeProgramsCache(apiPrograms);
        programsData = apiPrograms;
        themeByRector = createThemeByRector(programsData);
        state.filteredPrograms = [...programsData];
        indicatorLoadStatus = 'loaded';
        indicatorLoadMessage = failedProgramNumbers.length
            ? `No fue posible actualizar los indicadores de los programas ${failedProgramNumbers.join(', ')}.`
            : '';
        indicatorLoadNoticeTitle = failedProgramNumbers.length ? 'Actualización parcial' : '';
        reconcileRoute(state, programsData, { validateIndicator: true });
        revealProgramInSidebar(state, programsData.find(program => program.numero === state.selectedProgramId));
    } catch (error) {
        if (cachedPrograms) {
            const savedAt = new Date(cachedPrograms.savedAt).toLocaleString('es-MX');
            indicatorLoadMessage = `No fue posible actualizar los indicadores. Se muestran los datos guardados del ${savedAt}.`;
            indicatorLoadNoticeTitle = 'Datos guardados';
        } else {
            indicatorLoadStatus = 'error';
            indicatorLoadMessage = error.message || 'Verifica que el servidor de indicadores esté disponible.';
            indicatorLoadNoticeTitle = '';
            reconcileRoute(state, programsData, { validateProgram: true });
        }
    }

    renderAll(false);
    syncBrowserHistory(true);
    revealRestoredContent();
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
    if (programPicker) selectProgramForSection(Number(programPicker.value), programPicker.dataset.section);

}

function onActionKeydown(event) {
    if (event.key === 'Escape' && state.sidebarOpen) {
        setSidebarOpen(false);
        ui.sidebarToggle.focus();
        return;
    }

    if (event.key !== 'Enter' && event.key !== ' ') return;

    const row = event.target.closest('.ind-row[data-action]');
    if (!row) return;

    event.preventDefault();
    row.click();
}

function renderAll(animateMain = true) {
    renderPrimaryNavigation();
    renderProgramSidebar();
    renderMainContent(animateMain);
}

function renderPrimaryNavigation() {
    ui.primaryNav.querySelectorAll('[data-section]').forEach(button => {
        const isActive = button.dataset.section === state.activeSection;
        button.classList.toggle('active', isActive);
        if (isActive) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
    });
}

function renderProgramSidebar() {
    ui.sidebarTree.innerHTML = renderSidebar(state.filteredPrograms, state, themeByRector)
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

function onBrowserHistoryChange() {
    restoreRoute(state, routeFromSearch(window.location.search));
    reconcileRoute(state, programsData, { validateIndicator: indicatorLoadStatus === 'loaded' });
    revealProgramInSidebar(state, programsData.find(program => program.numero === state.selectedProgramId));

    renderAll(false);
    syncBrowserHistory(true);
    revealRestoredContent();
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

        if (state.activeSection === 'programas' && state.selectedGeneral) {
            document.querySelector('.inline-program-panel')?.scrollIntoView({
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

function selectSection(section) {
    const previousSection = state.activeSection;
    if (!activateSection(state, section)) return;

    setSidebarOpen(false);
    commitNavigation();

    if (section === 'metodologia') {
        window.requestAnimationFrame(revealMethodologyHeading);
    } else if (previousSection === 'metodologia' && section === 'indicadores') {
        window.requestAnimationFrame(() => {
            document.getElementById('indicadores-heading')?.focus({ preventScroll: true });
        });
    } else if (section === 'programas' && state.selectedProgramId) {
        window.requestAnimationFrame(focusSelectedProgram);
    }
}

function selectRector(name) {
    state.activeSection = 'programas';
    state.expandedProgramRector = name;
    state.selectedRector = name;
    state.selectedGeneral = null;
    state.expandedIndicatorId = null;
    state.viewLevel = 'generales';
    commitNavigation();

    window.requestAnimationFrame(() => {
        const group = [...ui.mainContent.querySelectorAll('[data-rector-group]')]
            .find(item => item.dataset.rectorGroup === name);
        if (!group) return;

        group.focus({ preventScroll: true });
        group.scrollIntoView({ behavior: reducedMotionBehavior(), block: 'start' });
    });
}

function selectGeneral(name, rector = null) {
    const selectedRector = rector || state.selectedRector;
    const isOpen = state.selectedRector === selectedRector && state.selectedGeneral === name;

    state.activeSection = 'programas';
    state.expandedProgramRector = selectedRector;
    state.selectedRector = selectedRector;
    state.selectedGeneral = isOpen ? null : name;
    state.expandedIndicatorId = null;
    state.viewLevel = isOpen ? 'generales' : 'programas';
    commitNavigation(false);

    window.requestAnimationFrame(() => {
        const card = [...ui.mainContent.querySelectorAll('.card-general[data-rector]')]
            .find(item => item.dataset.rector === selectedRector && item.dataset.value === name);
        card?.focus({ preventScroll: true });

        if (!isOpen) {
            document.querySelector('.inline-program-panel')?.scrollIntoView({
                behavior: reducedMotionBehavior(),
                block: 'nearest'
            });
        }
    });
}

function toggleProgramRector(name) {
    state.activeSection = 'programas';
    state.expandedIndicatorId = null;
    toggleProgramRectorState(state, name);
    commitNavigation(false);

    window.requestAnimationFrame(() => {
        const toggle = [...ui.mainContent.querySelectorAll('[data-action="toggle-program-rector"]')]
            .find(item => item.dataset.value === name);
        toggle?.focus({ preventScroll: true });
        toggle?.closest('.rector-general-group')?.scrollIntoView({
            behavior: reducedMotionBehavior(),
            block: 'nearest'
        });
    });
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

function showAllProgramGenerals() {
    showAllProgramGeneralsState(state);
    setSidebarOpen(false);
    commitNavigation(false);

    window.requestAnimationFrame(() => {
        ui.mainContent.querySelector('#programs-directory-heading')?.focus({ preventScroll: true });
    });
}

function selectProgram(id) {
    const program = programsData.find(item => item.numero === id);
    if (!program) return;

    state.selectedRector = program.ejeRector;
    state.selectedGeneral = program.ejeGeneral;
    state.selectedProgramId = id;
    state.expandedIndicatorId = null;
    state.activeSection = 'indicadores';
    state.viewLevel = 'indicadores';
    revealProgramInSidebar(state, program);
    setSidebarOpen(false);
    commitNavigation();
}

function selectProgramForSection(id, section) {
    if (!['indicadores', 'descargas'].includes(section)) return;

    const program = programsData.find(item => item.numero === id);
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
    state.selectedRector = program.ejeRector;
    state.selectedGeneral = program.ejeGeneral;
    state.selectedProgramId = program.numero;
    state.expandedIndicatorId = null;
    revealProgramInSidebar(state, program);
    commitNavigation();
}

function renderMainContent(animate = true) {
    annualChart.destroy();
    historicChart.destroy();

    if (state.activeSection === 'programas') {
        renderGeneralDirectory(programDirectoryPrograms(state), animate);
    } else if (state.activeSection === 'indicadores') {
        const program = programsData.find(item => item.numero === state.selectedProgramId);
        if (program) renderIndicadores(program, animate);
        else renderProgramSelection('indicadores', animate);
    } else if (state.activeSection === 'descargas') {
        renderDescargas(animate);
    } else if (state.activeSection === 'metodologia') {
        ui.mainContent.innerHTML = renderMethodologyView(animate);
    } else {
        renderRectores(state.filteredPrograms, animate);
    }

    if (state.activeSection !== 'metodologia' && (indicatorLoadStatus !== 'loaded' || indicatorLoadMessage)) {
        ui.mainContent.insertAdjacentHTML('afterbegin', renderIndicatorLoadNotice());
    }
}

function renderIndicatorLoadNotice() {
    const failed = indicatorLoadStatus === 'error';
    const cached = indicatorLoadStatus === 'loaded';
    const title = failed
        ? 'Indicadores no disponibles'
        : indicatorLoadNoticeTitle || (cached ? 'Datos guardados' : 'Cargando indicadores');
    const message = failed || cached
        ? indicatorLoadMessage
        : 'Consultando los programas e indicadores disponibles.';

    return `
        <div class="data-notice ${failed ? 'is-error' : ''}" role="${failed ? 'alert' : 'status'}">
            <strong>${title}</strong>
            <span>${escapeHtml(message)}</span>
        </div>`;
}

function renderGeneralDirectory(programs, animate = true) {
    ui.mainContent.innerHTML = renderProgramsDirectory({
        programs,
        themeByRector,
        state,
        loadStatus: indicatorLoadStatus,
        animate
    });
}

function renderProgramSelection(section, animate = true) {
    ui.mainContent.innerHTML = renderProgramSelectionView(getProgramsWithIndicators(), section, animate);
}

function renderProgramPicker(section, selectedProgramId = null, animationClass = '') {
    const selectedProgram = programsData.find(program => program.numero === selectedProgramId);
    return renderProgramPickerView(
        getProgramsWithIndicators(),
        section,
        selectedProgramId,
        animationClass,
        selectedProgram
    );
}

function renderRectores(programs, animate = true) {
    ui.mainContent.innerHTML = renderHomeView({
        programs,
        themeByRector,
        loadStatus: indicatorLoadStatus,
        animate
    });
}

function renderIndicadores(program, animate = true) {
    const theme = getEjeTheme(state.selectedRector);
    const indicators = program.indicadores || [];
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';

    ui.mainContent.innerHTML = renderIndicatorsView({
        program,
        pickerMarkup: renderProgramPicker('indicadores', program.numero, animationClass),
        methodologyHref: routeUrl(window.location.href, { activeSection: 'metodologia' }),
        themeStyle: themeStyle(theme),
        loadStatus: program.indicatorLoadError ? 'error' : indicatorLoadStatus,
        expandedIndicatorId: state.expandedIndicatorId,
        chartModes: state.fichaChartModes,
        annualYears: state.fichaAnnualYears,
        animate
    });

    const chartIndicator = indicators.find(indicator => indicator.id === state.expandedIndicatorId);
    if (!chartIndicator) return;

    const chartMode = state.fichaChartModes[chartIndicator.id] || 'historic';
    if (chartMode === 'historic') historicChart.mount(chartIndicator);
    else annualChart.mount(chartIndicator, state.fichaAnnualYears[chartIndicator.id]);
}

function renderDescargas(animate = true) {
    const program = programsData.find(item => item.numero === state.selectedProgramId);
    if (!program) {
        renderProgramSelection('descargas', animate);
        return;
    }

    const theme = getEjeTheme(program.ejeRector);
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';

    ui.mainContent.innerHTML = renderReportsView({
        program,
        pickerMarkup: renderProgramPicker('descargas', program.numero, animationClass),
        themeStyle: themeStyle(theme),
        indicatorLoadStatus: program.indicatorLoadError ? 'error' : indicatorLoadStatus,
        downloadActive: reportController.isActive(),
        animate
    });
}

function toggleFicha(id) {
    state.expandedIndicatorId = state.expandedIndicatorId === id ? null : id;
    renderMainContent(false);
    syncBrowserHistory(true);

    if (state.expandedIndicatorId) {
        window.requestAnimationFrame(() => {
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            document.getElementById(`ficha-${id}`)?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
                block: 'start'
            });
        });
    }
}

function setFichaChartMode(id, mode) {
    if (!['annual', 'historic'].includes(mode)) return;
    if ((state.fichaChartModes[id] || 'historic') === mode) return;

    state.fichaChartModes[id] = mode;
    if (!updateFichaChart(id)) renderAll(false);
}

function setFichaAnnualYear(id, year) {
    const selectedYear = Number.parseInt(year, 10);
    if (!Number.isFinite(selectedYear) || state.fichaAnnualYears[id] === selectedYear) return;

    state.fichaAnnualYears[id] = selectedYear;
    if (!updateFichaChart(id)) renderAll(false);
}

function updateFichaChart(id) {
    const program = programsData.find(item => item.numero === state.selectedProgramId);
    const indicator = program?.indicadores?.find(item => item.id === id);
    const ficha = document.getElementById(`ficha-${id}`);
    const chartBody = ficha?.querySelector('.chart-body');
    const kpis = ficha?.querySelector('.ficha-kpis');
    if (!indicator || !ficha || !chartBody || !kpis) return false;

    const mode = state.fichaChartModes[id] || 'historic';
    const selectedYear = state.fichaAnnualYears[id];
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
