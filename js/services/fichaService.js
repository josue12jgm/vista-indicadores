import { escapeHtml, formatPercent, formatValue, normalizeSearch } from '../utils/format.js';

function fileExtension(fileUrl, contentType, contentDisposition) {
    if (contentType.includes('application/pdf')) return 'pdf';
    if (contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')) {
        return 'xlsx';
    }

    const dispositionMatch = contentDisposition.match(/filename\*?=(?:UTF-8''|["'])?[^;"']+\.(pdf|xlsx)/i);
    if (dispositionMatch) return dispositionMatch[1].toLowerCase();

    const urlMatch = fileUrl.pathname.match(/\.(pdf|xlsx)$/i);
    return urlMatch?.[1].toLowerCase() || null;
}

export async function fetchOfficialFicha(indicator, apiBaseUrl) {
    const normalizedBaseUrl = `${apiBaseUrl.replace(/\/+$/, '')}/`;
    const fileUrl = new URL(indicator.fichaUrl, 'https://sira.iplanay.gob.mx/');

    if (!['http:', 'https:'].includes(fileUrl.protocol)) {
        throw new TypeError('La URL de la ficha técnica no es válida');
    }

    const proxyUrl = `${normalizedBaseUrl}api/consulta/ficha?url=${encodeURIComponent(indicator.fichaUrl)}`;
    const response = await fetch(proxyUrl, {
        headers: {
            Accept: 'application/pdf, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/octet-stream'
        }
    });
    if (!response.ok) {
        throw new Error(`No se pudo descargar la ficha técnica (${response.status})`);
    }

    const contentType = response.headers.get('content-type')?.toLowerCase() || '';
    const allowedContentType = contentType.includes('application/pdf')
        || contentType.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        || contentType.includes('application/octet-stream');
    if (!allowedContentType) {
        throw new TypeError('La API no devolvió una ficha PDF o Excel válida');
    }

    const blob = await response.blob();
    if (!blob.size) throw new Error('La ficha técnica está vacía');

    const extension = fileExtension(
        fileUrl,
        contentType,
        response.headers.get('content-disposition') || ''
    );
    if (!extension) {
        throw new TypeError('No fue posible determinar el formato de la ficha técnica');
    }

    return { blob, extension };
}

export function generatedFichaBlob(program, indicator) {
    const fields = [
        ['Programa', `${program.numero}. ${program.nombre}`],
        ['Eje rector', program.ejeRector],
        ['Eje general', program.ejeGeneral],
        ['Indicador', indicator.nombre],
        ['Descripción', indicator.descripcion],
        ['Sentido', indicator.sentido],
        ['Unidad', indicator.unidad ?? 'Valor'],
        ['Línea base', formatValue(indicator.lineaBase)],
        ['Resultado reportado', formatValue(indicator.resultadoAnual)],
        ['Meta programada', formatValue(indicator.metaAnual ?? indicator.meta2027)],
        ['Meta 2027', formatValue(indicator.meta2027)],
        ['Avance del ejercicio', formatPercent(indicator.avanceProgramado)],
        ['Avance hacia Meta 2027', formatPercent(indicator.avanceMeta)],
        ['Fórmula', indicator.formula],
        ['Tipo de cálculo', indicator.tipoCalculo]
    ];
    const rows = fields.map(([label, value]) => `
        <tr>
            <th>${escapeHtml(label)}</th>
            <td>${escapeHtml(value)}</td>
        </tr>`).join('');
    const documentContent = `<!doctype html>
        <html lang="es">
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <title>Ficha técnica · ${escapeHtml(indicator.nombre)}</title>
            <style>
                *{box-sizing:border-box}body{margin:0;padding:40px;font-family:Arial,sans-serif;color:#0f172a;background:#fff}
                main{max-width:900px;margin:0 auto}h1{margin:0 0 8px;font-size:26px;color:#0e2a3f}p{margin:0 0 28px;color:#475569}
                table{width:100%;border-collapse:collapse}th,td{padding:12px 14px;border:1px solid #dbe3ec;text-align:left;vertical-align:top;line-height:1.5}
                th{width:220px;background:#f4f7fa;color:#17405e;font-size:13px;text-transform:uppercase;letter-spacing:.04em}td{font-size:15px}
                @media print{body{padding:0}main{max-width:none}}
            </style>
        </head>
        <body>
            <main>
                <h1>Ficha técnica del indicador</h1>
                <p>Seguimiento de Indicadores Sectoriales · Estado de Nayarit</p>
                <table><tbody>${rows}</tbody></table>
            </main>
        </body>
        </html>`;

    return new Blob([documentContent], { type: 'text/html;charset=utf-8' });
}

export function fichaFileName(indicatorName, extension) {
    const fileName = normalizeSearch(indicatorName)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 70) || 'indicador';

    return `ficha-tecnica-${fileName}.${extension}`;
}
