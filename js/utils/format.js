const NUMBER_FORMATTER = new Intl.NumberFormat('es-MX', {
    maximumFractionDigits: 2
});

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function formatNumber(value) {
    return Number.isFinite(value) ? NUMBER_FORMATTER.format(value) : null;
}

export function formatValue(value) {
    if (value === null || value === undefined) return '\u2014';
    if (typeof value !== 'number') return value;
    return formatNumber(value) ?? '\u2014';
}

export function formatPercent(value) {
    return value === null || value === undefined ? '\u2014' : `${value}%`;
}

export function normalizeSearch(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('es');
}
