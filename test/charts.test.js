import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnnualChart } from '../js/components/annualChart.js';
import { createHistoricChart } from '../js/components/historicChart.js';

test('configura la comparación anual como barras horizontales', () => {
    const originalDocument = globalThis.document;
    const originalWindow = globalThis.window;
    const canvas = {};
    let chartConfig = null;
    let destroyed = false;

    class ChartMock {
        constructor(target, config) {
            assert.equal(target, canvas);
            chartConfig = config;
        }

        destroy() {
            destroyed = true;
        }
    }

    globalThis.document = {
        getElementById: () => ({ querySelector: () => canvas })
    };
    globalThis.window = {
        Chart: ChartMock,
        getComputedStyle: () => ({
            getPropertyValue: name => ({
                '--text-secondary': '#425464',
                '--border-light': '#F1F5F9',
                '--border': '#E2E8F0',
                '--sem-gray': '#64748B',
                '--sem-gray-bg': '#F1F5F9',
                '--chart-target': '#E66023',
                '--chart-target-soft': '#F2A17A',
                '--sem-yellow': '#D97706',
                '--sem-yellow-bg': '#FEF3C7'
            })[name] || ''
        }),
        matchMedia: () => ({ matches: true })
    };

    try {
        const annualChart = createAnnualChart();
        annualChart.mount({
            id: 'ind-1',
            nombre: 'Indicador de prueba',
            sentido: 'Ascendente',
            lineaBase: 5000,
            unidad: 'Porcentaje',
            siglas: '%',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 5000 },
                { anio: 2024, programado: 8000, resultado: 7000 }
            ]
        }, 2024);

        assert.equal(chartConfig.type, 'bar');
        assert.equal(chartConfig.options.indexAxis, 'y');
        assert.deepEqual(chartConfig.data.labels, [
            'Resultado anterior',
            'Meta programada',
            'Resultado observado'
        ]);
        assert.deepEqual(chartConfig.data.datasets[0].data, [5000, 8000, 7000]);
        assert.deepEqual(chartConfig.data.datasets[0].backgroundColor, [
            '#F1F5F9',
            '#F2A17A',
            '#FEF3C7'
        ]);
        assert.deepEqual(chartConfig.data.datasets[0].borderColor, [
            '#64748B',
            '#E66023',
            '#D97706'
        ]);
        assert.equal(chartConfig.data.datasets[0].borderWidth, 2);
        assert.equal(chartConfig.options.layout.padding.right, 128);
        assert.equal(chartConfig.options.scales.x.title.font.size, 12);
        assert.equal(chartConfig.options.scales.x.ticks.font.size, 11);
        assert.equal(chartConfig.options.scales.y.ticks.font.size, 12);

        const labels = [];
        chartConfig.plugins[0].afterDatasetsDraw({
            ctx: {
                save() {},
                restore() {},
                fillText: (text, x, y) => labels.push([text, x, y])
            },
            chartArea: { right: 300 },
            getDatasetMeta: () => ({ data: [{ y: 20 }, { y: 60 }, { y: 100 }] })
        });
        assert.deepEqual(labels, [
            ['5,000 %', 312, 20],
            ['8,000 %', 312, 60],
            ['7,000 %', 312, 100]
        ]);

        annualChart.destroy();
        assert.equal(destroyed, true);
    } finally {
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
        if (originalWindow === undefined) delete globalThis.window;
        else globalThis.window = originalWindow;
    }
});

test('la leyenda histórica conserva el color de la línea de resultados', () => {
    const originalDocument = globalThis.document;
    const originalWindow = globalThis.window;
    const canvas = {};
    let chartConfig = null;

    class ChartMock {
        static defaults = {
            plugins: {
                legend: {
                    labels: {
                        generateLabels: () => [
                            { datasetIndex: 0, fillStyle: '#F2A17A', strokeStyle: '#E66023', lineWidth: 2 },
                            { datasetIndex: 1, fillStyle: '#64748B', strokeStyle: '#64748B', lineWidth: 2 }
                        ]
                    }
                }
            }
        };

        constructor(target, config) {
            assert.equal(target, canvas);
            chartConfig = config;
        }

        destroy() {}
    }

    globalThis.document = {
        getElementById: () => ({ querySelector: () => canvas })
    };
    globalThis.window = {
        Chart: ChartMock,
        getComputedStyle: () => ({
            getPropertyValue: name => ({
                '--theme-color': '#1A87BA',
                '--text-secondary': '#425464',
                '--border-light': '#F1F5F9',
                '--border': '#E2E8F0',
                '--chart-target': '#E66023',
                '--chart-target-soft': '#F2A17A',
                '--sem-gray': '#64748B'
            })[name] || ''
        }),
        matchMedia: () => ({ matches: true })
    };

    try {
        createHistoricChart().mount({
            id: 'ind-1',
            unidad: 'Porcentaje',
            siglas: '%',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 5 },
                { anio: 2024, programado: 8, resultado: 7 }
            ]
        });

        assert.deepEqual(chartConfig.data.datasets[1].pointBackgroundColor, ['#64748B', '#1A87BA']);

        const legendLabels = chartConfig.options.plugins.legend.labels.generateLabels({});
        assert.equal(legendLabels[0].fillStyle, '#F2A17A');
        assert.equal(legendLabels[0].strokeStyle, '#E66023');
        assert.equal(legendLabels[1].fillStyle, '#1A87BA');
        assert.equal(legendLabels[1].strokeStyle, '#1A87BA');
        assert.equal(legendLabels[1].lineWidth, 3);
    } finally {
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
        if (originalWindow === undefined) delete globalThis.window;
        else globalThis.window = originalWindow;
    }
});
