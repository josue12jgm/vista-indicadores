import { applyIndicatorMetrics } from './utils/indicatorMetrics.js';

const INDICATOR_NUMBER_FIELDS = [
    'lineaBase',
    'baseAnual',
    'metaAnual',
    'resultadoAnual',
    'meta2027',
    'avanceProgramado',
    'avanceMeta'
];

const HISTORY_NUMBER_FIELDS = [
    'programado',
    'resultado',
    'valorAnterior',
    'valorProgramado',
    'valorResultado'
];

function requiredString(value, field) {
    if (typeof value !== 'string' || !value.trim()) {
        throw new TypeError(`El campo ${field} no es válido`);
    }
    return value;
}

function nullableNumber(value, field) {
    if (value === null || value === undefined || value === '') return null;

    const number = Number(value);
    if (!Number.isFinite(number)) throw new TypeError(`El campo ${field} no es numérico`);
    return number;
}

function nullableString(value, field) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string' || !value.trim()) {
        throw new TypeError(`El campo ${field} no es válido`);
    }
    return value.trim();
}

function normalizeHistory(history, indicatorId) {
    if (history === null || history === undefined) return [];
    if (!Array.isArray(history)) throw new TypeError(`El histórico de ${indicatorId} no es válido`);

    const years = new Set();
    return history.map((point, index) => {
        if (!point || typeof point !== 'object' || Array.isArray(point)) {
            throw new TypeError(`El histórico de ${indicatorId} contiene un registro inválido`);
        }

        const year = Number(point.anio);
        if (!Number.isInteger(year) || year < 1900 || year > 2100) {
            throw new RangeError(`El año del histórico de ${indicatorId} no es válido`);
        }
        if (years.has(year)) throw new RangeError(`El histórico de ${indicatorId} repite el año ${year}`);
        years.add(year);

        const normalized = { ...point, anio: year };
        for (const field of HISTORY_NUMBER_FIELDS) {
            if (field in point) normalized[field] = nullableNumber(point[field], `historico[${index}].${field}`);
        }
        return normalized;
    }).sort((a, b) => a.anio - b.anio);
}

function normalizeIndicator(indicator) {
    if (!indicator || typeof indicator !== 'object' || Array.isArray(indicator)) {
        throw new TypeError('La API devolvió un indicador inválido');
    }

    const id = requiredString(indicator.id, 'indicador.id');
    if ('FichaTecnica' in indicator && typeof indicator.FichaTecnica !== 'boolean') {
        throw new TypeError(`El campo indicador ${id}.FichaTecnica no es válido`);
    }
    const fichaUrl = nullableString(indicator.fichaUrl, `indicador ${id}.fichaUrl`);
    const normalized = {
        ...indicator,
        id,
        nombre: requiredString(indicator.nombre, `indicador ${id}.nombre`),
        fichaTecnica: indicator.FichaTecnica === true && fichaUrl !== null,
        fichaUrl,
        historico: normalizeHistory(indicator.historico, id)
    };
    delete normalized.avance;
    delete normalized.FichaTecnica;

    for (const field of INDICATOR_NUMBER_FIELDS) {
        normalized[field] = nullableNumber(indicator[field], `indicador ${id}.${field}`);
    }
    return applyIndicatorMetrics(normalized);
}

export function normalizeIndicatorsData(data) {
    if (!Array.isArray(data)) throw new TypeError('La API no devolvió una lista de indicadores');

    const indicatorIds = new Set();

    return data.map(indicator => {
        const normalized = normalizeIndicator(indicator);
        const programNumber = Number(indicator.programaNumero);

        if (!Number.isInteger(programNumber) || programNumber <= 0) {
            throw new TypeError(`El programa del indicador ${normalized.id} no es válido`);
        }
        if (indicatorIds.has(normalized.id)) {
            throw new TypeError(`El indicador ${normalized.id} está repetido`);
        }
        indicatorIds.add(normalized.id);

        return {
            ...normalized,
            programaNumero: programNumber
        };
    });
}

export function mergeCatalogWithIndicators(catalog, indicators) {
    const indicatorsByProgram = new Map(catalog.map(program => [program.numero, []]));

    for (const indicator of indicators) {
        const programIndicators = indicatorsByProgram.get(indicator.programaNumero);
        if (!programIndicators) {
            throw new RangeError(`El programa ${indicator.programaNumero} del indicador ${indicator.id} no existe en el catálogo`);
        }
        programIndicators.push(indicator);
    }

    return catalog.map(program => ({
        ...program,
        indicadores: indicatorsByProgram.get(program.numero)
    }));
}

export function normalizeProgramsData(data) {
    if (!Array.isArray(data)) throw new TypeError('La API no devolvió una lista de programas');

    const programNumbers = new Set();
    const indicatorIds = new Set();

    return data.map(program => {
        if (!program || typeof program !== 'object' || Array.isArray(program)) {
            throw new TypeError('La API devolvió un programa inválido');
        }

        const number = Number(program.numero);
        if (!Number.isInteger(number) || number <= 0 || programNumbers.has(number)) {
            throw new TypeError(`El número de programa ${program.numero} no es válido o está repetido`);
        }
        if (!Array.isArray(program.indicadores)) {
            throw new TypeError(`Los indicadores del programa ${number} no son válidos`);
        }
        programNumbers.add(number);

        const indicators = program.indicadores.map(normalizeIndicator);
        for (const indicator of indicators) {
            if (indicatorIds.has(indicator.id)) throw new TypeError(`El indicador ${indicator.id} está repetido`);
            indicatorIds.add(indicator.id);
        }

        return {
            ...program,
            numero: number,
            nombre: requiredString(program.nombre, `programa ${number}.nombre`),
            ejeRector: requiredString(program.ejeRector, `programa ${number}.ejeRector`),
            ejeGeneral: requiredString(program.ejeGeneral, `programa ${number}.ejeGeneral`),
            indicadores: indicators
        };
    });
}

export async function loadProgramsData({ baseUrl = '', timeoutMs = 10000 } = {}) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
    const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

    try {
        const response = await fetch(`${normalizedBaseUrl}/api/programas`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(`No se pudieron cargar los indicadores (${response.status})`);
        }

        return normalizeProgramsData(await response.json());
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('La API tardó demasiado en responder');
        }
        throw error;
    } finally {
        window.clearTimeout(timeout);
    }
}

export async function loadIndicatorsData({ baseUrl = '', timeoutMs = 10000 } = {}) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
    const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

    try {
        const response = await fetch(`${normalizedBaseUrl}/api/indicadores`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(`No se pudieron cargar los indicadores (${response.status})`);
        }

        return normalizeIndicatorsData(await response.json());
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('La API tardó demasiado en responder');
        }
        throw error;
    } finally {
        window.clearTimeout(timeout);
    }
}
