import { calculateAverageProgress, getIndicators, groupBy } from '../utils/collections.js';
import { escapeHtml } from '../utils/format.js';
import { getEjeTheme, themeStyle } from '../utils/theme.js';

function renderStat(value, label) {
    const loading = value === null;
    const zeroClass = label === 'Indicadores' && value === 0 ? ' is-zero' : '';
    const loadingClass = loading ? ' is-loading' : '';
    const loadingAttribute = loading ? ' aria-busy="true"' : '';

    return `
        <span class="r-stat${zeroClass}${loadingClass}"${loadingAttribute}>
            <span class="r-stat-val">${loading ? '' : value}</span>
            <span class="r-stat-label">${label}</span>
        </span>`;
}

function indicatorCount(programs, loadStatus) {
    if (loadStatus === 'loading') return null;
    if (loadStatus === 'error') return 'N/D';
    if (programs.some(program => program.indicatorLoadError)) return 'N/D';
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

function renderProgramCard(program, theme, loadStatus, selectedProgramId) {
    const isSelected = program.numero === selectedProgramId;

    return `
        <button type="button" class="card-programa ${isSelected ? 'is-selected' : ''}" data-action="select-program"
            data-id="${escapeHtml(program.numero)}" style="${themeStyle(theme)}" ${isSelected ? 'aria-current="true"' : ''}>
            <span class="compact-card-top">
                <span class="prog-number">Programa ${escapeHtml(program.numero)}</span>
                <span class="prog-name">${escapeHtml(program.nombre)}</span>
            </span>
            <span class="compact-card-bottom">
                <span class="card-stats card-stats-single">
                    ${renderStat(indicatorCount([program], loadStatus), 'Indicadores')}
                </span>
                ${renderCardProgress([program])}
            </span>
        </button>`;
}

function renderInlineProgramPanel({
    rector,
    general,
    programs,
    rectorIndex,
    generalIndex,
    theme,
    loadStatus,
    selectedProgramId
}) {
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
                ${programs.map(program => renderProgramCard(program, theme, loadStatus, selectedProgramId)).join('')}
            </div>
        </section>`;
}

function renderGeneralCard({
    rector,
    general,
    programs,
    rectorIndex,
    generalIndex,
    theme,
    state,
    loadStatus
}) {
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
                    ${renderStat(indicatorCount(programs, loadStatus), 'Indicadores')}
                </span>
            </span>
        </button>`;
}

function renderRectorProgramGroup({
    rector,
    rectorPrograms,
    rectorIndex,
    themeByRector,
    state,
    loadStatus
}) {
    const theme = getEjeTheme(themeByRector, rector);
    const generalGroups = [...groupBy(rectorPrograms, program => program.ejeGeneral)];
    const selectedEntry = state.selectedRector === rector
        ? generalGroups.find(([general]) => general === state.selectedGeneral)
        : null;

    return `
        <section class="rector-general-group ${selectedEntry ? 'has-expanded' : ''} ${state.selectedRector === rector ? 'is-target' : ''}"
            data-rector-group="${escapeHtml(rector)}" style="${themeStyle(theme)}" aria-label="${escapeHtml(rector)}">
            <div class="general-card-list">
                ${generalGroups.map(([general, generalPrograms], generalIndex) => renderGeneralCard({
                    rector,
                    general,
                    programs: generalPrograms,
                    rectorIndex,
                    generalIndex,
                    theme,
                    state,
                    loadStatus
                })).join('')}
            </div>
            ${selectedEntry
            ? renderInlineProgramPanel({
                rector,
                general: selectedEntry[0],
                programs: selectedEntry[1],
                rectorIndex,
                generalIndex: generalGroups.findIndex(([general]) => general === selectedEntry[0]),
                theme,
                loadStatus,
                selectedProgramId: state.selectedProgramId
            })
            : ''}
        </section>`;
}

export function renderProgramsDirectory({
    programs,
    themeByRector,
    state,
    loadStatus,
    animate = true
}) {
    const rectorGroups = groupBy(programs, program => program.ejeRector);
    const animationClass = animate ? 'fade-in' : '';
    const directoryHeading = state.selectedRector || 'Explora por Eje General';

    return `
        <div class="section-heading section-heading-with-action ${animationClass}">
            <div class="section-heading-copy">
                <span class="section-kicker">Programas</span>
                <h2 id="programs-directory-heading" tabindex="-1">${escapeHtml(directoryHeading)}</h2>
            </div>
            ${state.selectedRector ? `
                <button type="button" class="action-button action-button--secondary action-button--block-mobile directory-reset-button" data-action="show-all-generals">
                    Mostrar todos los Ejes Generales
                </button>` : ''}
        </div>
        <div class="general-directory ${animationClass}">
            ${[...rectorGroups].map(([rector, rectorPrograms], index) => (
        renderRectorProgramGroup({
            rector,
            rectorPrograms,
            rectorIndex: index,
            themeByRector,
            state,
            loadStatus
        })
    )).join('')}
        </div>`;
}

export function renderProgramPicker(
    programs,
    section,
    selectedProgramId = null,
    animationClass = '',
    selectedProgram = null
) {
    const isReports = section === 'reportes';
    const selectedProgramIsAvailable = programs.some(program => program.numero === selectedProgramId);
    const unavailableSelection = selectedProgramId !== null
        && selectedProgram
        && !selectedProgramIsAvailable;
    const groups = groupBy(programs, program => `${program.ejeRector}::${program.ejeGeneral}`);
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
                <h2 id="${section}-heading" tabindex="-1">${isReports ? 'Reportes' : 'Indicadores'}</h2>
                <p>${isReports
            ? 'Selecciona un programa y descarga sus archivos en paquetes organizados.'
            : 'Selecciona un programa para consultar sus indicadores y fichas técnicas.'}</p>
            </div>
            <label class="program-select-label">
                <span>Programa</span>
                <select class="program-select" data-action="select-program-picker" data-section="${section}">
                    <option value="" ${unavailableSelection ? 'selected disabled' : ''}>
                        ${unavailableSelection
        ? `${escapeHtml(selectedProgram.numero)}. ${escapeHtml(selectedProgram.nombre)} (sin indicadores)`
        : 'Selecciona un programa'}
                    </option>
                    ${options}
                </select>
            </label>
        </section>`;
}

export function renderProgramSelection(programs, section, animate = true) {
    const animationClass = animate ? 'fade-in' : '';
    const isReports = section === 'reportes';

    return `
        ${renderProgramPicker(programs, section, null, animationClass)}
        <div class="selection-empty ${animationClass}">
            <span class="material-symbols-outlined" aria-hidden="true">${isReports ? 'folder_zip' : 'monitoring'}</span>
            <h3>Selecciona un programa</h3>
            <p>${isReports
            ? 'Elige un programa para preparar sus fichas técnicas y archivos históricos.'
            : 'Elige un programa para consultar su tabla de indicadores.'}</p>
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

export function renderHomeView({
    programs,
    themeByRector,
    loadStatus,
    animate = true
}) {
    const groups = groupBy(programs, program => program.ejeRector);
    const animationClass = animate ? 'fade-in' : '';

    return `
        <div class="drill-grid cols-large ${animationClass}">
            ${[...groups].map(([name, groupPrograms], index) => {
        const theme = getEjeTheme(themeByRector, name);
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
                                ${renderStat(indicatorCount(groupPrograms, loadStatus), 'Indicadores')}
                            </span>
                        </span>
                    </button>`;
    }).join('')}
        </div>`;
}
