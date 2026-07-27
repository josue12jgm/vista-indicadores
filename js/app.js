/** Punto de entrada del tablero y orquestación de sus vistas. */
import { calculateAverageProgress, getIndicators, groupBy } from './utils/collections.js';
import { loadIndicatorsData, mergeCatalogWithIndicators } from './api.js';
import { programCatalog } from './catalog.js';
import { INDICATORS_API_BASE_URL } from './config.js';
import { buildHistoryCsv, historyCsvFileName } from './utils/csv.js';
import { escapeHtml, formatPercent, formatValue, normalizeSearch } from './utils/format.js';
import { calculateExerciseProgress, latestReportedPoint, statusFromProgress } from './utils/indicatorMetrics.js';
import { addHistoryCsvFiles, indicatorsWithHistory, numberedFileName, reportPackageFileName } from './utils/reportPackages.js';
import { createThemeByRector, getEjeTheme as getTheme, getShortRectorLabel as getShortThemeLabel, themeStyle as getThemeStyle } from './utils/theme.js';
import { activateSection, createAppState, restoreRoute, revealProgramInSidebar, routeSnapshot, toggleProgramRector as toggleProgramRectorState } from './state.js';
import { renderSidebar } from './views/sidebar.js';

let programsData = [];
let themeByRector = new Map();
let state = null;
let indicatorLoadStatus = 'loading';
let indicatorLoadMessage = '';
let historicChart = null;
let reportDownloadActive = false;

const ui = {};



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

    programsData = mergeCatalogWithIndicators(programCatalog, []);
    themeByRector = createThemeByRector(programsData);
    state = createAppState(programsData);

    ui.sidebarToggle.addEventListener('click', () => setSidebarOpen(true));
    document.addEventListener('click', onActionClick);
    document.addEventListener('change', onActionChange);
    document.addEventListener('keydown', onActionKeydown);
    window.addEventListener('popstate', onBrowserHistoryChange);

    renderAll(true);
    syncBrowserHistory(true);

    try {
        const indicators = await loadIndicatorsData({ baseUrl: INDICATORS_API_BASE_URL });
        programsData = mergeCatalogWithIndicators(programCatalog, indicators);
        state.filteredPrograms = [...programsData];
        indicatorLoadStatus = 'loaded';
    } catch (error) {
        indicatorLoadStatus = 'error';
        indicatorLoadMessage = error.message || 'Verifica que el servidor de indicadores esté disponible.';
    }

    renderAll(false);
}

function onActionClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    const { action, value, id, mode, rector, section, type } = target.dataset;

    if (action === 'select-section') selectSection(section);
    if (action === 'select-rector') selectRector(value);
    if (action === 'toggle-program-rector') toggleProgramRector(value);
    if (action === 'select-general') selectGeneral(value, rector);
    if (action === 'select-program') selectProgram(Number(id));
    if (action === 'toggle-ficha') toggleFicha(id);
    if (action === 'chart-mode') setFichaChartMode(id, mode);
    if (action === 'download-ficha') downloadFicha(id);
    if (action === 'download-history-csv') downloadHistoryCsv(id);
    if (action === 'download-program-package') downloadProgramPackage(type, target);
    if (action === 'toggle-sidebar-rector') toggleSidebarBranch(state.expandedSidebarRectors, value);
    if (action === 'toggle-sidebar-general') toggleSidebarGeneral(target);
    if (action === 'close-sidebar') setSidebarOpen(false);
    if (action === 'toggle-sidebar-compact') toggleSidebarCompact();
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
    window.history[method]({ appRoute: routeSnapshot(state) }, '', window.location.href);
}

function onBrowserHistoryChange(event) {
    const route = event.state?.appRoute || {};

    restoreRoute(state, route);
    revealProgramInSidebar(state, programsData.find(program => program.numero === state.selectedProgramId));

    renderAll(false);
}

function commitNavigation(animate = true) {
    renderAll(animate);
    syncBrowserHistory();
}

