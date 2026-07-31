import { downloadBlob } from '../services/downloadService.js';
import { fetchOfficialFicha, fichaFileName, generatedFichaBlob } from '../services/fichaService.js';
import { buildHistoryCsv, historyCsvFileName } from '../utils/csv.js';

export function createIndicatorController({ getSelectedProgram, apiBaseUrl }) {
    function findIndicator(id) {
        const program = getSelectedProgram();
        const indicator = program?.indicadores?.find(item => item.id === id);
        return { program, indicator };
    }

    function downloadGeneratedFicha(program, indicator) {
        downloadBlob(
            generatedFichaBlob(program, indicator),
            fichaFileName(indicator.nombre, 'html')
        );
    }

    function showMissingFichaAlert(id) {
        const alert = document.getElementById(`missing-ficha-alert-${id}`);
        if (!alert) return;

        alert.hidden = false;
        alert.querySelector('[data-action="close-missing-ficha-alert"]')?.focus();
    }

    function closeMissingFichaAlert(id) {
        const alert = document.getElementById(`missing-ficha-alert-${id}`);
        if (alert) alert.hidden = true;
        document.getElementById(`ficha-${id}`)
            ?.querySelector('[data-action="download-ficha"]')
            ?.focus();
    }

    async function downloadFicha(id) {
        const { program, indicator } = findIndicator(id);
        if (!program || !indicator) return;

        if (!indicator.fichaTecnica || !indicator.fichaUrl) {
            showMissingFichaAlert(id);
            return;
        }

        const button = document.getElementById(`ficha-${id}`)?.querySelector('[data-action="download-ficha"]');
        const label = button?.querySelector('.btn-download-label');
        if (button?.disabled) return;

        if (button) {
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
        }
        if (label) label.textContent = 'Descargando...';

        try {
            const file = await fetchOfficialFicha(indicator, apiBaseUrl);
            downloadBlob(file.blob, fichaFileName(indicator.nombre, file.extension));
        } catch (error) {
            console.error('No se pudo descargar la ficha oficial; se generará la ficha local.', error);
            downloadGeneratedFicha(program, indicator);
        } finally {
            if (button) {
                button.disabled = false;
                button.removeAttribute('aria-busy');
            }
            if (label) label.textContent = 'Descargar ficha técnica';
        }
    }

    function downloadHistoryCsv(id) {
        const { indicator } = findIndicator(id);
        if (!indicator?.historico?.length) return;

        const blob = new Blob(
            [buildHistoryCsv(indicator.historico)],
            { type: 'text/csv;charset=utf-16le' }
        );
        downloadBlob(blob, historyCsvFileName(indicator.nombre));
    }

    return { closeMissingFichaAlert, downloadFicha, downloadHistoryCsv };
}
