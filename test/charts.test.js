import test from 'node:test';
import assert from 'node:assert/strict';
import { createHistoricChart } from '../js/components/historicChart.js';

for (const theme of [
    { name: 'claro', result: '#1A87BA', target: '#E66023', grid: '#E2E8F0', point: '#FFFFFF' },
    { name: 'oscuro', result: '#65C4EA', target: '#FF8A55', grid: '#55707F', point: '#0D202B' }
]) {
    test(`la histórica conserva datos, colores del eje y tipografía en tema ${theme.name}`, () => {
        const originalDocument = globalThis.document;
        const originalWindow = globalThis.window;
        const canvas = {};
        const configs = [];
        let destroyed = 0;

        class ChartMock {
            static defaults = {
                plugins: { legend: { labels: {
                    generateLabels: () => [
                        { datasetIndex: 0, fillStyle: '#F2A17A', strokeStyle: theme.target, lineWidth: 2 },
                        { datasetIndex: 1, fillStyle: '#64748B', strokeStyle: '#64748B', lineWidth: 2 }
                    ]
                } } }
            };

            constructor(target, config) {
                assert.equal(target, canvas);
                configs.push(config);
            }

            destroy() { destroyed += 1; }
        }

        globalThis.document = { getElementById: () => ({ querySelector: () => canvas }) };
        globalThis.window = {
            Chart: ChartMock,
            getComputedStyle: () => ({
                fontFamily: 'Montserrat, sans-serif',
                getPropertyValue: name => ({
                    '--theme-color': theme.result,
                    '--text-secondary': '#425464',
                    '--border': theme.grid,
                    '--chart-target': theme.target,
                    '--chart-target-soft': '#F2A17A',
                    '--chart-point-border': theme.point,
                    '--sem-gray': '#64748B'
                })[name] || ''
            }),
            matchMedia: () => ({ matches: true })
        };

        try {
            const chart = createHistoricChart();
            const indicator = {
                id: 'ind-1', unidad: 'Porcentaje', siglas: '%',
                historico: [
                    { anio: 2024, programado: 8, resultado: 7 },
                    { anio: 2021, tipo: 'base', resultado: 0 },
                    { anio: 2022, programado: 4, resultado: null },
                    { anio: 2023, programado: 6, resultado: 5 },
                    { anio: 2027, programado: 10, resultado: null }
                ]
            };
            chart.mount(indicator);
            const config = configs[0];
            const [target, result] = config.data.datasets;

            assert.deepEqual(config.data.labels, [2021, 2022, 2023, 2024, 2027]);
            assert.equal(target.type, 'bar');
            assert.equal(target.borderColor, theme.target);
            assert.deepEqual(target.data, [null, 4, 6, 8, 10]);
            assert.equal(result.type, 'line');
            assert.equal(result.borderColor, theme.result);
            assert.deepEqual(result.data, [0, null, 5, 7, null]);
            assert.deepEqual(result.pointBackgroundColor, ['#64748B', theme.result, theme.result, theme.result, theme.result]);
            assert.equal(result.pointBorderColor, theme.point);
            assert.equal(result.spanGaps, false);
            assert.equal(config.options.responsive, true);
            assert.equal(config.options.maintainAspectRatio, false);
            assert.equal(config.options.animation, false);
            assert.equal(config.options.scales.y.grid.color, theme.grid);
            assert.equal(config.options.scales.x.ticks.autoSkip, true);
            assert.equal(config.options.scales.x.ticks.maxRotation, 0);
            assert.deepEqual(config.options.plugins.legend.labels.font, {
                family: 'Montserrat, sans-serif', size: 12, weight: '650'
            });

            const labels = config.options.plugins.legend.labels.generateLabels({});
            assert.equal(labels[0].strokeStyle, theme.target);
            assert.equal(labels[1].fillStyle, theme.result);
            assert.equal(labels[1].strokeStyle, theme.result);
            assert.equal(labels[1].lineWidth, 3);
            assert.equal(config.options.plugins.tooltip.callbacks.label({
                parsed: { y: 12500 }, dataset: { label: 'Resultados registrados' }
            }), 'Resultados registrados: 12,500 %');

            chart.mount(indicator);
            assert.equal(destroyed, 1, 'destruye la instancia antes de volver a montar');
            chart.destroy();
            chart.destroy();
            assert.equal(destroyed, 2, 'la destrucción es idempotente');
        } finally {
            if (originalDocument === undefined) delete globalThis.document;
            else globalThis.document = originalDocument;
            if (originalWindow === undefined) delete globalThis.window;
            else globalThis.window = originalWindow;
        }
    });
}

test('la histórica informa si Chart.js falta y preserva su tabla accesible', () => {
    const originalDocument = globalThis.document;
    const originalWindow = globalThis.window;
    const parent = { innerHTML: '<canvas></canvas><table>Datos históricos</table>' };
    const canvas = { parentElement: parent, outerHTML: '<canvas></canvas>' };
    globalThis.document = { getElementById: () => ({ querySelector: () => canvas }) };
    globalThis.window = {};
    try {
        createHistoricChart().mount({ id: 'ind-1' });
        assert.match(canvas.outerHTML, /No fue posible cargar la gráfica histórica/);
        assert.match(parent.innerHTML, /<table>Datos históricos<\/table>/);
    } finally {
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
        if (originalWindow === undefined) delete globalThis.window;
        else globalThis.window = originalWindow;
    }
});
