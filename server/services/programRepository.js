import { programsData as sourcePrograms } from '../../js/data.js';

function snapshotProgram(program) {
    return {
        ...program,
        indicadores: (program.indicadores || []).map(indicator => ({
            ...indicator,
            historico: (indicator.historico || []).map(point => ({ ...point }))
        }))
    };
}

function withProgramContext(program, indicator) {
    return {
        ...indicator,
        programaNumero: program.numero,
        programaNombre: program.nombre,
        ejeRector: program.ejeRector,
        ejeGeneral: program.ejeGeneral
    };
}

function deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
    Object.values(value).forEach(deepFreeze);
    return Object.freeze(value);
}

const programs = deepFreeze(sourcePrograms.map(snapshotProgram));
const programsByNumber = new Map(programs.map(program => [program.numero, program]));
const indicators = deepFreeze(programs.flatMap(program =>
    (program.indicadores || []).map(indicator => withProgramContext(program, indicator))
));
const indicatorsById = new Map(indicators.map(indicator => [indicator.id, indicator]));

export function getPrograms() {
    return programs;
}

export function getProgramByNumber(number) {
    const value = String(number).trim();
    if (!/^[1-9]\d*$/.test(value)) return null;

    return programsByNumber.get(Number(value)) || null;
}

export function getIndicators() {
    return indicators;
}

export function getIndicatorById(id) {
    return indicatorsById.get(id) || null;
}