function selectSection(section) {
    if (!activateSection(state, section)) return;

    setSidebarOpen(false);
    commitNavigation();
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
    if (!['indicadores', 'reportes'].includes(section)) return;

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

function semColor(status) {
    return {
        green: 'var(--sem-green)',
        yellow: 'var(--sem-yellow)',
        red: 'var(--sem-red)'
    }[status] || 'var(--sem-gray)';
}

function statusLabel(status) {
    return {
        green: 'Cumple',
        yellow: 'Atención',
        red: 'Rezago',
        gray: 'Sin dato'
    }[status] || 'Sin dato';
}

function progressWidth(value) {
    const numericValue = Number.parseFloat(value);

    return Number.isFinite(numericValue)
        ? Math.max(0, Math.min(numericValue, 100))
        : 0;
}

function formatProgress(value) {
    const numericValue = Number.parseFloat(value);

    return Number.isFinite(numericValue) ? `${numericValue.toFixed(1)}%` : '—';
}

function renderMainContent(animate = true) {
    destroyHistoricChart();

    if (state.activeSection === 'programas') {
        renderGeneralDirectory(state.filteredPrograms, animate);
    } else if (state.activeSection === 'indicadores') {
        const program = programsData.find(item => item.numero === state.selectedProgramId);
        if (program) renderIndicadores(program, animate);
        else renderProgramSelection('indicadores', animate);
    } else if (state.activeSection === 'reportes') {
        renderReportes(animate);
    } else {
        renderRectores(state.filteredPrograms, animate);
    }

    if (indicatorLoadStatus !== 'loaded') {
        ui.mainContent.insertAdjacentHTML('afterbegin', renderIndicatorLoadNotice());
    }
}

function renderIndicatorLoadNotice() {
    const failed = indicatorLoadStatus === 'error';
    const title = failed ? 'Indicadores no disponibles' : 'Cargando indicadores';
    const message = failed
        ? indicatorLoadMessage
        : 'La estructura del catálogo ya está disponible mientras se consulta la API.';

    return `
        <div class="data-notice ${failed ? 'is-error' : ''}" role="${failed ? 'alert' : 'status'}">
            <strong>${title}</strong>
            <span>${escapeHtml(message)}</span>
        </div>`;
}

function renderGeneralDirectory(programs, animate = true) {
    const rectorGroups = groupBy(programs, program => program.ejeRector);
    const animationClass = animate ? 'fade-in' : '';

    ui.mainContent.innerHTML = `
        <div class="section-heading ${animationClass}">
            <span class="section-kicker">Programas</span>
            <h2>Explora por Eje General</h2>
        </div>
        <div class="general-directory ${animationClass}">
            ${[...rectorGroups].map(([rector, rectorPrograms], index) => (
        renderRectorProgramGroup(rector, rectorPrograms, index)
    )).join('')}
        </div>`;
}

function renderRectorProgramGroup(rector, rectorPrograms, rectorIndex) {
    const theme = getEjeTheme(rector);
    const generalGroups = [...groupBy(rectorPrograms, program => program.ejeGeneral)];
    const selectedEntry = state.selectedRector === rector
        ? generalGroups.find(([general]) => general === state.selectedGeneral)
        : null;
    const hasExpandedGeneral = Boolean(selectedEntry);

    return `
        <section class="rector-general-group ${hasExpandedGeneral ? 'has-expanded' : ''} ${state.selectedRector === rector ? 'is-target' : ''}"
            data-rector-group="${escapeHtml(rector)}" style="${themeStyle(theme)}" aria-label="${escapeHtml(rector)}">
            <div class="general-card-list">
                ${generalGroups.map(([general, generalPrograms], generalIndex) => (
        renderGeneralCard(rector, general, generalPrograms, rectorIndex, generalIndex)
    )).join('')}
            </div>
            ${selectedEntry
            ? renderInlineProgramPanel(rector, selectedEntry[0], selectedEntry[1], rectorIndex, generalGroups.findIndex(([general]) => general === selectedEntry[0]))
            : ''}
        </section>`;
}

function renderGeneralCard(rector, general, programs, rectorIndex, generalIndex) {
    const theme = getEjeTheme(rector);
    const isExpanded = state.selectedRector === rector && state.selectedGeneral === general;
    const cardId = `general-card-${rectorIndex}-${generalIndex}`;
    const panelId = `general-programs-${rectorIndex}-${generalIndex}`;

    return `
        <button type="button" id="${cardId}" class="card-general card-general-themed ${isExpanded ? 'active' : ''}"
            data-action="select-general" data-value="${escapeHtml(general)}" data-rector="${escapeHtml(rector)}"
            style="${themeStyle(theme)}" aria-expanded="${isExpanded}" ${isExpanded ? `aria-controls="${panelId}"` : ''}>
            <span class="compact-card-top">
                <span class="card-eyebrow">Eje general</span>
                <span class="gen-name">${escapeHtml(general)}</span>
            </span>
            <span class="compact-card-bottom">
                <span class="card-stats">
                    ${renderStat(programs.length, 'Programas')}
                    ${renderStat(indicatorCount(programs), 'Indicadores')}
                </span>
                ${renderCardProgress(programs)}
            </span>
        </button>`;
}

function renderInlineProgramPanel(rector, general, programs, rectorIndex, generalIndex) {
    const theme = getEjeTheme(rector);
    const cardId = `general-card-${rectorIndex}-${generalIndex}`;
    const panelId = `general-programs-${rectorIndex}-${generalIndex}`;

    return `
        <section class="inline-program-panel" id="${panelId}" style="${themeStyle(theme)}" role="region" aria-labelledby="${cardId}">
            <header class="inline-program-heading">
                <div>
                    <span>Programas del Eje General</span>
                    <h4>${escapeHtml(general)}</h4>
                </div>
                <button type="button" class="inline-program-close" data-action="select-general"
                    data-value="${escapeHtml(general)}" data-rector="${escapeHtml(rector)}" aria-label="Cerrar programas de ${escapeHtml(general)}">
                    <span aria-hidden="true">×</span>
                </button>
            </header>
            <div class="inline-program-grid">
                ${programs.map(program => renderProgramCard(program, theme)).join('')}
            </div>
        </section>`;
}

function renderProgramCard(program, theme) {
    return `
        <button type="button" class="card-programa" data-action="select-program" data-id="${escapeHtml(program.numero)}" style="${themeStyle(theme)}">
            <span class="compact-card-top">
                <span class="prog-number">Programa ${escapeHtml(program.numero)}</span>
                <span class="prog-name">${escapeHtml(program.nombre)}</span>
            </span>
            <span class="compact-card-bottom">
                <span class="card-stats card-stats-single">
                    ${renderStat(indicatorCount([program]), 'Indicadores')}
                </span>
                ${renderCardProgress([program])}
            </span>
        </button>`;
}

function renderProgramSelection(section, animate = true) {
    const animationClass = animate ? 'fade-in' : '';
    const isReports = section === 'reportes';

    ui.mainContent.innerHTML = `
        ${renderProgramPicker(section, null, animationClass)}
        <div class="selection-empty ${animationClass}">
            <span class="material-symbols-outlined" aria-hidden="true">${isReports ? 'folder_zip' : 'monitoring'}</span>
            <h3>Selecciona un programa</h3>
            <p>${isReports
            ? 'Elige un programa para preparar sus fichas técnicas y archivos históricos.'
            : 'Elige un programa para consultar su tabla de indicadores.'}</p>
        </div>`;
}

function renderProgramPicker(section, selectedProgramId = null, animationClass = '') {
    const isReports = section === 'reportes';
    const groups = groupBy(programsData, program => `${program.ejeRector}::${program.ejeGeneral}`);
    const options = [...groups.values()].map(groupPrograms => {
        const { ejeGeneral } = groupPrograms[0];
        return `
            <optgroup label="${escapeHtml(ejeGeneral)}">
                ${groupPrograms.map(program => `
                    <option value="${program.numero}" ${program.numero === selectedProgramId ? 'selected' : ''}>
                        ${program.numero}. ${escapeHtml(program.nombre)}
                    </option>`).join('')}
            </optgroup>`;
    }).join('');

    return `
        <section class="program-picker ${animationClass}" aria-labelledby="${section}-heading">
            <div class="program-picker-copy">
                <span class="section-kicker">${isReports ? 'Centro de descargas' : 'Seguimiento por programa'}</span>
                <h2 id="${section}-heading">${isReports ? 'Reportes' : 'Indicadores'}</h2>
                <p>${isReports
            ? 'Selecciona un programa y descarga sus archivos en paquetes organizados.'
            : 'Selecciona un programa para consultar sus indicadores y fichas técnicas.'}</p>
            </div>
            <label class="program-select-label">
                <span>Programa</span>
                <select class="program-select" data-action="select-program-picker" data-section="${section}">
                    <option value="">Selecciona un programa</option>
                    ${options}
                </select>
            </label>
        </section>`;
}

function renderRectores(programs, animate = true) {
    const groups = groupBy(programs, program => program.ejeRector);
    const animationClass = animate ? 'fade-in' : '';

    ui.mainContent.innerHTML = `
        <div class="drill-grid cols-large ${animationClass}">
            ${[...groups].map(([name, groupPrograms], index) => {
        const theme = getEjeTheme(name);
        const ejeLabel = name === 'Ejes Transversales'
            ? 'Eje transversal'
            : `Eje rector ${index + 1}`;

        return `
                    <button type="button" class="card-rector" data-action="select-rector" data-value="${escapeHtml(name)}" style="${themeStyle(theme)}">
                        ${renderRectorIllustration(index)}
                        <span class="rector-top">
                            <span class="rector-eyebrow">${ejeLabel}</span>
                            <span class="rector-name">${escapeHtml(name)}</span>
                        </span>
                        <span class="rector-bottom">
                            <span class="card-stats">
                                ${renderStat(groupPrograms.length, 'Programas')}
                                ${renderStat(indicatorCount(groupPrograms), 'Indicadores')}
                            </span>
                            ${renderCardProgress(groupPrograms)}
                        </span>
                    </button>`;
    }).join('')}
        </div>`;
}

function renderRectorIllustration(index) {
    const filenames = ['eje1.svg', 'eje2.svg', 'eje3.svg', 'eje4.svg', 'ejeTr.svg'];
    const filename = filenames[index];
    if (!filename) return '';

    return `
        <span class="rector-illustration" aria-hidden="true" style="background-color: currentColor; -webkit-mask: url(./assets/svg/${filename}) no-repeat center; mask: url(./assets/svg/${filename}) no-repeat center; -webkit-mask-size: contain; mask-size: contain;">
        </span>`;
}

function renderStat(value, label) {
    return `
        <span class="r-stat">
            <span class="r-stat-val">${value}</span>
            <span class="r-stat-label">${label}</span>
        </span>`;
}

function indicatorCount(programs) {
    if (indicatorLoadStatus === 'loading') return '...';
    if (indicatorLoadStatus === 'error') return 'N/D';
    return getIndicators(programs).length;
}

function renderCardProgress(programs) {
    const average = calculateAverageProgress(programs);
    const label = average === null ? 'N/D' : `${average.toFixed(1)}%`;
    const width = average === null ? 0 : Math.max(0, Math.min(average, 100));

    return `
        <span class="card-performance">
            <span class="card-performance-label">Avance</span>
            <span class="card-performance-value">${label}</span>
            <span class="card-progress" aria-hidden="true">
                <span style="width:${width}%"></span>
            </span>
        </span>`;
}

function renderIndicadores(program, animate = true) {
    const theme = getEjeTheme(state.selectedRector);
    const indicators = program.indicadores || [];
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';

    ui.mainContent.innerHTML = `
        ${renderProgramPicker('indicadores', program.numero, animationClass)}
        <div class="program-title-box ${animationClass}" style="${themeStyle(theme)}">
            <h3 id="program-title-${escapeHtml(program.numero)}">
                <span>${escapeHtml(program.nombre)}</span>
                <span class="program-title-kind"><span aria-hidden="true">|</span> Programa</span>
            </h3>
        </div>
        <section class="program-panel ${animationClass}" style="${themeStyle(theme)}" aria-labelledby="program-title-${escapeHtml(program.numero)}">
            <div class="table-wrap">
                <table class="indicator-table">
                    <caption class="sr-only">Indicadores del programa ${escapeHtml(program.numero)}</caption>
                    <colgroup>
                        <col class="col-indicator">
                        <col class="col-latest">
                        <col class="col-compliance">
                    </colgroup>
                    <thead>
                        <tr>
                            <th scope="col">Indicador</th>
                            <th scope="col">Último avance reportado</th>
                            <th scope="col">Meta 2027</th>
                        </tr>
                    </thead>
                    <tbody>${renderIndicatorRows(indicators)}</tbody>
                </table>
            </div>
        </section>`;

    const historicIndicator = indicators.find(indicator => (
        indicator.id === state.expandedIndicatorId
        && (state.fichaChartModes[indicator.id] || 'historic') === 'historic'
    ));
    if (historicIndicator) mountHistoricChart(historicIndicator);
}

function renderReportes(animate = true) {
    const program = programsData.find(item => item.numero === state.selectedProgramId);
    if (!program) {
        renderProgramSelection('reportes', animate);
        return;
    }

    const theme = getEjeTheme(program.ejeRector);
    const indicators = program.indicadores || [];
    const csvIndicators = indicatorsWithHistory(indicators);
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';
    const downloadsDisabled = indicatorLoadStatus !== 'loaded' || reportDownloadActive;

    ui.mainContent.innerHTML = `
        ${renderProgramPicker('reportes', program.numero, animationClass)}
        <section class="report-panel ${animationClass}" style="${themeStyle(theme)}" aria-labelledby="report-program-title">
            <div class="report-program-header">
                <div>
                    <span>Programa ${escapeHtml(program.numero)}</span>
                    <h3 id="report-program-title">${escapeHtml(program.nombre)}</h3>
                    <p>${escapeHtml(program.ejeGeneral)}</p>
                </div>
                <span class="report-program-count">${indicators.length} ${indicators.length === 1 ? 'indicador' : 'indicadores'}</span>
            </div>
            <div class="report-package-grid">
                <article class="report-package-card">
                    <span class="report-package-icon material-symbols-outlined" aria-hidden="true">description</span>
                    <div>
                        <h4>Fichas técnicas</h4>
                        <p>Un archivo por indicador, conservando el XLSX oficial cuando esté disponible.</p>
                    </div>
                    <span class="report-package-meta">${indicators.length} archivos disponibles</span>
                    <button type="button" class="btn-report-download" data-action="download-program-package" data-type="fichas"
                        ${downloadsDisabled || !indicators.length ? 'disabled' : ''}>
                        <span class="material-symbols-outlined" aria-hidden="true">folder_zip</span>
                        <span class="report-download-label">Descargar paquete de fichas</span>
                    </button>
                </article>
                <article class="report-package-card">
                    <span class="report-package-icon material-symbols-outlined" aria-hidden="true">csv</span>
                    <div>
                        <h4>Históricos CSV</h4>
                        <p>Un CSV por indicador con año, meta programada y resultado reportado.</p>
                    </div>
                    <span class="report-package-meta">${csvIndicators.length} archivos disponibles</span>
                    <button type="button" class="btn-report-download" data-action="download-program-package" data-type="csv"
                        ${downloadsDisabled || !csvIndicators.length ? 'disabled' : ''}>
                        <span class="material-symbols-outlined" aria-hidden="true">folder_zip</span>
                        <span class="report-download-label">Descargar paquete CSV</span>
                    </button>
                </article>
            </div>
            <p class="report-status" id="report-status" aria-live="polite"></p>
        </section>`;
}

function renderIndicatorRows(indicators) {
    if (indicatorLoadStatus === 'loaded' && indicators.length) {
        return indicators.map(indicatorRow).join('');
    }

    const message = {
        loading: 'Consultando los indicadores de este programa...',
        error: 'No fue posible consultar los indicadores de este programa.',
        loaded: 'Este programa no tiene indicadores registrados.'
    }[indicatorLoadStatus];

    return `<tr><td class="indicator-table-empty" colspan="3">${message}</td></tr>`;
}

function indicatorRow(indicator) {
    const isOpen = state.expandedIndicatorId === indicator.id;
    const annualProgress = indicator.avanceProgramado;
    const status = indicator.semaforo || statusFromProgress(Number.parseFloat(annualProgress));
    const color = semColor(status);
    const latestYear = latestReportedPoint(indicator.historico)?.anio || 'Actual';
    const metaProgress = indicator.avanceMeta;

    return `
        <tr class="ind-row ${isOpen ? 'active' : ''}" id="row-${escapeHtml(indicator.id)}" role="button" tabindex="0"
            data-action="toggle-ficha" data-id="${escapeHtml(indicator.id)}" aria-expanded="${isOpen}" aria-controls="ficha-${escapeHtml(indicator.id)}">
            <td class="ind-name"><span class="indicator-title">${escapeHtml(indicator.nombre)}</span></td>
            <td>
                <div class="latest-report-cell">
                    <span class="period-chip">${escapeHtml(latestYear)}</span>
                    <strong style="color:${indicator.resultadoAnual != null ? color : 'inherit'}">${escapeHtml(formatValue(indicator.resultadoAnual))}${indicator.siglas ? `<span class="ind-sigla" style="color:${indicator.resultadoAnual != null ? color : 'inherit'}">${escapeHtml(String(indicator.siglas).trim())}</span>` : ''}</strong>
                </div>
            </td>
            <td>
                <div class="progress-cell target-progress" style="--status-color:var(--theme-color)">
                    <strong>${formatProgress(metaProgress)}</strong>
                    <span class="inline-progress" aria-hidden="true"><span style="width:${progressWidth(metaProgress)}%"></span></span>
                </div>
            </td>
        </tr>
        ${isOpen ? buildFicha(indicator) : ''}`;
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

function buildFicha(indicator) {
    const mode = state.fichaChartModes[indicator.id] || 'historic';
    const chart = mode === 'annual'
        ? renderAnnualChart(indicator)
        : renderHistoricChart(indicator);

    return `
        <tr class="ficha-row ficha-outer open" id="ficha-${escapeHtml(indicator.id)}">
            <td colspan="3" class="ficha-cell">
                <div class="ficha-content">
                    <div class="ficha-top-bar">
                        <h4>${escapeHtml(indicator.nombre)}</h4>
                        <button type="button" class="btn-close-ficha" data-action="toggle-ficha" data-id="${escapeHtml(indicator.id)}" aria-label="Cerrar ficha" title="Cerrar ficha"><span aria-hidden="true">×</span></button>
                    </div>
                    <div class="ficha-kpis" aria-label="Resumen técnico del indicador">
                        ${renderAnnualKpis(indicator)}
                    </div>
                    <div class="ficha-body">
                        <div class="ficha-fields">
                            ${renderField('Descripción', indicator.descripcion, true)}
                            ${renderField('Sentido', indicator.sentido)}
                            ${renderField('Unidad', indicator.unidad ?? 'Valor')}
                            ${renderField('Línea base', formatIndicatorValue(indicator.lineaBase, indicator))}
                            ${renderField('Meta 2027', formatIndicatorValue(indicator.meta2027, indicator))}
                            ${renderField('Fórmula', indicator.formula, false, 'mono')}
                            <div class="ficha-download-field">
                                <button type="button" class="btn-download-ficha" data-action="download-ficha" data-id="${escapeHtml(indicator.id)}">
                                    <span class="material-symbols-outlined" aria-hidden="true">download</span>
                                    <span class="btn-download-label">Descargar ficha técnica</span>
                                </button>
                            </div>
                        </div>
                        <div class="ficha-chart-box">
                            <div class="chart-toolbar" aria-label="Tipo de gráfica">
                                <button type="button" class="${mode === 'historic' ? 'active' : ''}" data-action="chart-mode" data-id="${escapeHtml(indicator.id)}" data-mode="historic" aria-pressed="${mode === 'historic'}">Histórico</button>
                                <button type="button" class="${mode === 'annual' ? 'active' : ''}" data-action="chart-mode" data-id="${escapeHtml(indicator.id)}" data-mode="annual" aria-pressed="${mode === 'annual'}">Anual</button>
                            </div>
                            <div class="chart-body">${chart}</div>
                        </div>
                    </div>
                </div>
            </td>
        </tr>`;
}

function renderAnnualKpis(indicator) {
    const { point, progress, status } = annualSelection(indicator);
    const statusColor = semColor(status);

    return `
        ${renderKpi('Periodo', formatValue(point?.anio))}
        ${renderKpi('Meta programada', formatIndicatorValue(point?.programado, indicator))}
        ${renderKpi('Resultado observado', formatIndicatorValue(point?.resultado, indicator), statusColor)}
        ${renderKpi('Cumplimiento anual', formatProgress(progress), statusColor)}
        ${renderKpi('Estado', statusLabel(status), statusColor, `status status-${status}`)}`;
}

function formatIndicatorValue(value, indicator) {
    const formattedValue = formatValue(value);
    const acronym = typeof indicator?.siglas === 'string' ? indicator.siglas.trim() : '';

    return formattedValue === '—' || !acronym
        ? formattedValue
        : `${formattedValue} ${acronym}`;
}

function renderKpi(label, value, color = '', extraClass = '') {
    const style = color ? ` style="color:${color}"` : '';
    const containerStyle = color && extraClass ? ` style="color:${color}"` : '';

    return `
        <div class="ficha-kpi ${extraClass}"${containerStyle}>
            <span>${label}</span>
            <strong${style}>${escapeHtml(value)}</strong>
        </div>`;
}

function renderField(label, value, full = false, extraClass = '') {
    return `
        <div class="f-field ${full ? 'full' : ''}">
            <span class="f-label">${label}</span>
            <span class="f-value ${extraClass}">${escapeHtml(value)}</span>
        </div>`;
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
    destroyHistoricChart();
    chartBody.innerHTML = mode === 'historic'
        ? renderHistoricChart(indicator)
        : renderAnnualChart(indicator);
    kpis.innerHTML = renderAnnualKpis(indicator);

    ficha.querySelectorAll('[data-action="chart-mode"]').forEach(button => {
        const isActive = button.dataset.mode === mode;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
    });

    if (mode === 'historic') mountHistoricChart(indicator);

    return true;
}

async function downloadFicha(id) {
    const program = programsData.find(item => item.numero === state.selectedProgramId);
    const indicator = program?.indicadores?.find(item => item.id === id);
    if (!program || !indicator) return;

    const button = document.getElementById(`ficha-${id}`)?.querySelector('[data-action="download-ficha"]');
    const label = button?.querySelector('.btn-download-label');
    if (button?.disabled) return;

    if (button) {
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
    }
    if (label) label.textContent = 'Descargando...';

    try {
        if (indicator.fichaTecnica && indicator.fichaUrl) {
            const blob = await fetchOfficialFicha(indicator);
            downloadBlob(blob, fichaFileName(indicator.nombre, 'xlsx'));
        } else {
            downloadGeneratedFicha(program, indicator);
        }
    } catch (error) {
        console.error('No se pudo descargar la ficha oficial; se generará la ficha local.', error);
        downloadGeneratedFicha(program, indicator);
    } finally {
        if (button) {
            button.disabled = false;
            button.removeAttribute('aria-busy');
        }
        if (label) label.textContent = 'Descargar ficha técnica';
    }
}

async function fetchOfficialFicha(indicator) {
    const apiBaseUrl = `${INDICATORS_API_BASE_URL.replace(/\/+$/, '')}/`;
    const fileUrl = new URL(indicator.fichaUrl, apiBaseUrl);
    if (!['http:', 'https:'].includes(fileUrl.protocol)) {
        throw new TypeError('La URL de la ficha técnica no es válida');
    }

    const response = await fetch(fileUrl, {
        headers: {
            Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }
    });
    if (!response.ok) {
        throw new Error(`No se pudo descargar la ficha técnica (${response.status})`);
    }

    const contentType = response.headers.get('content-type')?.toLowerCase() || '';
    if (
        !contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        && !contentType.includes('application/octet-stream')
    ) {
        throw new TypeError('La API no devolvió un archivo Excel válido');
    }

    const blob = await response.blob();
    if (!blob.size) throw new Error('La ficha técnica está vacía');

    return blob;
}

function downloadGeneratedFicha(program, indicator) {
    downloadBlob(generatedFichaBlob(program, indicator), fichaFileName(indicator.nombre, 'html'));
}

function generatedFichaBlob(program, indicator) {
    const fields = [
        ['Programa', `${program.numero}. ${program.nombre}`],
        ['Eje rector', program.ejeRector],
        ['Eje general', program.ejeGeneral],
        ['Indicador', indicator.nombre],
        ['Descripción', indicator.descripcion],
        ['Sentido', indicator.sentido],
        ['Unidad', indicator.unidad ?? 'Valor'],
        ['Línea base', formatValue(indicator.lineaBase)],
        ['Resultado reportado', formatValue(indicator.resultadoAnual)],
        ['Meta programada', formatValue(indicator.metaAnual ?? indicator.meta2027)],
        ['Meta 2027', formatValue(indicator.meta2027)],
        ['Avance del ejercicio', formatPercent(indicator.avanceProgramado)],
        ['Avance hacia Meta 2027', formatPercent(indicator.avanceMeta)],
        ['Fórmula', indicator.formula],
        ['Tipo de cálculo', indicator.tipoCalculo]
    ];
    const rows = fields.map(([label, value]) => `
        <tr>
            <th>${escapeHtml(label)}</th>
            <td>${escapeHtml(value)}</td>
        </tr>`).join('');
    const documentContent = `<!doctype html>
        <html lang="es">
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <title>Ficha técnica · ${escapeHtml(indicator.nombre)}</title>
            <style>
                *{box-sizing:border-box}body{margin:0;padding:40px;font-family:Arial,sans-serif;color:#0f172a;background:#fff}
                main{max-width:900px;margin:0 auto}h1{margin:0 0 8px;font-size:26px;color:#0e2a3f}p{margin:0 0 28px;color:#475569}
                table{width:100%;border-collapse:collapse}th,td{padding:12px 14px;border:1px solid #dbe3ec;text-align:left;vertical-align:top;line-height:1.5}
                th{width:220px;background:#f4f7fa;color:#17405e;font-size:13px;text-transform:uppercase;letter-spacing:.04em}td{font-size:15px}
                @media print{body{padding:0}main{max-width:none}}
            </style>
        </head>
        <body>
            <main>
                <h1>Ficha técnica del indicador</h1>
                <p>Seguimiento de Indicadores Sectoriales · Estado de Nayarit</p>
                <table><tbody>${rows}</tbody></table>
            </main>
        </body>
        </html>`;
    return new Blob([documentContent], { type: 'text/html;charset=utf-8' });
}

function fichaFileName(indicatorName, extension) {
    const fileName = normalizeSearch(indicatorName)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 70) || 'indicador';

    return `ficha-tecnica-${fileName}.${extension}`;
}

function downloadBlob(blob, fileName) {
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = objectUrl;
    link.download = fileName;
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 0);
}

