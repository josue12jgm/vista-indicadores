import test from 'node:test';
import assert from 'node:assert/strict';
import {
    annualSelection,
    renderAnnualKpis,
    renderHistoricChart,
    renderIndicatorsView
} from '../js/views/indicators.js';
import { renderLandingView } from '../js/views/home.js';
import {
    renderDirectProgramsView,
    renderHomeView,
    renderProgramPicker,
    renderProgramSelection,
    renderProgramsDirectory
} from '../js/views/programs.js';
import { renderMethodologyView } from '../js/views/methodology.js';
import { renderReportsView } from '../js/views/reports.js';

const program = {
    id: 20,
    tipo: 'sectoriales',
    key: 'sectoriales:20',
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

test('la portada presenta los cuatro accesos y el propósito institucional', () => {
    const html = renderLandingView(false);

    assert.match(html, /Seguimiento y evaluación del desarrollo estatal/);
    assert.match(html, /Nayarit · 2021–2027/);
    assert.match(html, /Consulta de indicadores/);
    assert.equal((html.match(/class="home-program-directory"/g) || []).length, 1);
    assert.equal((html.match(/data-action="select-program-type"/g) || []).length, 4);
    assert.match(html, /href="\/sectoriales"/);
    assert.match(html, /href="\/regionales"/);
    assert.match(html, /href="\/especiales"/);
    assert.match(html, /href="\/institucionales"/);
    assert.match(html, /Evolución histórica/);
    assert.match(html, /Avance de metas/);
    assert.match(html, /Descarga de información/);
    assert.match(html, /home-capabilities-copy[\s\S]*href="\/metodologia"[\s\S]*Ver metodología/);
    assert.doesNotMatch(html, /home-product-window|Consultar indicadores|Consultar programas sectoriales/);
    assert.doesNotMatch(html, /Próximamente|upcoming-label/);
});

test('los tipos sin fuente de datos muestran un estado vacío específico', () => {
    const html = renderDirectProgramsView({
        programs: [],
        programType: 'regionales',
        loadStatus: 'loaded',
        animate: false
    });

    assert.match(html, /Programas regionales/);
    assert.match(html, /fuente oficial aún no publica programas regionales/);
    assert.match(html, /Próximamente/);
    assert.doesNotMatch(html, /material-symbols|data-action="select-program"/);
});

test('la vista de indicadores incorpora siglas y estado de ficha sin acceder al DOM', () => {
    const html = renderIndicatorsView({
        program,
        pickerMarkup: '<select></select>',
        themeStyle: '--theme-color:#000',
        loadStatus: 'loaded',
        expandedIndicatorId: 'ind-1',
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
    assert.match(html, /data-history-chart="ind-1"/);
    assert.doesNotMatch(html, /data-annual-chart|data-action="chart-mode"|chart-toolbar/);
    assert.doesNotMatch(html, /class="annual-metrics"/);
    assert.doesNotMatch(html, /target-rail/);
    assert.equal((html.match(/data-action="annual-year"/g) || []).length, 1);
    assert.equal((html.match(/value="2024" selected/g) || []).length, 1);
});

test('la gráfica histórica incluye el nombre del indicador en su título', () => {
    const html = renderHistoricChart(program.indicadores[0]);

    assert.match(html, /Serie histórica - Indicador de prueba/);
    assert.match(html, /aria-label="Serie histórica - Indicador de prueba:/);
    assert.match(html, /<caption>Datos de la serie histórica de Indicador de prueba<\/caption>/);
    assert.match(html, /<div class="sr-only">\s*<table>/);
    assert.doesNotMatch(html, /<table class="sr-only">/);
    assert.match(html, /data-action="download-history-csv"/);
});

test('la fila permite abrir el detalle desde cualquier celda y conserva el botón accesible', () => {
    const html = renderIndicatorsView({ program, loadStatus: 'loaded', pickerMarkup: '', themeStyle: '' });

    assert.match(html, /<tr class="ind-row " id="row-ind-1" data-action="toggle-ficha" data-id="ind-1">/);
    assert.match(html, /<button type="button" class="indicator-row-toggle" data-action="toggle-ficha"\s+data-id="ind-1" aria-expanded="false"/);
    assert.match(html, /class="table-wrap" role="region" aria-label="Tabla de indicadores" tabindex="0"/);
    assert.doesNotMatch(html, /role="button"|data-history-chart/);
});

test('la tabla oculta la fecha de reporte sin perder el último año ni su valor', () => {
    const indicator = {
        ...program.indicadores[0],
        historico: [
            { anio: 2021, resultado: 5, tipo: 'base', fechaReporte: '2026-07-18' },
            { anio: 2024, programado: 8, resultado: 7, fechaReporte: '2026-07-20' }
        ]
    };
    const html = renderIndicatorsView({
        program: { ...program, indicadores: [indicator] },
        loadStatus: 'loaded',
        expandedIndicatorId: indicator.id,
        pickerMarkup: '',
        themeStyle: ''
    });

    assert.match(html, /period-chip">2024<\/span>/);
    assert.match(html, /<strong[^>]*>7<span class="ind-sigla"/);
    assert.doesNotMatch(html, /report-date|Reporte:|2026-07-18|2026-07-20/);
    assert.equal(indicator.historico[1].fechaReporte, '2026-07-20');
});

test('la histórica maneja datos vacíos sin crear un canvas', () => {
    const html = renderHistoricChart({ ...program.indicadores[0], historico: [] });

    assert.match(html, /Sin histórico disponible/);
    assert.doesNotMatch(html, /<canvas/);
});

test('el resumen por periodo conserva sus valores y excluye ejercicios sin resultado', () => {
    const indicator = {
        ...program.indicadores[0],
        lineaBase: 5,
        historico: [
            { anio: 2021, resultado: 5, tipo: 'base' },
            { anio: 2022, programado: 8, resultado: 7 },
            { anio: 2023, programado: 10, resultado: null },
            { anio: 2024, programado: 12, resultado: 11 }
        ]
    };

    const selection = annualSelection(indicator, 2022);
    assert.equal(selection.point.resultado, 7);
    assert.equal(selection.progress, 87.5);
    assert.equal(selection.status, 'yellow');
    assert.deepEqual(selection.rows.map(point => point.anio), [2022, 2024]);
    assert.equal(annualSelection(indicator).point.anio, 2024);
    const kpis = renderAnnualKpis(indicator, 2022);
    assert.match(kpis, /value="2022" selected/);
    assert.match(kpis, /87\.5%/);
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
        annualYears: {},
        animate: false
    });
    const kpis = renderAnnualKpis(baselineIndicator);

    assert.match(html, /period-chip">—<\/span>\s*<strong[^>]*>—<\/strong>/);
    assert.match(kpis, /<span>Periodo<\/span>\s*<strong>—<\/strong>/);
    assert.match(kpis, /<span>Resultado observado<\/span>\s*<strong[^>]*>—<\/strong>/);
    assert.match(kpis, /<span>Cumplimiento anual<\/span>\s*<strong[^>]*>—<\/strong>/);
    assert.match(kpis, /<span>Estado<\/span>\s*<strong[^>]*>Sin dato<\/strong>/);
    assert.doesNotMatch(html, /role="button"/);
    assert.match(html, /class="indicator-row-toggle"/);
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
        annualYears: {},
        animate: false
    });

    assert.match(html, /Dependencia responsable/);
    assert.match(html, /No especificada/);
});

test('el error de indicadores conserva el motivo y ofrece reintento', () => {
    const html = renderIndicatorsView({
        program: { ...program, indicadores: [] },
        pickerMarkup: '',
        themeStyle: '',
        loadStatus: 'error',
        errorMessage: 'Servicio <temporalmente> no disponible',
        expandedIndicatorId: null,
        annualYears: {},
        animate: false
    });

    assert.match(html, /Servicio &lt;temporalmente&gt; no disponible/);
    assert.match(html, /data-action="retry-indicators">Reintentar/);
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

test('la vista de descargas diferencia carga y error de una ausencia real', () => {
    const loading = renderReportsView({
        program,
        pickerMarkup: '',
        themeStyle: '',
        indicatorLoadStatus: 'loading',
        downloadActive: false,
        animate: false
    });
    const error = renderReportsView({
        program,
        pickerMarkup: '',
        themeStyle: '',
        indicatorLoadStatus: 'error',
        downloadActive: false,
        animate: false
    });

    assert.match(loading, /Consultando archivos disponibles/);
    assert.match(error, /No fue posible consultar los archivos/);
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
    assert.doesNotMatch(home, /id="home-programs"|program-list-item/);
    assert.match(home, /Eje rector/);
    assert.match(home, />1<\/span>\s*<span class="r-stat-label">Programas/);
    assert.match(home, />1<\/span>\s*<span class="r-stat-label">Indicadores/);
    assert.doesNotMatch(home, /card-performance|card-progress|>Avance</);
    assert.match(selection, /data-action="select-program-picker"/);
    assert.match(selection, /20\. Programa de prueba/);
    assert.match(downloads, /id="descargas-heading" tabindex="-1">Descargas<\/h1>/);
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
    assert.equal((directory.match(/class="r-stat is-zero"/g) || []).length, 1);
    assert.match(home, /class="r-stat is-zero">\s*<span class="r-stat-val">0<\/span>\s*<span class="r-stat-label">Indicadores/);
    assert.match(directory, /class="r-stat is-zero">\s*<span class="r-stat-val">0<\/span>\s*<span class="r-stat-label">Indicadores/);
    assert.match(directory, /class="card-programa card-programa--grid is-disabled" disabled aria-disabled="true"/);
    assert.match(directory, /<span class="prog-empty">Sin indicadores<\/span>/);
    assert.doesNotMatch(directory, /data-action="select-program" data-id="20"/);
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

test('usa el conteo del catálogo antes de cargar el detalle del programa', () => {
    const themeByRector = new Map([
        ['Eje rector', { bg: '#fff', color: '#000', light: '#eee', text: '#111' }]
    ]);
    const catalogProgram = {
        ...program,
        ejeRector: 'Eje rector',
        numeroIndicadores: 3,
        indicadores: [],
        indicatorsLoaded: false
    };
    const directory = renderProgramsDirectory({
        programs: [catalogProgram],
        themeByRector,
        state: {
            selectedRector: 'Eje rector',
            selectedGeneral: catalogProgram.ejeGeneral,
            selectedProgramId: null
        },
        loadStatus: 'loaded',
        animate: false
    });

    assert.match(directory, /<span class="r-stat-val">3<\/span>\s*<span class="r-stat-label">Indicadores/);
    assert.match(directory, /data-action="select-program" data-id="20"/);
    assert.doesNotMatch(directory, /card-programa--grid is-disabled/);
});

test('el selector limita sus opciones y representa un programa vacío abierto desde el directorio', () => {
    const availableProgram = { ...program, ejeRector: 'Eje rector' };
    const emptyProgram = {
        ...availableProgram,
        id: 21,
        key: 'sectoriales:21',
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
    assert.match(html, /<option value="sectoriales:20"/);
    assert.doesNotMatch(html, /<option value="21"/);
});

test('el directorio marca el programa seleccionado y muestra un panel por Eje General', () => {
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
        { ...program, id: 21, key: 'sectoriales:21', numero: 21, nombre: 'Programa hermano', ejeRector: 'Rector seleccionado', ejeGeneral: 'General hermano' }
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

    assert.doesNotMatch(html, /data-action="show-all-generals"/);
    assert.match(html, /id="programs-directory-heading" tabindex="-1">Rector seleccionado<\/h2>/);
    assert.match(html, /role="tablist"/);
    assert.match(html, /aria-selected="true"[^>]*data-general="General abierto"|data-general="General abierto"[^>]*aria-selected="true"|id="general-tab-0-0"[^>]*aria-selected="true"/);
    assert.match(html, /data-general="General hermano"/);
    assert.match(html, /data-id="20"[^>]*aria-current="true"/);
    assert.equal((html.match(/card-programa--grid is-selected/g) || []).length, 1);
    assert.match(html, /class="program-grid"/);
    assert.doesNotMatch(html, /card-performance|card-progress/);
    assert.doesNotMatch(html, /data-id="21"/);
    assert.doesNotMatch(html, /aria-expanded|data-action="select-general"/);
    assert.match(html, /role="tabpanel"[^>]*data-general="General abierto"|data-general="General abierto"[^>]*role="tabpanel"/);
});

test('el directorio completo omite el botón para mostrar todos', () => {
    const themeByRector = new Map([
        ['Rector 1', { bg: '#111', color: '#111', light: '#eee', text: '#111' }],
        ['Rector 2', { bg: '#222', color: '#222', light: '#eee', text: '#111' }]
    ]);
    const programs = [
        { ...program, ejeRector: 'Rector 1', ejeGeneral: 'General 1' },
        { ...program, id: 21, key: 'sectoriales:21', numero: 21, ejeRector: 'Rector 2', ejeGeneral: 'General 2' }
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
    assert.equal((html.match(/class="general-program-group"/g) || []).length, 2);
    assert.equal((html.match(/class="r-stat-label">Programas/g) || []).length, 2);
    assert.equal((html.match(/class="r-stat-label">Indicadores/g) || []).length, 4);
    assert.doesNotMatch(html, /card-performance|card-progress|>Avance</);
});

test('con eje rector activo se muestran tabs de Eje General y un solo panel de programas', () => {
    const programs = [
        { ...program, ejeRector: 'Rector', ejeGeneral: 'Educación' },
        { ...program, id: 21, key: 'sectoriales:21', numero: 21, nombre: 'Programa de salud', ejeRector: 'Rector', ejeGeneral: 'Salud' },
        { ...program, id: 22, key: 'sectoriales:22', numero: 22, nombre: 'Programa de cultura', ejeRector: 'Rector', ejeGeneral: 'Cultura' }
    ];
    const html = renderProgramsDirectory({
        programs,
        themeByRector: new Map(),
        state: {
            selectedRector: 'Rector',
            selectedGeneral: null
        },
        loadStatus: 'loaded',
        animate: false
    });
    const tabs = html.match(/role="tab"/g) || [];
    const panels = html.split('role="tabpanel"').slice(1);

    assert.equal(tabs.length, 3);
    assert.equal(panels.length, 1);
    assert.match(html, /aria-selected="true"/);
    assert.match(html, /data-general="Educación"/);
    assert.match(html, /data-general="Salud"/);
    assert.match(html, /data-general="Cultura"/);
    assert.match(html, /<h3 id="general-heading-0-0">Programas de Educación<\/h3>/);
    assert.match(html, /data-id="20"/);
    assert.doesNotMatch(html, /data-id="21"|data-id="22"/);
    assert.match(html, /class="program-grid"/);
    assert.doesNotMatch(html, /program-explorer|general-selector|aria-expanded|prog-number/);
    assert.doesNotMatch(html, /data-action="select-general"/);
});

test('el primer Eje General queda activo cuando aún no hay selección y se puede cambiar de tab', () => {
    const programs = [
        { ...program, ejeRector: 'Rector', ejeGeneral: 'Primero' },
        { ...program, id: 21, key: 'sectoriales:21', numero: 21, nombre: 'Segundo', ejeRector: 'Rector', ejeGeneral: 'Segundo' }
    ];
    const fallback = renderProgramsDirectory({
        programs,
        themeByRector: new Map(),
        state: { selectedRector: 'Rector', selectedGeneral: null },
        loadStatus: 'loaded',
        animate: false
    });
    const switched = renderProgramsDirectory({
        programs,
        themeByRector: new Map(),
        state: { selectedRector: 'Rector', selectedGeneral: 'Segundo' },
        loadStatus: 'loaded',
        animate: false
    });

    assert.match(fallback, /id="general-tab-0-0"[^>]*aria-selected="true"/);
    assert.match(fallback, /data-general="Primero"/);
    assert.match(switched, /id="general-tab-0-1"[^>]*aria-selected="true"/);
    assert.match(switched, /data-id="21"/);
    assert.doesNotMatch(switched, /data-id="20"/);
    assert.match(switched, /Programas de Segundo/);
});

test('Sectoriales integra el selector de ejes rectores y el panel de tabs de programas', () => {
    const programs = [
        { ...program, ejeRector: 'Rector seleccionado', ejeGeneral: 'Educación' },
        { ...program, id: 21, key: 'sectoriales:21', numero: 21, nombre: 'Programa de salud', ejeRector: 'Rector seleccionado', ejeGeneral: 'Salud' },
        { ...program, id: 22, key: 'sectoriales:22', numero: 22, nombre: 'Programa de otro rector', ejeRector: 'Otro rector', ejeGeneral: 'Otro eje' }
    ];
    const html = renderHomeView({
        programs,
        themeByRector: new Map(),
        state: {
            selectedRector: 'Rector seleccionado',
            selectedGeneral: null
        },
        loadStatus: 'loaded',
        animate: false
    });

    assert.equal((html.match(/data-action="select-rector"/g) || []).length, 2);
    assert.match(html, /aria-expanded="true" aria-controls="home-programs"/);
    assert.match(html, /class="rector-selection-bar"/);
    assert.match(html, /data-action="change-rector">Cambiar eje/);
    assert.match(html, /id="home-programs"/);
    assert.equal((html.match(/role="tab"/g) || []).length, 2);
    assert.match(html, /class="program-grid"/);
    assert.match(html, /data-id="20"/);
    assert.doesNotMatch(html, /Programa de otro rector|data-section="programas"|card-performance/);
    assert.doesNotMatch(html, /rector-selected-mark|data-id="21"/);
    assert.doesNotMatch(html, /data-action="select-general"/);
});
