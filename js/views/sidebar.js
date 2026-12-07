import { groupBy } from '../utils/collections.js';
import { escapeHtml } from '../utils/format.js';
import { getEjeTheme, themeStyle } from '../utils/theme.js';

export function renderSidebar(programs, state, themeByRector) {
    const rectors = groupBy(programs, program => program.ejeRector);

    return [...rectors].map(([rector, rectorPrograms], rectorIndex) => {
        const rectorOpen = state.expandedSidebarRectors.has(rector);
        const theme = getEjeTheme(themeByRector, rector);
        const generals = groupBy(rectorPrograms, program => program.ejeGeneral);

        return `
            <section class="sidebar-rector ${state.selectedRector === rector ? 'is-selected' : ''}" style="${themeStyle(theme)}">
                <button type="button" class="sidebar-node sidebar-rector-toggle" data-action="toggle-sidebar-rector" data-value="${escapeHtml(rector)}" aria-expanded="${rectorOpen}">
                    <span>${escapeHtml(rector)}</span>
                </button>
                <div class="sidebar-children" ${rectorOpen ? '' : 'hidden'}>
                    ${[...generals].map(([general, generalPrograms], generalIndex) => {
                        const key = `${rector}::${general}`;
                        const generalOpen = state.expandedSidebarGenerals.has(key);
                        const programsId = `sidebar-general-${rectorIndex}-${generalIndex}`;

                        return `
                            <div class="sidebar-general ${generalOpen ? 'is-expanded' : ''}">
                                <button type="button" class="sidebar-node sidebar-general-toggle" data-action="toggle-sidebar-general" data-rector="${escapeHtml(rector)}" data-general="${escapeHtml(general)}" aria-expanded="${generalOpen}" aria-controls="${programsId}">
                                    <span>${escapeHtml(general)}</span>
                                </button>
                                <div class="sidebar-programs ${generalOpen ? 'is-expanded' : ''}" id="${programsId}" ${generalOpen ? '' : 'hidden'}>
                                    ${generalPrograms.map(program => {
        const id = program.id ?? program.numero;
        const selected = String(state.selectedProgramId) === String(id);
        return `
                                        <button type="button" class="sidebar-program ${selected ? 'active' : ''}" data-action="select-program" data-id="${escapeHtml(id)}" ${selected ? 'aria-current="page"' : ''}>
                                            <span class="sidebar-program-number">${escapeHtml(program.numero)}</span>
                                            <span>${escapeHtml(program.nombre)}</span>
                                        </button>`;
    }).join('')}
                                </div>
                            </div>`;
                    }).join('')}
                </div>
            </section>`;
    }).join('');
}