async function downloadProgramPackage(type, button) {
    const program = programsData.find(item => item.numero === state.selectedProgramId);
    const indicators = program?.indicadores || [];
    const csvIndicators = indicatorsWithHistory(indicators);
    const status = document.getElementById('report-status');
    const label = button.querySelector('.report-download-label');
    const packageIndicators = type === 'fichas' ? indicators : csvIndicators;

    if (!program || !['fichas', 'csv'].includes(type) || !packageIndicators.length || reportDownloadActive) return;

    if (typeof window.JSZip !== 'function') {
        if (status) status.textContent = 'No fue posible iniciar el generador de paquetes ZIP.';
        return;
    }

    reportDownloadActive = true;
    document.querySelectorAll('[data-action="download-program-package"]').forEach(item => {
        if (item === button) {
            item.disabled = true;
            return;
        }

        item.setAttribute('aria-disabled', 'true');
        item.classList.add('is-download-locked');
    });
    const programPicker = document.querySelector('.program-select[data-section="reportes"]');
    if (programPicker) programPicker.disabled = true;
    button.setAttribute('aria-busy', 'true');
    if (label) label.textContent = 'Preparando archivos...';

    try {
        const zip = new window.JSZip();
        let fileCount = 0;

        if (type === 'csv') {
            fileCount = addHistoryCsvFiles(zip, indicators);
            if (status) status.textContent = `Preparando ${fileCount} archivos CSV...`;
        } else {
            for (let index = 0; index < indicators.length; index += 1) {
                const indicator = indicators[index];
                let blob;
                let extension = 'html';

                if (status) status.textContent = `Preparando ficha ${index + 1} de ${indicators.length}...`;

                if (indicator.fichaTecnica && indicator.fichaUrl) {
                    try {
                        blob = await fetchOfficialFicha(indicator);
                        extension = 'xlsx';
                    } catch (error) {
                        console.error('No se pudo agregar la ficha oficial; se usará la ficha local.', error);
                    }
                }

                blob ||= generatedFichaBlob(program, indicator);
                zip.file(
                    numberedFileName(index, fichaFileName(indicator.nombre, extension)),
                    blob
                );
                fileCount += 1;
            }
        }

        const archive = await zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: { level: 6 }
        }, metadata => {
            if (status) status.textContent = `Comprimiendo archivos... ${Math.round(metadata.percent)}%`;
        });

        downloadBlob(archive, reportPackageFileName(program.numero, type));
        if (status) status.textContent = `Paquete listo: ${fileCount} ${fileCount === 1 ? 'archivo' : 'archivos'}.`;
    } catch (error) {
        console.error('No se pudo generar el paquete del programa.', error);
        if (status) status.textContent = 'No fue posible generar el paquete. Intenta nuevamente.';
    } finally {
        reportDownloadActive = false;
        button.removeAttribute('aria-busy');
        if (label) label.textContent = type === 'fichas' ? 'Descargar paquete de fichas' : 'Descargar paquete CSV';
        document.querySelectorAll('[data-action="download-program-package"]').forEach(item => {
            const hasFiles = item.dataset.type === 'fichas' ? indicators.length > 0 : csvIndicators.length > 0;
            item.removeAttribute('aria-disabled');
            item.classList.remove('is-download-locked');
            item.disabled = !hasFiles;
        });
        if (programPicker) programPicker.disabled = false;
    }
}

