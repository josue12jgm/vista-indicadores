import { buildHistoryCsv, historyCsvFileName } from './csv.js';

export function hasHistoryData(indicator) {
    return Array.isArray(indicator?.historico) && indicator.historico.some(point => (
        Number.isFinite(point?.programado) || Number.isFinite(point?.resultado)
    ));
}

export function indicatorsWithHistory(indicators) {
    return (Array.isArray(indicators) ? indicators : []).filter(hasHistoryData);
}

export function indicatorsWithOfficialFicha(indicators) {
    return (Array.isArray(indicators) ? indicators : []).filter(indicator => (
        indicator?.fichaTecnica === true && typeof indicator.fichaUrl === 'string' && indicator.fichaUrl.trim()
    ));
}

export function numberedFileName(index, fileName) {
    return `${String(index + 1).padStart(2, '0')}-${fileName}`;
}

export function addHistoryCsvFiles(zip, indicators) {
    const availableIndicators = indicatorsWithHistory(indicators);

    availableIndicators.forEach((indicator, index) => {
        zip.file(
            numberedFileName(index, historyCsvFileName(indicator.nombre)),
            buildHistoryCsv(indicator.historico)
        );
    });

    return availableIndicators.length;
}

export function reportPackageFileName(programNumber, type) {
    const suffix = type === 'fichas' ? 'fichas-tecnicas' : 'csv-indicadores';
    return `programa-${programNumber}-${suffix}.zip`;
}
