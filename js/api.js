import { applyIndicatorMetrics } from './utils/indicatorMetrics.js';
import {
    DEFAULT_PROGRAM_TYPE,
    createProgramKey,
    getProgramType,
    normalizeEjeRector
} from './catalog.js';

const REQUIRED_PROGRAM_NUMBERS = Array.from({ length: 40 }, (_, index) => index + 1);

function requiredString(value, field) {
    if (typeof value !== 'string' || !value.trim()) {
        throw new TypeError(`El campo ${field} no es válido`);
    }
    return value.trim();
}

function nullableString(value, field) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string' || !value.trim()) {
        throw new TypeError(`El campo ${field} no es válido`);
    }
    return value.trim();
}

function nullableNumber(value, field) {
    if (value === null || value === undefined || value === '') return null;

    const number = Number(value);
    if (!Number.isFinite(number)) throw new TypeError(`El campo ${field} no es numérico`);
    return number;
}

function responseList(payload, resource) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Array.isArray(payload.data)) {
        throw new TypeError(`La API no devolvió una lista de ${resource}`);
    }
    return payload.data;
}

function normalizeYear(value, field) {
    const year = Number(value);
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
        throw new RangeError(`El campo ${field} no es un año válido`);
    }
    return year;
}

function normalizeReportPoint(point, indicatorId, index, type = null) {
    if (!point || typeof point !== 'object' || Array.isArray(point)) {
        throw new TypeError(`Los resultados del indicador ${indicatorId} contienen un registro inválido`);
    }

    const field = type === 'base' ? 'linea_base' : `resultados[${index}]`;
    return {
        anio: normalizeYear(point.anio, `indicador ${indicatorId}.${field}.anio`),
        programado: nullableNumber(
            point.valor_programado,
            `indicador ${indicatorId}.${field}.valor_programado`
        ),
        resultado: nullableNumber(
            point.valor_reportado,
            `indicador ${indicatorId}.${field}.valor_reportado`
        ),
        fechaReporte: nullableString(
            point.fecha_reporte,
            `indicador ${indicatorId}.${field}.fecha_reporte`
        ),
        ...(type ? { tipo: type } : {})
    };
}

function normalizeDependency(dependency, indicatorId) {
    if (dependency === null || dependency === undefined) return null;
    if (typeof dependency !== 'object' || Array.isArray(dependency)) {
        throw new TypeError(`La dependencia del indicador ${indicatorId} no es válida`);
    }

    return {
        nombre: requiredString(dependency.nombre, `indicador ${indicatorId}.dependencia.nombre`),
        siglas: nullableString(dependency.siglas, `indicador ${indicatorId}.dependencia.siglas`)
    };
}

function normalizeMeasure(measure, indicatorId) {
    if (!measure || typeof measure !== 'object' || Array.isArray(measure)) {
        throw new TypeError(`La medida del indicador ${indicatorId} no es válida`);
    }

    return {
        unidad: requiredString(measure.unidad, `indicador ${indicatorId}.medida.unidad`),
        siglas: nullableString(measure.siglas, `indicador ${indicatorId}.medida.siglas`)
    };
}

function normalizeSense(value, indicatorId) {
    const sense = requiredString(value, `indicador ${indicatorId}.tendencia_esperada`);
    if (!['Ascendente', 'Descendente', 'Constante'].includes(sense)) {
        throw new TypeError(`La tendencia del indicador ${indicatorId} no es válida`);
    }
    return sense;
}