function downloadHistoryCsv(id) {
    const program = programsData.find(item => item.numero === state.selectedProgramId);
    const indicator = program?.indicadores?.find(item => item.id === id);
    if (!indicator?.historico?.length) return;

    const blob = new Blob([buildHistoryCsv(indicator.historico)], { type: 'text/csv;charset=utf-16le' });
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = objectUrl;
    link.download = historyCsvFileName(indicator.nombre);
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 0);
}

function previousResult(indicator, year) {
    const history = indicator.historico || [];
    const index = history.findIndex(point => point.anio === year);
    return index <= 0
        ? indicator.lineaBase
        : (history[index - 1].resultado ?? indicator.lineaBase);
}

function annualGap(indicator, point) {
    if (!Number.isFinite(point.resultado) || !Number.isFinite(point.programado)) {
        return { className: 'neutral', label: 'Sin dato' };
    }

    const difference = point.resultado - point.programado;
    if (difference === 0) return { className: 'neutral', label: 'En meta' };

    const absoluteDifference = Math.abs(difference).toFixed(1);
    if (indicator.sentido === 'Constante') {
        return { className: 'bad', label: `${absoluteDifference} pts de desviación` };
    }
    if (indicator.sentido === 'Descendente') {
        return difference < 0
            ? { className: 'good', label: `${absoluteDifference} pts debajo` }
            : { className: 'bad', label: `${absoluteDifference} pts arriba` };
    }

    return difference > 0
        ? { className: 'good', label: `${absoluteDifference} pts arriba` }
        : { className: 'bad', label: `${absoluteDifference} pts debajo` };
}

