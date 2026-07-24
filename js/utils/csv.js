const CSV_SEPARATOR = ';';

function escapeCsvCell(value) {
    if (value === null || value === undefined) return '';

    const text = String(value);
    return /[;"\r\n]/.test(text)
        ? `"${text.replace(/"/g, '""')}"`
        : text;
}

function encodeUtf16Le(text) {
    const buffer = new ArrayBuffer((text.length + 1) * 2);
    const view = new DataView(buffer);
    view.setUint16(0, 0xFEFF, true);

    for (let index = 0; index < text.length; index += 1) {
        view.setUint16((index + 1) * 2, text.charCodeAt(index), true);
    }

    return new Uint8Array(buffer);
}

export function buildHistoryCsv(history) {
    const rows = [['Año', 'Programado', 'Resultado']];
    const points = Array.isArray(history) ? history : [];

    for (const point of points) {
        if (!Number.isFinite(point?.programado) && !Number.isFinite(point?.resultado)) continue;

        rows.push([
            point.anio,
            Number.isFinite(point.programado) ? point.programado : null,
            Number.isFinite(point.resultado) ? point.resultado : null
        ]);
    }

    const content = `sep=${CSV_SEPARATOR}\r\n${rows.map(row => row.map(escapeCsvCell).join(CSV_SEPARATOR)).join('\r\n')}`;
    return encodeUtf16Le(content);
}

export function historyCsvFileName(indicatorName) {
    const safeName = String(indicatorName || '')
        .replace(/[<>:"|?*\u0000-\u001F]/g, '-')
        .replace(/[\\/]/g, '-')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180)
        .replace(/[. ]+$/g, '');

    return `${safeName || 'historico'}.csv`;
}
