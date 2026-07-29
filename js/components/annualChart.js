import { annualSelection } from '../views/indicators.js';

export function createAnnualChart() {
    let chart = null;

    function destroy() {
        if (!chart) return;
        chart.destroy();
        chart = null;
    }

    function mount(indicator, selectedYear) {
        const ficha = document.getElementById(`ficha-${indicator.id}`);
        const canvas = ficha?.querySelector('canvas[data-annual-chart]');
        if (!canvas) return;

        if (typeof window.Chart !== 'function') {
            canvas.parentElement.innerHTML = '<div class="chart-heading">No fue posible cargar la gráfica anual.</div>';
            return;
        }

        destroy();

        const { point, previous, status } = annualSelection(indicator, selectedYear);
        if (!point) return;

        const styles = window.getComputedStyle(canvas);
        const cssColor = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
        const textColor = cssColor('--text-secondary', '#425464');
        const gridColor = cssColor('--border-light', '#F1F5F9');
        const borderColor = cssColor('--border', '#E2E8F0');
        const previousColor = cssColor('--sem-gray', '#64748B');
        const previousSoftColor = cssColor('--sem-gray-bg', '#F1F5F9');
        const targetColor = cssColor('--chart-target', '#E66023');
        const targetSoftColor = cssColor('--chart-target-soft', '#F2A17A');
        const statusColor = cssColor(`--sem-${status}`, previousColor);
        const statusSoftColor = cssColor(`--sem-${status}-bg`, previousSoftColor);
        const numberFormatter = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 });
        const axisUnit = typeof indicator.unidad === 'string' ? indicator.unidad.trim() : '';
        const valueUnit = typeof indicator.siglas === 'string' ? indicator.siglas.trim() : '';
        const tooltipUnit = valueUnit
            ? valueUnit
            : axisUnit;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const values = [previous, point.programado, point.resultado];
        const valueColors = [previousColor, targetColor, statusColor];
        const valueLabels = values.map(value => (
            Number.isFinite(value)
                ? `${numberFormatter.format(value)}${valueUnit ? ` ${valueUnit}` : ''}`
                : '—'
        ));
        const valueLabelsPlugin = {
            id: 'annualValueLabels',
            afterDatasetsDraw(chartInstance) {
                const { ctx, chartArea } = chartInstance;
                const bars = chartInstance.getDatasetMeta(0).data;

                ctx.save();
                ctx.font = '700 11px Montserrat';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                bars.forEach((bar, index) => {
                    if (!bar) return;
                    ctx.fillStyle = valueColors[index];
                    ctx.fillText(valueLabels[index], chartArea.right + 12, bar.y);
                });
                ctx.restore();
            }
        };

        chart = new window.Chart(canvas, {
            type: 'bar',
            plugins: [valueLabelsPlugin],
            data: {
                labels: ['Resultado anterior', 'Meta programada', 'Resultado observado'],
                datasets: [{
                    label: 'Valor',
                    data: values,
                    backgroundColor: [previousSoftColor, targetSoftColor, statusSoftColor],
                    borderColor: valueColors,
                    borderWidth: 2,
                    borderRadius: 5,
                    borderSkipped: false,
                    maxBarThickness: 38,
                    categoryPercentage: 0.72,
                    barPercentage: 0.82
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                animation: reducedMotion ? false : { duration: 450 },
                layout: { padding: { right: 96 } },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: context => {
                                if (!Number.isFinite(context.parsed.x)) return 'Sin dato';
                                const value = numberFormatter.format(context.parsed.x);
                                return `${value}${tooltipUnit ? ` ${tooltipUnit}` : ''}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        grace: '10%',
                        grid: { color: gridColor },
                        border: { color: borderColor },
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
                    },
                    y: {
                        grid: { display: false },
                        border: { display: false },
                        ticks: {
                            color: textColor,
                            font: { family: 'Montserrat', size: 11, weight: '700' }
                        }
                    }
                }
            }
        });
    }

    return { destroy, mount };
}