function valuePosition(value, min, max) {
    if (!Number.isFinite(value)) return 0;
    return max === min ? 50 : Math.max(0, Math.min((value - min) / (max - min) * 100, 100));
}

function favorableValueLabel(sense) {
    if (sense === 'Descendente') return 'Un valor menor es favorable';
    if (sense === 'Constante') return 'Mantener el valor es favorable';
    return 'Un valor mayor es favorable';
}

function annualSelection(indicator) {
    const rows = (indicator.historico || [])
        .filter(point => (
            point.tipo !== 'base'
            && point.programado !== undefined
            && Number.isFinite(point.resultado)
        ));
    const latestReported = latestReportedPoint(rows);
    const selectedYear = state.fichaAnnualYears[indicator.id] ?? latestReported?.anio ?? rows.at(-1)?.anio;
    const fallbackPoint = indicator.metaAnual !== null || indicator.resultadoAnual !== null
        ? { anio: 'Actual', programado: indicator.metaAnual, resultado: indicator.resultadoAnual }
        : null;
    const point = rows.find(row => row.anio === selectedYear) || latestReported || rows.at(-1) || fallbackPoint;
    const progress = point
        ? calculateExerciseProgress(indicator.sentido, point.programado, point.resultado)
        : null;
    const normalizedProgress = progress === null ? null : Math.max(0, Math.min(progress, 150));
    const status = rows.length ? statusFromProgress(normalizedProgress) : indicator.semaforo;

    return { rows, point, progress: normalizedProgress, status };
}