function normalizeIndicator(indicator, programNumber) {
    if (!indicator || typeof indicator !== 'object' || Array.isArray(indicator)) {
        throw new TypeError('La API devolvió un indicador inválido');
    }

    const rawId = indicator.id;
    if ((typeof rawId !== 'number' && typeof rawId !== 'string') || String(rawId).trim() === '') {
        throw new TypeError('El campo indicador.id no es válido');
    }
    const id = String(rawId).trim();
    const measure = normalizeMeasure(indicator.medida, id);
    const baseline = indicator.linea_base === null || indicator.linea_base === undefined
        ? null
        : normalizeReportPoint(indicator.linea_base, id, 0, 'base');

    if (!Array.isArray(indicator.resultados)) {
        throw new TypeError(`Los resultados del indicador ${id} no son válidos`);
    }

    const results = indicator.resultados.map((point, index) => (
        normalizeReportPoint(point, id, index)
    ));
    const history = baseline ? [baseline, ...results] : results;
    const years = new Set();
    for (const point of history) {
        if (years.has(point.anio)) {
            throw new RangeError(`El histórico del indicador ${id} repite el año ${point.anio}`);
        }
        years.add(point.anio);
    }
    history.sort((a, b) => a.anio - b.anio);

    const fichaUrl = nullableString(indicator.ficha_reporte, `indicador ${id}.ficha_reporte`);
    const target2027 = results.find(point => point.anio === 2027)?.programado ?? null;
    const normalized = {
        id,
        programaNumero: programNumber,
        nombre: requiredString(indicator.nombre, `indicador ${id}.nombre`),
        objetivoEspecifico: requiredString(
            indicator.objetivo_especifico,
            `indicador ${id}.objetivo_especifico`
        ),
        descripcion: nullableString(indicator.descripcion, `indicador ${id}.descripcion`),
        sentido: normalizeSense(indicator.tendencia_esperada, id),
        formula: nullableString(indicator.formula, `indicador ${id}.formula`),
        unidad: measure.unidad,
        siglas: measure.siglas,
        dependencia: normalizeDependency(indicator.dependencia, id),
        usuarioResponsable: requiredString(
            indicator.usuario_responsable,
            `indicador ${id}.usuario_responsable`
        ),
        lineaBase: baseline?.resultado ?? null,
        lineaBaseAnio: baseline?.anio ?? null,
        meta2027: target2027,
        fichaTecnica: fichaUrl !== null,
        fichaUrl,
        historico: history
    };

    return applyIndicatorMetrics(normalized);
}

export function normalizeProgramsData(payload, programType = DEFAULT_PROGRAM_TYPE) {
    const type = getProgramType(programType);
    if (!type) throw new TypeError('El tipo de programa no es válido');

    const data = responseList(payload, 'programas');
    const programNumbers = new Set();

    return data.map(program => {
        if (!program || typeof program !== 'object' || Array.isArray(program)) {
            throw new TypeError('La API devolvió un programa inválido');
        }

        const number = Number(program.numero);
        const indicatorCount = Number(program.numero_indicadores);
        if (!Number.isInteger(number) || number <= 0 || programNumbers.has(number)) {
            throw new TypeError(`El número de programa ${program.numero} no es válido o está repetido`);
        }
        if (!Number.isInteger(indicatorCount) || indicatorCount < 0) {
            throw new TypeError(`El número de indicadores del programa ${number} no es válido`);
        }
        const rector = type.hierarchical
            ? requiredString(program.eje_rector, `programa ${number}.eje_rector`)
            : nullableString(program.eje_rector, `programa ${number}.eje_rector`);
        const general = type.hierarchical
            ? requiredString(program.eje_general, `programa ${number}.eje_general`)
            : nullableString(program.eje_general, `programa ${number}.eje_general`);
        programNumbers.add(number);

        return {
            id: program.id ?? number,
            tipo: type.id,
            key: createProgramKey(type.id, program.id ?? number),
            numero: number,
            nombre: requiredString(program.nombre, `programa ${number}.nombre`),
            ejeRector: rector ? normalizeEjeRector(rector) : null,
            ejeGeneral: general,
            numeroIndicadores: indicatorCount,
            indicadores: []
        };
    });
}

export function normalizeIndicatorsData(payload, programNumber) {
    const number = Number(programNumber);
    if (!Number.isInteger(number) || number <= 0) {
        throw new TypeError('El número de programa no es válido');
    }

    const indicatorIds = new Set();
    return responseList(payload, 'indicadores').map(indicator => {
        const normalized = normalizeIndicator(indicator, number);
        if (indicatorIds.has(normalized.id)) {
            throw new TypeError(`El indicador ${normalized.id} está repetido`);
        }
        indicatorIds.add(normalized.id);
        return normalized;
    });
}

