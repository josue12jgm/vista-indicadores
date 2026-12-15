import { groupBy } from '../utils/collections.js';
import { escapeHtml } from '../utils/format.js';
import { getEjeTheme, getShortRectorLabel, themeStyle } from '../utils/theme.js';

const programId = program => program.id ?? program.numero;
const programType = program => program.tipo || 'sectoriales';
const programKey = program => program.key || `${programType(program)}:${programId(program)}`;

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
    return programs.reduce((total, program) => {
        if (program.indicatorsLoaded === false && Number.isInteger(program.numeroIndicadores)) {
            return total + program.numeroIndicadores;
        }
        return total + (program.indicadores?.length || 0);
    }, 0);
}

function isProgramUnavailable(program, loadStatus) {
    if (loadStatus !== 'loaded') return false;
    if (program.indicatorLoadError) return false;
    if (program.indicatorsLoaded === false && Number.isInteger(program.numeroIndicadores)) {
        return program.numeroIndicadores === 0;
    }
    return !program.indicadores?.length;
}

function renderProgramListItem(program, loadStatus, selectedProgramId) {
    const isSelected = String(programId(program)) === String(selectedProgramId);

    return `
        <li>
            <button type="button" class="card-programa ${isSelected ? 'is-selected' : ''} program-list-item" data-action="select-program"
                data-id="${escapeHtml(programId(program))}" ${isSelected ? 'aria-current="true"' : ''}>
                <span class="prog-name">${escapeHtml(program.nombre)}</span>
                ${renderStat(indicatorCount([program], loadStatus), 'Indicadores')}
                <svg class="program-list-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false">
                    <path d="m9 6 6 6-6 6" />
                </svg>
            </button>
        </li>`;
}

function renderProgramGridCard(program, loadStatus, selectedProgramId) {
    const isSelected = String(programId(program)) === String(selectedProgramId);
    const programLabel = program.numero ?? programId(program);
    const programMeta = `<span class="program-card-number">Programa ${escapeHtml(programLabel)}</span>`;

    if (isProgramUnavailable(program, loadStatus)) {
        return `
            <button type="button" class="card-programa card-programa--grid is-disabled" disabled aria-disabled="true">
                <span class="program-card-top">${programMeta}</span>
                <span class="prog-name">${escapeHtml(program.nombre)}</span>
                <span class="program-card-footer"><span class="prog-empty">Sin indicadores</span></span>
            </button>`;
    }

    return `
        <button type="button" class="card-programa card-programa--grid ${isSelected ? 'is-selected' : ''}"
            data-action="select-program" data-id="${escapeHtml(programId(program))}" ${isSelected ? 'aria-current="true"' : ''}>
            <span class="program-card-top">
                ${programMeta}
                <svg class="program-card-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false">
                    <path d="m9 6 6 6-6 6" />
                </svg>
            </span>
            <span class="prog-name">${escapeHtml(program.nombre)}</span>
            <span class="program-card-footer">${renderStat(indicatorCount([program], loadStatus), 'Indicadores')}</span>
        </button>`;
}

function renderGeneralPrograms({
    rector,
    general,
    programs,
    rectorIndex,
    generalIndex,
    state,
    loadStatus
}) {
    const headingId = `general-heading-${rectorIndex}-${generalIndex}`;

    return `
        <section class="general-program-group" data-rector="${escapeHtml(rector)}" data-general="${escapeHtml(general)}"
            aria-labelledby="${headingId}">
            <div class="general-program-heading">
                <h3 id="${headingId}">${escapeHtml(general)}</h3>
                <span class="card-stats">
                    ${renderStat(programs.length, 'Programas')}
                    ${renderStat(indicatorCount(programs, loadStatus), 'Indicadores')}
                </span>
            </div>
            <ul class="inline-program-list">
                ${programs.map(program => renderProgramListItem(program, loadStatus, state.selectedProgramId)).join('')}
            </ul>
        </section>`;
}

function resolveActiveGeneral(generalGroups, selectedGeneral) {
    if (selectedGeneral && generalGroups.some(([name]) => name === selectedGeneral)) {
        return selectedGeneral;
    }
    return generalGroups[0]?.[0] ?? null;
}

function renderGeneralTabs({ generalGroups, activeGeneral, rectorIndex }) {
    const tabs = generalGroups.map(([general, programs], generalIndex) => {
        const isActive = general === activeGeneral;
        return `
            <button type="button" role="tab" id="general-tab-${rectorIndex}-${generalIndex}"
                class="general-tab${isActive ? ' is-active' : ''}"
                aria-selected="${isActive}" aria-controls="general-panel"
                tabindex="${isActive ? '0' : '-1'}"
                data-action="select-general-tab" data-general="${escapeHtml(general)}">
                <span class="general-tab-label">${escapeHtml(general)}</span>
                <span class="tab-count">(${programs.length})</span>
            </button>`;
    }).join('');

    return `
        <div class="general-tabs-row">
            <span class="general-tabs-label" id="general-tabs-label-${rectorIndex}">Eje general:</span>
            <div class="general-tabs" role="tablist" aria-labelledby="general-tabs-label-${rectorIndex}">
                ${tabs}
            </div>
        </div>`;
}