function renderAnnualChart(indicator) {
    if (!indicator.historico?.length) {
        return '<div class="chart-heading">Sin histórico disponible</div>';
    }

    const { rows, point, progress, status } = annualSelection(indicator);

    if (!point) return '<div class="chart-heading">Sin comparación anual disponible</div>';

    const previous = previousResult(indicator, point.anio);
    const scoreColor = semColor(status);
    const gap = annualGap(indicator, point);
    const values = [previous, point.programado, point.resultado].filter(Number.isFinite);
    if (!values.length) return '<div class="chart-heading">Sin comparación anual disponible</div>';

    const min = Math.min(...values);
    const max = Math.max(...values);
    const padding = Math.max((max - min) * 0.18, 0.5);
    const scaleMin = Math.max(0, min - padding);
    const scaleMax = max + padding;
    const previousPosition = valuePosition(previous, scaleMin, scaleMax);
    const programmedPosition = valuePosition(point.programado, scaleMin, scaleMax);
    const resultPosition = valuePosition(point.resultado, scaleMin, scaleMax);
    const gapLeft = Math.min(programmedPosition, resultPosition);
    const gapWidth = Math.abs(programmedPosition - resultPosition);

    return `
        <div class="chart-head-row">
            <div class="chart-heading">Comparación anual</div>
            <label class="year-select">
                <span>Año</span>
                <select data-action="annual-year" data-id="${escapeHtml(indicator.id)}">
                    ${rows.map(row => `<option value="${escapeHtml(row.anio)}" ${row.anio === point.anio ? 'selected' : ''}>${escapeHtml(row.anio)}</option>`).join('')}
                </select>
            </label>
        </div>
        <div class="annual-chart">
            <div class="year-card">
                <div class="annual-metrics">
                    <div><span>Resultado anterior</span><strong style="color:var(--sem-gray)">${escapeHtml(formatValue(previous))}</strong></div>
                    <div><span>Meta programada</span><strong style="color:var(--sem-yellow)">${escapeHtml(formatValue(point.programado))}</strong></div>
                    <div><span>Resultado</span><strong style="color:${scoreColor}">${escapeHtml(formatValue(point.resultado))}</strong></div>
                </div>
                <div class="target-rail">
                    <div class="gap-band ${gap.className}" style="left:${gapLeft}%;width:${gapWidth}%" title="${escapeHtml(gap.label)}"></div>
                    <span class="baseline-marker" style="left:${previousPosition}%"><i></i><em>Anterior</em></span>
                    <span class="programmed-marker" style="left:${programmedPosition}%"><i></i><em>Meta programada</em></span>
                    <span class="result-marker" style="left:${resultPosition}%;background:${scoreColor}"><i>Resultado</i></span>
                </div>
                <div class="scale-row">
                    <span>${scaleMin.toFixed(1)}</span>
                    <span>${favorableValueLabel(indicator.sentido)}</span>
                    <span>${scaleMax.toFixed(1)}</span>
                </div>
            </div>
        </div>`;
}

