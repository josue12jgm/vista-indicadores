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
        return renderKpi('Periodo', formatValue(point?.anio));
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
    const progress = point
        ? calculateExerciseProgress(indicator.sentido, point.programado, point.resultado)
        : null;
    const normalizedProgress = progress === null ? null : Math.max(0, Math.min(progress, 150));
    const status = rows.length ? statusFromProgress(normalizedProgress) : indicator.semaforo;

    return { rows, point, progress: normalizedProgress, status };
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

export function renderAnnualChart(indicator, selectedYear) {
    if (!indicator.historico?.length) {
        return '<div class="chart-heading">Sin histórico disponible</div>';
    }

    const { rows, point, status } = annualSelection(indicator, selectedYear);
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
                    ${renderAnnualYearOptions(rows, point.anio)}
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
    const latestYear = latestReportedPoint(indicator.historico)?.anio || 'Actual';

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

    return `<tr><td class="indicator-table-empty" colspan="3">${message}</td></tr>`;
}

export function renderIndicatorsView({
    program,
    pickerMarkup,
    themeStyle,
    loadStatus,
    expandedIndicatorId,
    chartModes,
    annualYears,
    animate = true
}) {
    const indicators = program.indicadores || [];
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';
    const context = { loadStatus, expandedIndicatorId, chartModes, annualYears };

    return `
        ${pickerMarkup}
        <div class="program-title-box ${animationClass}" style="${themeStyle}">
            <h3 id="program-title-${escapeHtml(program.numero)}">
                <span>${escapeHtml(program.nombre)}</span>
                <span class="program-title-kind"><span aria-hidden="true">|</span> Programa</span>
            </h3>
        </div>
        <section class="program-panel ${animationClass}" style="${themeStyle}" aria-labelledby="program-title-${escapeHtml(program.numero)}">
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
                    <tbody>${renderIndicatorRows(indicators, context)}</tbody>
                </table>
            </div>
        </section>`;
}
