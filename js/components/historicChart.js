import { historicChartRows } from '../views/indicators.js';
import { formatNumber } from '../utils/format.js';

export function createHistoricChart() {
    let chart = null;

    function destroy() {
        if (!chart) return;
        chart.destroy();
        chart = null;
    }

    function mount(indicator) {
        const ficha = document.getElementById(`ficha-${indicator.id}`);
        const canvas = ficha?.querySelector('canvas[data-history-chart]');
        if (!canvas) return;

        if (typeof window.Chart !== 'function') {
            canvas.outerHTML = '<div class="chart-heading">No fue posible cargar la gráfica histórica.</div>';
            return;
        }

        destroy();

        const rows = historicChartRows(indicator);
        const styles = window.getComputedStyle(canvas);
        const cssColor = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
        const themeColor = cssColor('--theme-color', '#1A87BA');
        const textColor = cssColor('--text-secondary', '#425464');
        const gridColor = cssColor('--border', '#E2E8F0');
        const borderColor = cssColor('--border', '#E2E8F0');
        const targetColor = cssColor('--chart-target', '#E66023');
        const targetSoftColor = cssColor('--chart-target-soft', '#F2A17A');
        const gray = cssColor('--sem-gray', '#64748B');
        const pointBorderColor = cssColor('--chart-point-border', '#FFFFFF');
        const fontFamily = styles.fontFamily || 'Montserrat, sans-serif';
        const axisUnit = typeof indicator.unidad === 'string' ? indicator.unidad.trim() : '';
        const tooltipUnit = typeof indicator.siglas === 'string' && indicator.siglas.trim()
            ? indicator.siglas.trim()
            : axisUnit;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const defaultGenerateLegendLabels = window.Chart.defaults.plugins.legend.labels.generateLabels;

        chart = new window.Chart(canvas, {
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
                        pointBorderColor,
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
                            generateLabels: chartInstance => defaultGenerateLegendLabels(chartInstance).map(label => (
                                label.datasetIndex === 1
                                    ? {
                                        ...label,
                                        fillStyle: themeColor,
                                        strokeStyle: themeColor,
                                        lineWidth: 3
                                    }
                                    : label
                            )),
                            font: { family: fontFamily, size: 12, weight: '650' }
                        }
                    },
                    tooltip: {
                        titleFont: { family: fontFamily, size: 12, weight: '650' },
                        bodyFont: { family: fontFamily, size: 12 },
                        callbacks: {
                            label: context => {
                                const value = formatNumber(context.parsed.y) ?? '—';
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
                            autoSkip: true,
                            maxRotation: 0,
                            font: { family: fontFamily, size: 11, weight: '600' }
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
                            font: { family: fontFamily, size: 11, weight: '600' }
                        },
                        ticks: {
                            color: textColor,
                            callback: value => formatNumber(value),
                            font: { family: fontFamily, size: 11, weight: '600' }
                        }
                    }
                }
            }
        });
    }

    return { destroy, mount };
}