function renderHistoricChart(indicator) {
    if (!historicChartRows(indicator).length) {
        return '<div class="chart-heading">Sin histórico disponible</div>';
    }

    const accessibleLabel = `Evolución histórica de ${indicator.nombre}: metas programadas y resultados registrados`;

    return `
        <div class="chart-head-row">
            <div class="chart-heading">Evolución histórica</div>
            <button type="button" class="btn-download-csv" data-action="download-history-csv" data-id="${escapeHtml(indicator.id)}" aria-label="Descargar datos históricos en CSV" title="Descargar datos históricos en CSV">
                <span class="material-symbols-outlined" aria-hidden="true">download</span>
            </button>
        </div>
        <div class="history-chart">
            <div class="history-chart-canvas">
                <canvas data-history-chart="${escapeHtml(indicator.id)}" role="img" aria-label="${escapeHtml(accessibleLabel)}">
                    ${escapeHtml(accessibleLabel)}. Los datos también están disponibles para descarga en CSV.
                </canvas>
            </div>
        </div>`;
}

function historicChartRows(indicator) {
    return (indicator.historico || [])
        .filter(point => Number.isFinite(Number(point.anio)))
        .map(point => ({
            year: Number(point.anio),
            programmed: Number.isFinite(point.programado) ? point.programado : null,
            result: Number.isFinite(point.resultado) ? point.resultado : null,
            isBaseline: point.tipo === 'base'
        }))
        .filter(point => point.programmed !== null || point.result !== null)
        .sort((a, b) => a.year - b.year);
}

