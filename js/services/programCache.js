const PROGRAM_CACHE_KEY = 'sira:programs-with-indicators:v6';
const PROGRAM_CACHE_VERSION = 6;
const LEGACY_PROGRAM_CACHE_KEYS = [
    'sira:programs-with-indicators:v1',
    'sira:programs-with-indicators:v2',
    'sira:programs-with-indicators:v3',
    'sira:programs-with-indicators:v4',
    'sira:programs-with-indicators:v5'
];
export const PROGRAM_CACHE_MAX_AGE_MS = 60 * 60 * 1000;

function defaultStorage() {
    try {
        return globalThis.localStorage;
    } catch {
        return null;
    }
}

function resolveStorage(options) {
    return Object.hasOwn(options, 'storage') ? options.storage : defaultStorage();
}

function validCachedPrograms(programs) {
    if (!Array.isArray(programs)) return false;

    const programKeys = new Set();
    const validTypes = new Set(['sectoriales', 'regionales', 'especiales', 'institucionales']);
    const validPrograms = programs.every(program => {
        const isSectorial = program?.tipo === 'sectoriales';
        if (
            !program
            || typeof program !== 'object'
            || Array.isArray(program)
            || !Number.isInteger(program.numero)
            || program.numero <= 0
            || (typeof program.id !== 'number' && typeof program.id !== 'string')
            || !String(program.id).trim()
            || typeof program.tipo !== 'string'
            || !validTypes.has(program.tipo)
            || program.key !== `${program.tipo}:${program.id}`
            || programKeys.has(program.key)
            || !Number.isInteger(program.numeroIndicadores)
            || program.numeroIndicadores < 0
            || (Object.hasOwn(program, 'indicatorsLoaded') && typeof program.indicatorsLoaded !== 'boolean')
            || (program.indicatorsLoaded === true && program.numeroIndicadores > 0 && !Number.isFinite(program.indicatorsSavedAt))
            || typeof program.nombre !== 'string'
            || !program.nombre.trim()
            || (isSectorial && (typeof program.ejeRector !== 'string' || !program.ejeRector.trim()))
            || (isSectorial && (typeof program.ejeGeneral !== 'string' || !program.ejeGeneral.trim()))
            || (!isSectorial && program.ejeRector != null)
            || (!isSectorial && program.ejeGeneral != null)
            || !Array.isArray(program.indicadores)
        ) return false;

        programKeys.add(program.key);
        const indicatorIds = new Set();
        return program.indicadores.every(indicator => {
            const id = typeof indicator?.id === 'string' ? indicator.id.trim() : '';
            if (
                !id
                || indicatorIds.has(id)
                || typeof indicator.nombre !== 'string'
                || !indicator.nombre.trim()
                || typeof indicator.objetivoEspecifico !== 'string'
                || !indicator.objetivoEspecifico.trim()
                || typeof indicator.usuarioResponsable !== 'string'
                || !indicator.usuarioResponsable.trim()
                || !Array.isArray(indicator.historico)
                || !indicator.historico.every(point => point && typeof point === 'object' && !Array.isArray(point))
            ) return false;

            indicatorIds.add(id);
            return true;
        });
    });
    return programs.length > 0 && validPrograms;
}

function expireStaleIndicators(programs, now, maxAgeMs) {
    return programs.map(program => {
        const hasLoadedDetails = program.indicatorsLoaded === true && program.numeroIndicadores > 0;
        const detailAge = now - program.indicatorsSavedAt;
        if (
            !hasLoadedDetails
            || (Number.isFinite(program.indicatorsSavedAt) && detailAge >= 0 && detailAge <= maxAgeMs)
        ) return program;

        return {
            ...program,
            indicadores: [],
            indicatorsLoaded: false,
            indicatorLoadError: false,
            indicatorsSavedAt: null
        };
    });
}

export function readProgramsCache(options = {}) {
    const storage = resolveStorage(options);
    const now = options.now ?? Date.now();
    const maxAgeMs = options.maxAgeMs ?? PROGRAM_CACHE_MAX_AGE_MS;
    if (!storage) return null;

    try {
        LEGACY_PROGRAM_CACHE_KEYS.forEach(key => storage.removeItem(key));
        const serialized = storage.getItem(PROGRAM_CACHE_KEY);
        if (!serialized) return null;

        const cached = JSON.parse(serialized);
        const age = now - cached.catalogSavedAt;
        if (
            cached.version !== PROGRAM_CACHE_VERSION
            || !Number.isFinite(cached.catalogSavedAt)
            || age < 0
            || age > maxAgeMs
            || !validCachedPrograms(cached.programs)
        ) {
            storage.removeItem(PROGRAM_CACHE_KEY);
            return null;
        }

        return {
            programs: expireStaleIndicators(cached.programs, now, maxAgeMs),
            savedAt: cached.catalogSavedAt
        };
    } catch {
        try {
            storage.removeItem(PROGRAM_CACHE_KEY);
        } catch {
            // Ignore storage failures and continue without cached data.
        }
        return null;
    }
}

export function writeProgramsCache(programs, options = {}) {
    const storage = resolveStorage(options);
    const now = options.now ?? Date.now();
    const catalogSavedAt = options.catalogSavedAt ?? now;
    if (!storage || !Array.isArray(programs)) return false;

    try {
        storage.setItem(PROGRAM_CACHE_KEY, JSON.stringify({
            version: PROGRAM_CACHE_VERSION,
            catalogSavedAt,
            programs
        }));
        return true;
    } catch {
        return false;
    }
}

export function clearProgramsCache(options = {}) {
    const storage = resolveStorage(options);
    if (!storage) return;

    try {
        storage.removeItem(PROGRAM_CACHE_KEY);
        LEGACY_PROGRAM_CACHE_KEYS.forEach(key => storage.removeItem(key));
    } catch {
        // Storage can be unavailable in privacy-restricted browser contexts.
    }
}
