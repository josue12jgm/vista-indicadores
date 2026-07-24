export function groupBy(items, keySelector) {
    return items.reduce((groups, item) => {
        const key = keySelector(item);
        const group = groups.get(key) || [];
        group.push(item);
        groups.set(key, group);
        return groups;
    }, new Map());
}

export function getIndicators(programs) {
    return programs.flatMap(program => program.indicadores || []);
}

export function calculateAverageProgress(programs) {
    const values = getIndicators(programs)
        .map(indicator => Number.parseFloat(indicator.avanceProgramado))
        .filter(Number.isFinite);

    return values.length
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : null;
}