export function mergeCatalogWithPrograms(catalog, apiPrograms) {
    if (!Array.isArray(catalog) || !Array.isArray(apiPrograms)) {
        throw new TypeError('El catálogo o los programas de la API no son válidos');
    }

    const catalogNumbers = new Set(catalog.map(program => program.numero));
    const apiProgramsByNumber = new Map();

    for (const program of apiPrograms) {
        if (!catalogNumbers.has(program.numero)) {
            throw new RangeError(`El programa ${program.numero} de la API no existe en el catálogo`);
        }
        if (apiProgramsByNumber.has(program.numero)) {
            throw new TypeError(`El programa ${program.numero} está repetido`);
        }
        apiProgramsByNumber.set(program.numero, program);
    }

    return catalog.map(program => {
        const apiProgram = apiProgramsByNumber.get(program.numero);
        return {
            ...program,
            numeroIndicadores: apiProgram?.numeroIndicadores ?? 0,
            indicadores: [...(apiProgram?.indicadores || [])]
        };
    });
}

async function fetchJson(url, { timeoutMs, resource }) {
    const controller = new AbortController();
    const timeout = globalThis.setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, {
            headers: { Accept: 'application/json' },
            signal: controller.signal
        });
        if (!response.ok) {
            throw new Error(`No se pudieron cargar los ${resource} (${response.status})`);
        }
        return await response.json();
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error(`La consulta de ${resource} tardó demasiado en responder`);
        }
        throw error;
    } finally {
        globalThis.clearTimeout(timeout);
    }
}

export async function loadProgramsData({
    baseUrl = '',
    timeoutMs = 10000,
    programType = DEFAULT_PROGRAM_TYPE
} = {}) {
    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    const payload = await fetchJson(`${normalizedBaseUrl}/api/consulta/programas`, {
        timeoutMs,
        resource: 'programas'
    });
    return normalizeProgramsData(payload, programType);
}

export async function loadIndicatorsData({ programNumber, baseUrl = '', timeoutMs = 10000 } = {}) {
    const number = Number(programNumber);
    if (!Number.isInteger(number) || number <= 0) {
        throw new TypeError('El número de programa no es válido');
    }

    const normalizedBaseUrl = baseUrl.replace(/\/+$/, '');
    const payload = await fetchJson(`${normalizedBaseUrl}/api/consulta/programa/${number}/indicadores`, {
        timeoutMs,
        resource: `indicadores del programa ${number}`
    });
    return normalizeIndicatorsData(payload, number);
}

export async function loadProgramsCatalog(options = {}) {
    const programs = await loadProgramsData(options);
    const programNumbers = new Set(programs.map(program => program.numero));
    const missingPrograms = REQUIRED_PROGRAM_NUMBERS.filter(number => !programNumbers.has(number));
    if (missingPrograms.length) {
        throw new Error(`El listado oficial está incompleto; faltan los programas ${missingPrograms.join(', ')}`);
    }
    return programs;
}

export async function loadProgramsWithIndicators(options = {}) {
    const programs = await loadProgramsCatalog(options);
    const availablePrograms = programs.filter(program => program.numeroIndicadores > 0);
    const detailResults = await Promise.allSettled(availablePrograms.map(async program => ({
        ...program,
        indicadores: await loadIndicatorsData({ ...options, programNumber: program.numero })
    })));
    const loadedPrograms = new Map();
    const failedProgramNumbers = [];
    detailResults.forEach((result, index) => {
        const programNumber = availablePrograms[index].numero;
        if (result.status === 'fulfilled') loadedPrograms.set(programNumber, result.value);
        else failedProgramNumbers.push(programNumber);
    });

    return {
        programs: programs.map(program => {
            if (loadedPrograms.has(program.numero)) return loadedPrograms.get(program.numero);
            if (failedProgramNumbers.includes(program.numero)) {
                return { ...program, indicatorLoadError: true };
            }
            return program;
        }),
        failedProgramNumbers
    };
}
