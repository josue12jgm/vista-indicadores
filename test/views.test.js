import test from 'node:test';
import assert from 'node:assert/strict';
import { renderIndicatorsView } from '../js/views/indicators.js';
import { renderHomeView, renderProgramSelection } from '../js/views/programs.js';
import { renderReportsView } from '../js/views/reports.js';

const program = {
    numero: 20,
    nombre: 'Programa de prueba',
    ejeGeneral: 'Eje general',
    indicadores: [{
        id: 'ind-1',
        nombre: 'Indicador de prueba',
        siglas: '%',
        lineaBase: 5,
        meta2027: 10,
        metaAnual: 8,
        resultadoAnual: 7,
        avanceMeta: '40.0',
        avanceProgramado: '87.5',
        sentido: 'Ascendente',
        semaforo: 'yellow',
        historico: [
            { anio: 2021, tipo: 'base', resultado: 5 },
            { anio: 2024, programado: 8, resultado: 7 }
        ]
    }]
};

test('la vista de indicadores incorpora siglas y estado de ficha sin acceder al DOM', () => {
    const html = renderIndicatorsView({
        program,
        pickerMarkup: '<select></select>',
        themeStyle: '--theme-color:#000',
        loadStatus: 'loaded',
        expandedIndicatorId: 'ind-1',
        chartModes: { 'ind-1': 'annual' },
        annualYears: { 'ind-1': 2024 },
        animate: false
    });

    assert.match(html, /Meta programada/);
    assert.match(html, />8 %</);
    assert.match(html, /Resultado observado/);
    assert.match(html, />7 %</);
    assert.match(html, /Línea base/);
    assert.match(html, />5 %</);
    assert.match(html, /aria-pressed="true">Anual/);
    assert.equal((html.match(/data-action="annual-year"/g) || []).length, 2);
    assert.equal((html.match(/value="2024" selected/g) || []).length, 2);
});

test('la vista de reportes representa ambos paquetes de forma independiente', () => {
    const html = renderReportsView({
        program,
        pickerMarkup: '<select></select>',
        themeStyle: '--theme-color:#000',
        indicatorLoadStatus: 'loaded',
        downloadActive: false,
        animate: false
    });

    assert.match(html, /data-type="fichas"/);
    assert.match(html, /data-type="csv"/);
    assert.match(html, /Descargar paquete de fichas/);
    assert.match(html, /Descargar paquete CSV/);
});

test('las vistas de navegación reciben datos y devuelven marcado autocontenido', () => {
    const themeByRector = new Map([
        ['Eje rector', {
            bg: '#fff',
            color: '#000',
            light: '#eee',
            text: '#111'
        }]
    ]);
    const navigationProgram = { ...program, ejeRector: 'Eje rector' };
    const home = renderHomeView({
        programs: [navigationProgram],
        themeByRector,
        loadStatus: 'loaded',
        animate: false
    });
    const selection = renderProgramSelection([navigationProgram], 'indicadores', false);

    assert.match(home, /data-action="select-rector"/);
    assert.match(home, /Eje rector/);
    assert.match(selection, /data-action="select-program-picker"/);
    assert.match(selection, /20\. Programa de prueba/);
});
