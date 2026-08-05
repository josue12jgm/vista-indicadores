import test from 'node:test';
import assert from 'node:assert/strict';
import {
    renderAnnualChart,
    renderAnnualKpis,
    renderHistoricChart,
    renderIndicatorsView
} from '../js/views/indicators.js';
import {
    renderHomeView,
    renderProgramPicker,
    renderProgramSelection,
    renderProgramsDirectory
} from '../js/views/programs.js';
import { renderMethodologyView } from '../js/views/methodology.js';
import { renderReportsView } from '../js/views/reports.js';

const program = {
    numero: 20,
    nombre: 'Programa de prueba',
    ejeGeneral: 'Eje general',
    indicadores: [{
        id: 'ind-1',
        nombre: 'Indicador de prueba',
        objetivoEspecifico: 'Objetivo <específico> de prueba',
        descripcion: 'Descripción del indicador',
        siglas: '%',
        lineaBase: 5,
        meta2027: 10,
        metaAnual: 8,
        resultadoAnual: 7,
        avanceMeta: '40.0',
        avanceProgramado: '87.5',
        sentido: 'Ascendente',
        semaforo: 'yellow',
        fichaTecnica: false,
        fichaUrl: null,
        dependencia: {
            nombre: 'Instituto de prueba',
            siglas: 'IP'
        },
        usuarioResponsable: 'Enlace <responsable>',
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
    assert.match(html, /Objetivo específico/);
    assert.match(html, /Objetivo &lt;específico&gt; de prueba/);
    assert.match(html, /Descripción del indicador/);
    assert.match(html, /Dependencia responsable/);
    assert.match(html, /Instituto de prueba \(IP\)/);
    assert.match(html, /Responsable del reporte/);
    assert.match(html, /Enlace &lt;responsable&gt;/);
    assert.match(html, /Último resultado reportado/);
    assert.match(html, /Avance hacia Meta 2027/);
    assert.match(html, /Fórmula del indicador/);
    assert.match(html, /data-section="metodologia"/);
    assert.match(html, /Consultar metodología/);
    assert.match(html, /class="methodology-entry-link" href="\?seccion=metodologia"/);
    assert.doesNotMatch(html, /methodology-entry-button/);
    assert.match(html, /class="action-button action-button--secondary action-button--themed btn-download-ficha"/);
    assert.match(html, /El indicador no cuenta con ficha técnica\./);
    assert.match(html, /role="alert" hidden/);
    assert.match(html, /data-action="close-missing-ficha-alert"/);
    assert.match(html, /aria-label="Cerrar alerta"[^>]*><span aria-hidden="true">×<\/span>/);
    assert.doesNotMatch(html, /Criterios de cálculo/);
    assert.ok(html.indexOf('Objetivo específico') < html.indexOf('Descripción'));
    assert.ok(html.indexOf('Dependencia responsable') < html.indexOf('Responsable del reporte'));
    assert.ok(html.indexOf('Responsable del reporte') < html.indexOf('Descargar ficha técnica'));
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
    assert.doesNotMatch(html, /annual-chart-direction/);
});

test('separa la línea base del resultado anual en tabla y KPI', () => {
    const baselineIndicator = {
        ...program.indicadores[0],
        lineaBase: 68.39,
        lineaBaseAnio: 2021,
        meta2027: null,
        metaAnual: null,
        resultadoAnual: null,
        avanceProgramado: null,
        avanceMeta: null,
        semaforo: 'gray',
        historico: [{
            anio: 2021,
            programado: null,
            resultado: 68.39,
            tipo: 'base'
        }]
    };
    const baselineProgram = { ...program, indicadores: [baselineIndicator] };
    const html = renderIndicatorsView({
        program: baselineProgram,
        pickerMarkup: '<select></select>',
        themeStyle: '--theme-color:#000',
        loadStatus: 'loaded',
        expandedIndicatorId: baselineIndicator.id,
        chartModes: { [baselineIndicator.id]: 'annual' },
        annualYears: {},
        animate: false
    });
    const kpis = renderAnnualKpis(baselineIndicator);

    assert.match(html, /period-chip">2021<\/span>\s*<strong[^>]*>68\.39<span class="ind-sigla"[^>]*>%<\/span>/);
    assert.match(kpis, /<span>Periodo<\/span>\s*<strong>—<\/strong>/);
    assert.match(kpis, /<span>Resultado observado<\/span>\s*<strong[^>]*>—<\/strong>/);
    assert.match(kpis, /<span>Cumplimiento anual<\/span>\s*<strong[^>]*>—<\/strong>/);
    assert.match(kpis, /<span>Estado<\/span>\s*<strong[^>]*>Sin dato<\/strong>/);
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

test('la vista de descargas representa ambos paquetes de forma independiente', () => {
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
    assert.match(html, /0 archivos disponibles/);
    assert.match(html, /data-type="fichas"\s+disabled/);
    assert.equal((html.match(/class="action-button action-button--primary btn-report-download"/g) || []).length, 2);
    assert.doesNotMatch(html, /data-section="metodologia"/);
});

test('la vista de descargas deshabilita ambos botones mientras prepara una descarga', () => {
    const html = renderReportsView({
        program,
        pickerMarkup: '<select></select>',
        themeStyle: '--theme-color:#000',
        indicatorLoadStatus: 'loaded',
        downloadActive: true,
        animate: false
    });

    assert.equal((html.match(/btn-report-download"[^>]*disabled/g) || []).length, 2);
});

test('la vista metodológica documenta ambos avances y diferencia sus direcciones', () => {
    const html = renderMethodologyView(false);

    assert.match(html, /Metodología técnica vigente/);
    assert.match(html, /Cumplimiento anual/);
    assert.match(html, /\(R \/ M\) × 100/);
    assert.match(html, /\[\(R - B\) \/ \(T - B\)\] × 100/);
    assert.equal((html.match(/methodology-formula-card is-ascending/g) || []).length, 2);
    assert.equal((html.match(/methodology-formula-card is-descending/g) || []).length, 2);
    assert.equal((html.match(/methodology-formula-card is-constant/g) || []).length, 2);
    assert.match(html, /Semáforo de cumplimiento anual/);
    assert.equal((html.match(/class="methodology-status status-/g) || []).length, 4);
    assert.doesNotMatch(html, /Volver a Indicadores|methodology-back/);
    assert.match(html, /id="methodology-heading" tabindex="-1"/);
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
    const downloads = renderProgramSelection([navigationProgram], 'descargas', false);

    assert.match(home, /data-action="select-rector"/);
    assert.match(home, /Eje rector/);
    assert.match(home, />1<\/span>\s*<span class="r-stat-label">Programas/);
    assert.match(home, />1<\/span>\s*<span class="r-stat-label">Indicadores/);
    assert.doesNotMatch(home, /card-performance|card-progress|>Avance</);
    assert.match(selection, /data-action="select-program-picker"/);
    assert.match(selection, /20\. Programa de prueba/);
    assert.match(downloads, /id="descargas-heading" tabindex="-1">Descargas<\/h2>/);
    assert.match(downloads, /data-section="descargas"/);
    assert.doesNotMatch(downloads, /Centro de descargas/);
});

test('los conteos sin indicadores reciben el estado visual vacío en todas las tarjetas', () => {
    const themeByRector = new Map([
        ['Eje rector', {
            bg: '#fff',
            color: '#000',
            light: '#eee',
            text: '#111'
        }]
    ]);
    const emptyProgram = {
        ...program,
        ejeRector: 'Eje rector',
        indicadores: []
    };
    const home = renderHomeView({
        programs: [emptyProgram],
        themeByRector,
        loadStatus: 'loaded',
        animate: false
    });
    const directory = renderProgramsDirectory({
        programs: [emptyProgram],
        themeByRector,
        state: {
            selectedRector: 'Eje rector',
            selectedGeneral: emptyProgram.ejeGeneral,
            selectedProgramId: emptyProgram.numero
        },
        loadStatus: 'loaded',
        animate: false
    });

    assert.equal((home.match(/class="r-stat is-zero"/g) || []).length, 1);
    assert.equal((directory.match(/class="r-stat is-zero"/g) || []).length, 2);
    assert.match(home, /class="r-stat is-zero">\s*<span class="r-stat-val">0<\/span>\s*<span class="r-stat-label">Indicadores/);
});

test('el conteo de indicadores queda vacío mientras carga y conserva el estado de error', () => {
    const themeByRector = new Map([
        ['Eje rector', { bg: '#fff', color: '#000', light: '#eee', text: '#111' }]
    ]);
    const navigationProgram = { ...program, ejeRector: 'Eje rector', indicadores: [] };
    const loading = renderHomeView({
        programs: [navigationProgram],
        themeByRector,
        loadStatus: 'loading',
        animate: false
    });
    const error = renderHomeView({
        programs: [navigationProgram],
        themeByRector,
        loadStatus: 'error',
        animate: false
    });

    assert.match(loading, /class="r-stat is-loading" aria-busy="true">\s*<span class="r-stat-val"><\/span>/);
    assert.doesNotMatch(loading, />\.\.\.<\/span>/);
    assert.match(error, /<span class="r-stat-val">N\/D<\/span>/);
    assert.doesNotMatch(error, /is-loading/);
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
    assert.match(html, /class="action-button action-button--secondary action-button--block-mobile directory-reset-button"/);
    assert.match(html, /Mostrar todos los Ejes Generales/);
    assert.match(html, /id="programs-directory-heading" tabindex="-1">Rector seleccionado<\/h2>/);
    assert.match(html, /General abierto/);
    assert.match(html, /General hermano/);
    assert.match(html, /data-id="20"[^>]*aria-current="true"/);
    assert.equal((html.match(/card-programa is-selected/g) || []).length, 1);
    assert.equal((html.match(/class="card-performance"/g) || []).length, 1);
    assert.match(html, /40\.0%/);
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
    assert.equal((html.match(/class="r-stat-label">Programas/g) || []).length, 2);
    assert.equal((html.match(/class="r-stat-label">Indicadores/g) || []).length, 2);
    assert.doesNotMatch(html, /card-performance|card-progress|>Avance</);
});
