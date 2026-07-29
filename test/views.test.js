import test from 'node:test';
import assert from 'node:assert/strict';
import {
    renderAnnualChart,
    renderHistoricChart,
    renderIndicatorsView
} from '../js/views/indicators.js';
import {
    renderHomeView,
    renderProgramPicker,
    renderProgramSelection,
    renderProgramsDirectory
} from '../js/views/programs.js';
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
        dependencia: {
            nombre: 'Instituto de prueba',
            siglas: 'IP'
        },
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
    assert.match(html, /Dependencia responsable/);
    assert.match(html, /Instituto de prueba \(IP\)/);
    assert.ok(html.indexOf('Dependencia responsable') < html.indexOf('Descargar ficha técnica'));
    assert.match(html, /aria-pressed="true">Anual/);
    assert.match(html, /data-annual-chart="ind-1"/);
    assert.match(html, /resultado anterior/i);
    assert.doesNotMatch(html, /class="annual-metrics"/);
    assert.doesNotMatch(html, /target-rail/);
    assert.equal((html.match(/data-action="annual-year"/g) || []).length, 2);
    assert.equal((html.match(/value="2024" selected/g) || []).length, 2);
});

test('la gráfica histórica incluye el nombre del indicador en su título', () => {
    const html = renderHistoricChart(program.indicadores[0]);

    assert.match(html, /Serie histórica - Indicador de prueba/);
    assert.match(html, /aria-label="Serie histórica - Indicador de prueba:/);
});

test('la comparación anual incluye el nombre del indicador en su título', () => {
    const html = renderAnnualChart(program.indicadores[0], 2024);

    assert.match(html, /Comparación anual - Indicador de prueba/);
    assert.match(html, /aria-label="Comparación anual - Indicador de prueba:/);
});

test('la interfaz separa miles sin aplicar agrupación a los años', () => {
    const largeIndicator = {
        ...program.indicadores[0],
        siglas: 'mdp',
        lineaBase: 146911,
        meta2027: 220000,
        metaAnual: 208000,
        resultadoAnual: 208559,
        historico: [
            { anio: 2021, tipo: 'base', resultado: 146911 },
            { anio: 2024, programado: 208000, resultado: 208559 }
        ]
    };
    const largeProgram = { ...program, indicadores: [largeIndicator] };
    const html = renderIndicatorsView({
        program: largeProgram,
        pickerMarkup: '<select></select>',
        themeStyle: '--theme-color:#000',
        loadStatus: 'loaded',
        expandedIndicatorId: 'ind-1',
        chartModes: { 'ind-1': 'annual' },
        annualYears: { 'ind-1': 2024 },
        animate: false
    });

    assert.match(html, /146,911 mdp/);
    assert.match(html, /208,000 mdp/);
    assert.match(html, /208,559/);
    assert.match(html, /value="2024" selected/);
    assert.doesNotMatch(html, /2,024/);
});

test('la ficha muestra una dependencia no especificada cuando la API entrega null', () => {
    const programWithoutDependency = {
        ...program,
        indicadores: [{ ...program.indicadores[0], dependencia: null }]
    };
    const html = renderIndicatorsView({
        program: programWithoutDependency,
        pickerMarkup: '<select></select>',
        themeStyle: '--theme-color:#000',
        loadStatus: 'loaded',
        expandedIndicatorId: 'ind-1',
        chartModes: {},
        annualYears: {},
        animate: false
    });

    assert.match(html, /Dependencia responsable/);
    assert.match(html, /No especificada/);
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

test('el selector limita sus opciones y representa un programa vacío abierto desde el directorio', () => {
    const availableProgram = { ...program, ejeRector: 'Eje rector' };
    const emptyProgram = {
        ...availableProgram,
        numero: 21,
        nombre: 'Programa sin datos',
        indicadores: []
    };
    const html = renderProgramPicker(
        [availableProgram],
        'indicadores',
        emptyProgram.numero,
        '',
        emptyProgram
    );

    assert.match(html, /value="" selected disabled/);
    assert.match(html, /21\. Programa sin datos \(sin indicadores\)/);
    assert.match(html, /<option value="20"/);
    assert.doesNotMatch(html, /<option value="21"/);
});

test('el directorio abre y marca el programa seleccionado dentro de su Eje General', () => {
    const themeByRector = new Map([
        ['Rector seleccionado', {
            bg: '#123456',
            color: '#123456',
            light: '#eef4f8',
            text: '#111'
        }]
    ]);
    const programs = [
        { ...program, ejeRector: 'Rector seleccionado', ejeGeneral: 'General abierto' },
        { ...program, numero: 21, nombre: 'Programa hermano', ejeRector: 'Rector seleccionado', ejeGeneral: 'General hermano' }
    ];
    const html = renderProgramsDirectory({
        programs,
        themeByRector,
        state: {
            selectedRector: 'Rector seleccionado',
            selectedGeneral: 'General abierto',
            selectedProgramId: 20
        },
        loadStatus: 'loaded',
        animate: false
    });

    assert.match(html, /data-action="show-all-generals"/);
    assert.match(html, /Mostrar todos los Ejes Generales/);
    assert.match(html, /id="programs-directory-heading" tabindex="-1">Rector seleccionado<\/h2>/);
    assert.match(html, /General abierto/);
    assert.match(html, /General hermano/);
    assert.match(html, /data-id="20"[^>]*aria-current="true"/);
    assert.equal((html.match(/card-programa is-selected/g) || []).length, 1);
    assert.match(html, /aria-expanded="true"/);
});

test('el directorio completo omite el botón para mostrar todos', () => {
    const themeByRector = new Map([
        ['Rector 1', { bg: '#111', color: '#111', light: '#eee', text: '#111' }],
        ['Rector 2', { bg: '#222', color: '#222', light: '#eee', text: '#111' }]
    ]);
    const programs = [
        { ...program, ejeRector: 'Rector 1', ejeGeneral: 'General 1' },
        { ...program, numero: 21, ejeRector: 'Rector 2', ejeGeneral: 'General 2' }
    ];
    const html = renderProgramsDirectory({
        programs,
        themeByRector,
        state: { selectedRector: null, selectedGeneral: null, selectedProgramId: 20 },
        loadStatus: 'loaded',
        animate: false
    });

    assert.doesNotMatch(html, /data-action="show-all-generals"/);
    assert.match(html, /id="programs-directory-heading" tabindex="-1">Explora por Eje General<\/h2>/);
    assert.equal((html.match(/data-rector-group=/g) || []).length, 2);
    assert.doesNotMatch(html, /inline-program-panel/);
});
