export function groupBy(items, keySelector) {
    return items.reduce((groups, item) => {
        const key = keySelector(item);
        const group = groups.get(key) || [];
        group.push(item);
        groups.set(key, group);
        return groups;
    }, new Map());
}
