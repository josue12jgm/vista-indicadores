import { escapeHtml, formatValue } from '../utils/format.js';
import {
    calculateExerciseProgress,
    latestReportedPoint,
    statusFromProgress
} from '../utils/indicatorMetrics.js';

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

function formatIndicatorValue(value, indicator) {
    const formattedValue = formatValue(value);
    const acronym = typeof indicator?.siglas === 'string' ? indicator.siglas.trim() : '';

    return formattedValue === '—' || !acronym
        ? formattedValue
        : `${formattedValue} ${acronym}`;
}

function formatDependency(dependency) {
    const name = typeof dependency?.nombre === 'string' ? dependency.nombre.trim() : '';
    const acronym = typeof dependency?.siglas === 'string' ? dependency.siglas.trim() : '';

    if (!name) return 'No especificada';
    return acronym ? `${name} (${acronym})` : name;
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

function renderAnnualYearOptions(rows, selectedYear) {
    return rows.map(row => `
        <option value="${escapeHtml(row.anio)}" ${row.anio === selectedYear ? 'selected' : ''}>
            ${escapeHtml(row.anio)}
        </option>`).join('');
}

function renderPeriodKpi(indicator, rows, point) {
    if (!rows.length || !Number.isInteger(point?.anio)) {
        return renderKpi('Periodo', point?.anio ?? '—');
    }

    return `
        <div class="ficha-kpi ficha-kpi-period">
            <span>Periodo</span>
            <select data-action="annual-year" data-id="${escapeHtml(indicator.id)}"
                aria-label="Periodo del resumen técnico">
                ${renderAnnualYearOptions(rows, point.anio)}
            </select>
        </div>`;
}

function renderField(label, value, full = false, extraClass = '') {
    return `
        <div class="f-field ${full ? 'full' : ''}">
            <span class="f-label">${label}</span>
            <span class="f-value ${extraClass}">${escapeHtml(value)}</span>
        </div>`;
}

export function annualSelection(indicator, selectedYear) {
    const rows = (indicator.historico || [])
        .filter(point => (
            point.tipo !== 'base'
            && point.programado !== undefined
            && Number.isFinite(point.resultado)
        ));
    const latestReported = latestReportedPoint(rows);
    const effectiveYear = selectedYear ?? latestReported?.anio ?? rows.at(-1)?.anio;
    const fallbackPoint = indicator.metaAnual !== null || indicator.resultadoAnual !== null
        ? { anio: 'Actual', programado: indicator.metaAnual, resultado: indicator.resultadoAnual }
        : null;
    const point = rows.find(row => row.anio === effectiveYear) || latestReported || rows.at(-1) || fallbackPoint;
    const previous = point ? previousResult(indicator, point.anio) : null;
    const progress = point
        ? calculateExerciseProgress(indicator.sentido, point.programado, point.resultado)
        : null;
    const normalizedProgress = progress === null ? null : Math.max(0, Math.min(progress, 150));
    const status = rows.length ? statusFromProgress(normalizedProgress) : indicator.semaforo;

    return { rows, point, previous, progress: normalizedProgress, status };
}

export function renderAnnualKpis(indicator, selectedYear) {
    const { rows, point, progress, status } = annualSelection(indicator, selectedYear);
    const statusColor = semColor(status);

    return `
        ${renderPeriodKpi(indicator, rows, point)}
        ${renderKpi('Meta programada', formatIndicatorValue(point?.programado, indicator))}
        ${renderKpi('Resultado observado', formatIndicatorValue(point?.resultado, indicator), statusColor)}
        ${renderKpi('Cumplimiento anual', formatProgress(progress), statusColor)}
        ${renderKpi('Estado', statusLabel(status), statusColor, `status status-${status}`)}`;
}

function previousResult(indicator, year) {
    const history = indicator.historico || [];
    const index = history.findIndex(point => point.anio === year);
    if (index <= 0) return indicator.lineaBase;
    for (let previousIndex = index - 1; previousIndex >= 0; previousIndex -= 1) {
        if (Number.isFinite(history[previousIndex]?.resultado)) {
            return history[previousIndex].resultado;
        }
    }
    return indicator.lineaBase;
}

export function renderAnnualChart(indicator, selectedYear) {
    if (!indicator.historico?.length) {
        return '<div class="chart-heading">Sin histórico disponible</div>';
    }

    const { rows, point, previous } = annualSelection(indicator, selectedYear);
    if (!point) return '<div class="chart-heading">Sin comparación anual disponible</div>';

    const values = [previous, point.programado, point.resultado].filter(Number.isFinite);
    if (!values.length) return '<div class="chart-heading">Sin comparación anual disponible</div>';
    const accessibleLabel = `Comparación anual - ${indicator.nombre}: resultado anterior ${formatIndicatorValue(previous, indicator)}, meta programada ${formatIndicatorValue(point.programado, indicator)} y resultado observado ${formatIndicatorValue(point.resultado, indicator)}`;

    return `
        <div class="chart-head-row">
            <div class="chart-heading">Comparación anual - ${escapeHtml(indicator.nombre)}</div>
            <label class="year-select">
                <span>Año</span>
                <select data-action="annual-year" data-id="${escapeHtml(indicator.id)}">
                    ${renderAnnualYearOptions(rows, point.anio)}
                </select>
            </label>
        </div>
        <div class="annual-chart">
            <div class="year-card">
                <div class="annual-chart-canvas">
                    <canvas data-annual-chart="${escapeHtml(indicator.id)}" role="img" aria-label="${escapeHtml(accessibleLabel)}">
                        ${escapeHtml(accessibleLabel)}.
                    </canvas>
                </div>
            </div>
        </div>`;
}

export function historicChartRows(indicator) {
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

export function renderHistoricChart(indicator) {
    const rows = historicChartRows(indicator);
    if (!rows.length) {
        return '<div class="chart-heading">Sin histórico disponible</div>';
    }

    const accessibleLabel = `Serie histórica - ${indicator.nombre}: metas programadas y resultados registrados`;

    return `
        <div class="chart-head-row">
            <div class="chart-heading">Serie histórica - ${escapeHtml(indicator.nombre)}</div>
            <button type="button" class="btn-download-csv" data-action="download-history-csv" data-id="${escapeHtml(indicator.id)}" aria-label="Descargar datos históricos en CSV" title="Descargar datos históricos en CSV">
                <span class="material-symbols-outlined" aria-hidden="true">download</span>
            </button>
        </div>
        <div class="history-chart">
            <div class="history-chart-canvas">
                <canvas data-history-chart="${escapeHtml(indicator.id)}" role="img" aria-label="${escapeHtml(accessibleLabel)}">
                    ${escapeHtml(accessibleLabel)}. Los datos también están disponibles para descarga en CSV.
                </canvas>
                <table class="sr-only">
                    <caption>Datos de la serie histórica de ${escapeHtml(indicator.nombre)}</caption>
                    <thead><tr><th scope="col">Año</th><th scope="col">Meta programada</th><th scope="col">Resultado</th></tr></thead>
                    <tbody>${rows.map(row => `<tr><th scope="row">${escapeHtml(row.year)}</th><td>${escapeHtml(formatValue(row.programmed))}</td><td>${escapeHtml(formatValue(row.result))}</td></tr>`).join('')}</tbody>
                </table>
            </div>
        </div>`;
}

function renderIndicatorDetail(indicator, { chartMode, selectedYear }) {
    const chart = chartMode === 'annual'
        ? renderAnnualChart(indicator, selectedYear)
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
                        ${renderAnnualKpis(indicator, selectedYear)}
                    </div>
                    <div class="ficha-body">
                        <div class="ficha-fields">
                            ${renderField('Objetivo específico', indicator.objetivoEspecifico, true)}
                            ${renderField('Descripción', indicator.descripcion, true)}
                            ${renderField('Sentido', indicator.sentido)}
                            ${renderField('Unidad', indicator.unidad ?? 'Valor')}
                            ${renderField('Línea base', formatIndicatorValue(indicator.lineaBase, indicator))}
                            ${renderField('Meta 2027', formatIndicatorValue(indicator.meta2027, indicator))}
                            ${renderField('Fórmula del indicador', indicator.formula, false, 'mono')}
                            ${renderField('Dependencia responsable', formatDependency(indicator.dependencia))}
                            ${renderField('Responsable del reporte', indicator.usuarioResponsable)}
                            <div class="ficha-download-field">
                                <button type="button" class="action-button action-button--secondary action-button--themed btn-download-ficha" data-action="download-ficha" data-id="${escapeHtml(indicator.id)}">
                                    <span class="material-symbols-outlined" aria-hidden="true">download</span>
                                    <span class="btn-download-label">Descargar ficha técnica</span>
                                </button>
                                ${!indicator.fichaTecnica || !indicator.fichaUrl ? `
                                    <div class="ficha-download-alert" id="missing-ficha-alert-${escapeHtml(indicator.id)}" role="alert" hidden>
                                        <span>El indicador no cuenta con ficha técnica.</span>
                                        <button type="button" class="btn-close-ficha ficha-download-alert-close"
                                            data-action="close-missing-ficha-alert" data-id="${escapeHtml(indicator.id)}"
                                            aria-label="Cerrar alerta" title="Cerrar alerta"><span aria-hidden="true">×</span></button>
                                    </div>` : ''}
                                <div class="ficha-download-alert is-error" id="ficha-error-alert-${escapeHtml(indicator.id)}" role="alert" hidden>
                                    <span>No fue posible descargar la ficha oficial.</span>
                                    <button type="button" class="action-button action-button--secondary"
                                        data-action="download-generated-ficha" data-id="${escapeHtml(indicator.id)}">
                                        Descargar resumen no oficial
                                    </button>
                                    <button type="button" class="btn-close-ficha ficha-download-alert-close"
                                        data-action="close-ficha-error-alert" data-id="${escapeHtml(indicator.id)}"
                                        aria-label="Cerrar alerta" title="Cerrar alerta"><span aria-hidden="true">×</span></button>
                                </div>
                            </div>
                        </div>
                        <div class="ficha-chart-box">
                            <div class="chart-toolbar" aria-label="Tipo de gráfica">
                                <button type="button" class="${chartMode === 'historic' ? 'active' : ''}" data-action="chart-mode" data-id="${escapeHtml(indicator.id)}" data-mode="historic" aria-pressed="${chartMode === 'historic'}">Histórico</button>
                                <button type="button" class="${chartMode === 'annual' ? 'active' : ''}" data-action="chart-mode" data-id="${escapeHtml(indicator.id)}" data-mode="annual" aria-pressed="${chartMode === 'annual'}">Anual</button>
                            </div>
                            <div class="chart-body">${chart}</div>
                        </div>
                    </div>
                </div>
            </td>
        </tr>`;
}

function renderIndicatorRow(indicator, context) {
    const isOpen = context.expandedIndicatorId === indicator.id;
    const status = indicator.semaforo
        || statusFromProgress(Number.parseFloat(indicator.avanceProgramado));
    const color = semColor(status);
    const latestReport = latestReportedPoint(indicator.historico);
    const latestResult = latestReport?.resultado ?? indicator.resultadoAnual;
    const latestYear = latestReport?.anio ?? (latestResult != null ? 'Actual' : '—');
    const latestAcronym = latestResult != null && indicator.siglas
        ? `<span class="ind-sigla" style="color:${color}">${escapeHtml(String(indicator.siglas).trim())}</span>`
        : '';
    const reportDate = latestReport?.fechaReporte
        ? `<small class="report-date">Reporte: ${escapeHtml(latestReport.fechaReporte)}</small>`
        : '';

    return `
        <tr class="ind-row ${isOpen ? 'active' : ''}" id="row-${escapeHtml(indicator.id)}">
            <td class="ind-name"><button type="button" class="indicator-row-toggle" data-action="toggle-ficha"
                data-id="${escapeHtml(indicator.id)}" aria-expanded="${isOpen}" ${isOpen ? `aria-controls="ficha-${escapeHtml(indicator.id)}"` : ''}>
                <span class="indicator-title">${escapeHtml(indicator.nombre)}</span>
            </button></td>
            <td>
                <div class="latest-report-cell">
                    <span class="period-chip">${escapeHtml(latestYear)}</span>
                    <strong style="color:${latestResult != null ? color : 'inherit'}">${escapeHtml(formatValue(latestResult))}${latestAcronym}</strong>
                    ${reportDate}
                </div>
            </td>
            <td>
                <div class="progress-cell target-progress" style="--status-color:var(--theme-color)">
                    <strong>${formatProgress(indicator.avanceMeta)}</strong>
                    <span class="inline-progress" aria-hidden="true"><span style="width:${progressWidth(indicator.avanceMeta)}%"></span></span>
                </div>
            </td>
        </tr>
        ${isOpen ? renderIndicatorDetail(indicator, {
        chartMode: context.chartModes[indicator.id] || 'historic',
        selectedYear: context.annualYears[indicator.id]
    }) : ''}`;
}

function renderIndicatorRows(indicators, context) {
    if (context.loadStatus === 'loaded' && indicators.length) {
        return indicators.map(indicator => renderIndicatorRow(indicator, context)).join('');
    }

    const message = {
        loading: 'Consultando los indicadores de este programa...',
        error: 'No fue posible consultar los indicadores de este programa.',
        loaded: 'Este programa no tiene indicadores registrados.'
    }[context.loadStatus];

    const retry = context.loadStatus === 'error'
        ? '<button type="button" class="action-button action-button--secondary" data-action="retry-indicators">Reintentar</button>'
        : '';
    const details = context.loadStatus === 'error' && context.errorMessage
        ? `<small>${escapeHtml(context.errorMessage)}</small>`
        : '';
    return `<tr><td class="indicator-table-empty" colspan="3"><span>${message}</span>${details}${retry}</td></tr>`;
}

export function renderIndicatorsView({
    program,
    pickerMarkup,
    methodologyHref = '?seccion=metodologia',
    themeStyle,
    loadStatus,
    expandedIndicatorId,
    chartModes,
    annualYears,
    errorMessage,
    animate = true
}) {
    const indicators = program.indicadores || [];
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';
    const context = { loadStatus, expandedIndicatorId, chartModes, annualYears, errorMessage };

    return `
        ${pickerMarkup}
        <div class="program-title-box ${animationClass}" style="${themeStyle}">
            <h2 id="program-title-${escapeHtml(program.numero)}" tabindex="-1">
                <span>${escapeHtml(program.nombre)}</span>
                <span class="program-title-kind"><span aria-hidden="true">|</span> Programa</span>
            </h2>
        </div>
        <section class="program-panel ${animationClass}" style="${themeStyle}" aria-labelledby="program-title-${escapeHtml(program.numero)}">
            ${program.indicatorLoadWarning ? `<p class="data-notice is-error" role="status">${escapeHtml(program.indicatorLoadWarning)} Los demás indicadores se muestran normalmente.</p>` : ''}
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
                            <th scope="col">Último resultado reportado</th>
                            <th scope="col">Avance hacia Meta 2027</th>
                        </tr>
                    </thead>
                    <tbody>${renderIndicatorRows(indicators, context)}</tbody>
                </table>
            </div>
        </section>
        <p class="methodology-entry ${animationClass}">
            <span>¿Cómo se obtienen los porcentajes de avance?</span>
            <a class="methodology-entry-link" href="${escapeHtml(methodologyHref)}" data-action="select-section" data-section="metodologia">
                Consultar metodología
            </a>
        </p>`;
}