function destroyHistoricChart() {
    if (historicChart) {
        historicChart.destroy();
        historicChart = null;
    }
}

function mountHistoricChart(indicator) {
    const ficha = document.getElementById(`ficha-${indicator.id}`);
    const canvas = ficha?.querySelector('canvas[data-history-chart]');
    if (!canvas) return;

    if (typeof window.Chart !== 'function') {
        canvas.parentElement.innerHTML = '<div class="chart-heading">No fue posible cargar la gráfica histórica.</div>';
        return;
    }

    destroyHistoricChart();

    const rows = historicChartRows(indicator);
    const styles = window.getComputedStyle(canvas);
    const cssColor = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
    const themeColor = cssColor('--theme-color', '#1A87BA');
    const textColor = cssColor('--text-secondary', '#425464');
    const gridColor = cssColor('--border-light', '#F1F5F9');
    const borderColor = cssColor('--border', '#E2E8F0');
    const targetColor = cssColor('--chart-target', '#E66023');
    const targetSoftColor = cssColor('--chart-target-soft', '#F2A17A');
    const gray = cssColor('--sem-gray', '#94A3B8');
    const numberFormatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });
    const axisUnit = typeof indicator.unidad === 'string' ? indicator.unidad.trim() : '';
    const tooltipUnit = typeof indicator.siglas === 'string' && indicator.siglas.trim()
        ? indicator.siglas.trim()
        : axisUnit;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    historicChart = new window.Chart(canvas, {
        type: 'bar',
        data: {
            labels: rows.map(point => point.year),
            datasets: [
                {
                    type: 'bar',
                    label: 'Metas programadas',
                    data: rows.map(point => point.programmed),
                    backgroundColor: targetSoftColor,
                    borderColor: targetColor,
                    borderWidth: 2,
                    borderRadius: 5,
                    maxBarThickness: 38,
                    categoryPercentage: 0.72,
                    barPercentage: 0.82,
                    order: 2
                },
                {
                    type: 'line',
                    label: 'Resultados registrados',
                    data: rows.map(point => point.result),
                    borderColor: themeColor,
                    backgroundColor: themeColor,
                    pointBackgroundColor: rows.map(point => point.isBaseline ? gray : themeColor),
                    pointBorderColor: '#FFFFFF',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    borderWidth: 3,
                    tension: 0.22,
                    spanGaps: false,
                    fill: false,
                    order: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: reducedMotion ? false : { duration: 450 },
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: {
                    position: 'bottom',
                    align: 'start',
                    labels: {
                        color: textColor,
                        usePointStyle: true,
                        padding: 18,
                        font: { family: 'Montserrat', size: 11, weight: '700' }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: context => {
                            const value = numberFormatter.format(context.parsed.y);
                            return `${context.dataset.label}: ${value}${tooltipUnit ? ` ${tooltipUnit}` : ''}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { color: borderColor },
                    ticks: {
                        color: textColor,
                        maxRotation: 0,
                        font: { family: 'Montserrat', size: 11, weight: '700' }
                    }
                },
                y: {
                    beginAtZero: false,
                    grace: '12%',
                    grid: { color: gridColor },
                    border: { display: false },
                    title: {
                        display: Boolean(axisUnit),
                        text: axisUnit,
                        color: textColor,
                        font: { family: 'Montserrat', size: 11, weight: '700' }
                    },
                    ticks: {
                        color: textColor,
                        callback: value => numberFormatter.format(value),
                        font: { family: 'Montserrat', size: 10, weight: '600' }
                    }
                }
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', init);
