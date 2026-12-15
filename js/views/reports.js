import { escapeHtml } from '../utils/format.js';
import { indicatorsWithHistory, indicatorsWithOfficialFicha } from '../utils/reportPackages.js';

export function renderReportsView({
    program,
    pickerMarkup,
    themeStyle,
    indicatorLoadStatus,
    downloadActive,
    animate = true
}) {
    const indicators = program.indicadores || [];
    const fichaIndicators = indicatorsWithOfficialFicha(indicators);
    const csvIndicators = indicatorsWithHistory(indicators);
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';
    const downloadsDisabled = indicatorLoadStatus !== 'loaded' || downloadActive;
    const indicatorCount = indicatorLoadStatus === 'loading'
        ? (program.numeroIndicadores ?? indicators.length)
        : indicators.length;
    const availability = indicatorLoadStatus === 'loading'
        ? 'Consultando archivos disponibles...'
        : indicatorLoadStatus === 'error'
            ? 'No fue posible consultar los archivos de este programa.'
            : null;
    const packageMeta = count => availability
        || `${count} ${count === 1 ? 'archivo disponible' : 'archivos disponibles'}`;

    return `
        ${pickerMarkup}
        <section class="report-panel ${animationClass}" style="${themeStyle}" aria-labelledby="report-program-title">
            <div class="report-program-header">
                <div>
                    <span>Programa ${escapeHtml(program.numero)}</span>
                    <h2 id="report-program-title" tabindex="-1">${escapeHtml(program.nombre)}</h2>
                    <p>${escapeHtml(program.ejeGeneral)}</p>
                </div>
                <span class="report-program-count">${indicatorCount} ${indicatorCount === 1 ? 'indicador' : 'indicadores'}</span>
            </div>
            <div class="report-package-grid">
                <article class="report-package-card">
                    <span class="report-package-icon material-symbols-outlined" aria-hidden="true">description</span>
                    <div>
                        <h4>Fichas técnicas</h4>
                        <p>Archivos oficiales disponibles desde el servicio SIRA.</p>
                    </div>
                    <span class="report-package-meta" role="status">${packageMeta(fichaIndicators.length)}</span>
                    <button type="button" class="action-button action-button--primary btn-report-download" data-action="download-program-package" data-type="fichas"
                        ${downloadsDisabled || !fichaIndicators.length ? 'disabled' : ''}>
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
                    <span class="report-package-meta" role="status">${packageMeta(csvIndicators.length)}</span>
                    <button type="button" class="action-button action-button--primary btn-report-download" data-action="download-program-package" data-type="csv"
                        ${downloadsDisabled || !csvIndicators.length ? 'disabled' : ''}>
                        <span class="material-symbols-outlined" aria-hidden="true">folder_zip</span>
                        <span class="report-download-label">Descargar paquete CSV</span>
                    </button>
                </article>
            </div>
            <p class="report-status" id="report-status" role="status" aria-live="polite"></p>
        </section>`;
}