function renderActiveGeneralPanel({ rector, general, programs, rectorIndex, generalIndex, state, loadStatus }) {
    const headingId = `general-heading-${rectorIndex}-${generalIndex}`;

    return `
        <section class="general-program-group" role="tabpanel" id="general-panel"
            aria-labelledby="general-tab-${rectorIndex}-${generalIndex}"
            data-rector="${escapeHtml(rector)}" data-general="${escapeHtml(general)}"
            tabindex="0">
            <div class="general-program-heading">
                <h3 id="${headingId}">Programas de ${escapeHtml(general)}</h3>
                <span class="card-stats">
                    ${renderStat(programs.length, 'Programas')}
                    ${renderStat(indicatorCount(programs, loadStatus), 'Indicadores')}
                </span>
            </div>
            <div class="program-grid">
                ${programs.map(program => renderProgramGridCard(program, loadStatus, state.selectedProgramId)).join('')}
            </div>
        </section>`;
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

    if (state.selectedRector) {
        const activeGeneral = resolveActiveGeneral(generalGroups, state.selectedGeneral);
        const activeIndex = generalGroups.findIndex(([name]) => name === activeGeneral);
        const activeEntry = generalGroups[activeIndex];

        return `
        <section class="rector-general-group is-target" data-rector-group="${escapeHtml(rector)}" style="${themeStyle(theme)}" aria-label="${escapeHtml(rector)}" tabindex="-1">
            ${renderGeneralTabs({ generalGroups, activeGeneral, rectorIndex })}
            ${activeEntry ? renderActiveGeneralPanel({
                rector,
                general: activeEntry[0],
                programs: activeEntry[1],
                rectorIndex,
                generalIndex: activeIndex,
                state,
                loadStatus
            }) : ''}
        </section>`;
    }

    const entries = generalGroups.map(([general, programs], generalIndex) => ({
        rector, general, programs, rectorIndex, generalIndex, state, loadStatus
    }));

    return `
        <section class="rector-general-group" data-rector-group="${escapeHtml(rector)}" style="${themeStyle(theme)}" aria-label="${escapeHtml(rector)}" tabindex="-1">
            <h2 class="rector-directory-heading">${escapeHtml(rector)}</h2>
            <div class="general-program-groups">
                ${entries.map(renderGeneralPrograms).join('')}
            </div>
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
    const selectedTheme = getEjeTheme(themeByRector, state.selectedRector);
    const shortLabel = state.selectedRector ? getShortRectorLabel(themeByRector, state.selectedRector) : '';
    const rectorLabel = /^Eje \d+$/.test(shortLabel)
        ? shortLabel.replace('Eje ', 'Eje rector ')
        : (shortLabel === 'Eje transversal' ? shortLabel : 'Eje rector');

    return `
        <div class="rector-selection-bar" style="${themeStyle(selectedTheme)}">
            <div class="rector-selection-copy">
                ${state.selectedRector ? `<span class="rector-selection-label">${escapeHtml(rectorLabel)}</span>` : ''}
                <h2 id="programs-directory-heading" tabindex="-1">${escapeHtml(directoryHeading)}</h2>
            </div>
            ${state.selectedRector ? `<button type="button" class="action-button action-button--secondary action-button--themed" data-action="change-rector">Cambiar eje</button>` : ''}
        </div>
        ${state.selectedRector ? '' : `<p class="directory-hint">Todos los programas, agrupados por eje general. Selecciona un programa para consultar sus indicadores.</p>`}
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
    const isDownloads = section === 'descargas';
    const selectedProgramIsAvailable = selectedProgram
        ? programs.some(program => programKey(program) === programKey(selectedProgram))
        : programs.some(program => String(programId(program)) === String(selectedProgramId));
    const unavailableSelection = selectedProgramId !== null
        && selectedProgram
        && !selectedProgramIsAvailable;
    const groups = groupBy(programs, program => `${programType(program)}::${program.ejeRector || ''}::${program.ejeGeneral || ''}`);
    const options = [...groups.values()].map(groupPrograms => {
        const { ejeGeneral } = groupPrograms[0];
        const tipo = programType(groupPrograms[0]);
        const groupLabel = ejeGeneral || ({
            sectoriales: 'Programas sectoriales',
            regionales: 'Programas regionales',
            especiales: 'Programas especiales',
            institucionales: 'Programas institucionales'
        }[tipo] || 'Programas');
        return `
            <optgroup label="${escapeHtml(groupLabel)}">
                ${groupPrograms.map(program => `
                    <option value="${escapeHtml(programKey(program))}" ${selectedProgram && programKey(program) === programKey(selectedProgram) ? 'selected' : ''}>
                        ${escapeHtml(program.numero ?? programId(program))}. ${escapeHtml(program.nombre)}
                    </option>`).join('')}
            </optgroup>`;
    }).join('');

    return `
        <section class="program-picker ${animationClass}" aria-labelledby="${section}-heading">
            <div class="program-picker-copy">
                ${isDownloads ? '' : '<span class="section-kicker">Seguimiento por programa</span>'}
                <h1 id="${section}-heading" tabindex="-1">${isDownloads ? 'Descargas' : 'Indicadores'}</h1>
                <p>${isDownloads
            ? 'Selecciona un programa y descarga sus archivos en paquetes organizados.'
            : 'Selecciona un programa para consultar sus indicadores y fichas técnicas.'}</p>
            </div>
            <label class="program-select-label">
                <span>Programa</span>
                <select class="program-select" data-action="select-program-picker" data-section="${section}">
                    <option value="" ${unavailableSelection ? 'selected disabled' : ''}>
                        ${unavailableSelection
        ? `${escapeHtml(selectedProgram.numero ?? programId(selectedProgram))}. ${escapeHtml(selectedProgram.nombre)} (sin indicadores)`
        : 'Selecciona un programa'}
                    </option>
                    ${options}
                </select>
            </label>
        </section>`;
}

