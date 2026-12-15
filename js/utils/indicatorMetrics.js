export function asNumber(value) {
    if (
        value === null
        || value === undefined
        || (typeof value === 'string' && value.trim() === '')
    ) {
        return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

export function clampProgress(value) {
    const number = asNumber(value);
    return number === null ? null : Math.max(0, Math.min(number, 150)).toFixed(1);
}

export function calculateProgress(sense, baseline, target, result) {
    const baseValue = asNumber(baseline);
    const targetValue = asNumber(target);
    const resultValue = asNumber(result);

    if (baseValue === null || targetValue === null || resultValue === null) return null;

    if (sense === 'Descendente') {
        const range = baseValue - targetValue;
        return range === 0
            ? (resultValue === targetValue ? 100 : null)
            : ((baseValue - resultValue) / range) * 100;
    }

    if (sense === 'Constante') {
        const toleranceBase = Math.max(Math.abs(baseValue), 1);
        const deviation = Math.abs(resultValue - baseValue) / toleranceBase;
        return Math.max(0, (1 - deviation) * 100);
    }

    const range = targetValue - baseValue;
    return range === 0
        ? (resultValue === targetValue ? 100 : null)
        : ((resultValue - baseValue) / range) * 100;
}

export function calculateExerciseProgress(sense, programmedResult, result) {
    const programmedValue = asNumber(programmedResult);
    const resultValue = asNumber(result);

    if (programmedValue === null || resultValue === null) return null;

    if (sense === 'Constante') {
        const toleranceBase = Math.max(Math.abs(programmedValue), 1);
        return Math.max(0, (1 - Math.abs(resultValue - programmedValue) / toleranceBase) * 100);
    }

    if (programmedValue === 0) return resultValue === 0 ? 100 : null;

    if (programmedValue < 0) {
        const direction = sense === 'Descendente' ? -1 : 1;
        return (1 + (direction * (resultValue - programmedValue) / Math.abs(programmedValue))) * 100;
    }

    if (sense === 'Descendente') {
        return resultValue === 0 ? 150 : (programmedValue / resultValue) * 100;
    }

    return (resultValue / programmedValue) * 100;
}

export function statusFromProgress(progress) {
    const number = asNumber(progress);
    if (number === null) return 'gray';
    if (number >= 90) return 'green';
    if (number >= 60) return 'yellow';
    return 'red';
}

function normalizeHistory(history) {
    if (!Array.isArray(history)) return [];

    return history
        .map(point => ({ ...point }))
        .sort((a, b) => (asNumber(a.anio) ?? Infinity) - (asNumber(b.anio) ?? Infinity));
}

export function latestReportedPoint(history) {
    if (!Array.isArray(history)) return null;

    for (let index = history.length - 1; index >= 0; index -= 1) {
        if (history[index]?.tipo !== 'base' && asNumber(history[index]?.resultado) !== null) {
            return history[index];
        }
    }

    return null;
}

function previousResultFor(history, year) {
    const index = history.findIndex(point => point.anio === year);
    if (index <= 0) return null;
    for (let previousIndex = index - 1; previousIndex >= 0; previousIndex -= 1) {
        const result = asNumber(history[previousIndex]?.resultado);
        if (result !== null) return result;
    }
    return null;
}

export function applyIndicatorMetrics(indicator) {
    const normalizedIndicator = { ...indicator };
    delete normalizedIndicator.avance;

    const historico = normalizeHistory(indicator.historico);
    const annualHistory = historico.filter(point => point.tipo !== 'base');
    const latestYear = latestReportedPoint(annualHistory);
    const resultadoAnual = indicator.resultadoAnual ?? latestYear?.resultado ?? null;
    const metaAnual = indicator.metaAnual ?? latestYear?.programado ?? null;
    const baseAnual = latestYear
        ? previousResultFor(historico, latestYear.anio) ?? indicator.baseAnual ?? indicator.lineaBase ?? null
        : indicator.baseAnual ?? indicator.lineaBase ?? null;
    const avanceProgramado = calculateExerciseProgress(indicator.sentido, metaAnual, resultadoAnual);
    const avanceMeta = calculateProgress(indicator.sentido, indicator.lineaBase, indicator.meta2027, resultadoAnual);

    return {
        ...normalizedIndicator,
        historico,
        baseAnual,
        metaAnual,
        resultadoAnual,
        avanceProgramado: clampProgress(avanceProgramado),
        avanceMeta: clampProgress(avanceMeta),
        semaforo: statusFromProgress(avanceProgramado)
    };
}