export function renderProgramSelection(programs, section, animate = true) {
    const animationClass = animate ? 'fade-in' : '';
    const isDownloads = section === 'descargas';

    return `
        ${renderProgramPicker(programs, section, null, animationClass)}
        <div class="selection-empty ${animationClass}">
            <span class="material-symbols-outlined" aria-hidden="true">${isDownloads ? 'folder_zip' : 'monitoring'}</span>
            <h2>Selecciona un programa</h2>
            <p>${isDownloads
            ? 'Elige un programa para preparar sus fichas técnicas y archivos históricos.'
            : 'Elige un programa para consultar su tabla de indicadores.'}</p>
        </div>`;
}

function renderRectorIllustration(index) {
    const filenames = ['eje1.svg', 'eje2.svg', 'eje3.svg', 'eje4.svg', 'ejeTr.svg'];
    const filename = filenames[index];
    if (!filename) return '';

    return `
        <span class="rector-illustration" aria-hidden="true" style="background-color: currentColor; -webkit-mask: url(/assets/svg/${filename}) no-repeat center; mask: url(/assets/svg/${filename}) no-repeat center; -webkit-mask-size: contain; mask-size: contain;">
        </span>`;
}

export function renderHomeView({
    programs,
    themeByRector,
    state = {},
    loadStatus,
    animate = true
}) {
    const groups = groupBy(programs, program => program.ejeRector);
    const animationClass = animate ? 'fade-in' : '';

    return `
        <h1 class="sr-only" tabindex="-1">Programas sectoriales</h1>
        <div class="drill-grid cols-large ${animationClass}" id="rector-selector" aria-label="Selecciona un eje rector">
            ${[...groups].map(([name, groupPrograms], index) => {
        const theme = getEjeTheme(themeByRector, name);
        const ejeLabel = name === 'Ejes Transversales'
            ? 'Eje transversal'
            : `Eje rector ${index + 1}`;

        return `
                    <button type="button" class="card-rector" data-action="select-rector" data-value="${escapeHtml(name)}" style="${themeStyle(theme)}"
                        aria-expanded="${state.selectedRector === name}" ${state.selectedRector === name ? 'aria-controls="home-programs"' : ''}>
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
                            <span class="rector-card-cta" aria-hidden="true">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" focusable="false">
                                    <path d="m6 9 6 6 6-6" />
                                </svg>
                            </span>
                        </span>
                    </button>`;
    }).join('')}
        </div>
        ${state.selectedRector ? `<section class="home-programs" id="home-programs" aria-labelledby="programs-directory-heading">
            ${renderProgramsDirectory({
                programs: programs.filter(program => program.ejeRector === state.selectedRector),
                themeByRector,
                state,
                loadStatus,
                animate: false
            })}
        </section>` : ''}`;
}

export function renderDirectProgramsView({ programs, programType, loadStatus, animate = true }) {
    const animationClass = animate ? 'fade-in' : '';
    const labels = {
        regionales: 'programas regionales',
        especiales: 'programas especiales',
        institucionales: 'programas institucionales'
    };
    const label = labels[programType] || 'programas';

    if (!programs.length) {
        return `
            <section class="program-type-empty ${animationClass}" aria-labelledby="program-type-empty-heading">
                <h1 id="program-type-empty-heading" tabindex="-1">${escapeHtml(label[0].toUpperCase() + label.slice(1))}</h1>
                <strong class="upcoming-label">Próximamente</strong>
                <p>La fuente oficial aún no publica ${escapeHtml(label)}. Esta sección quedará disponible cuando se incorpore su catálogo.</p>
            </section>`;
    }

    return `
        <section class="direct-program-directory ${animationClass}" aria-labelledby="direct-program-heading">
            <div class="direct-program-heading">
                <h1 id="direct-program-heading" tabindex="-1">${escapeHtml(label[0].toUpperCase() + label.slice(1))}</h1>
                <p>Selecciona un programa para consultar sus indicadores.</p>
            </div>
            <div class="program-grid">
                ${programs.map(program => renderProgramGridCard(program, loadStatus, null)).join('')}
            </div>
        </section>`;
}
