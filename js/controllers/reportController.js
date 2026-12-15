import { downloadBlob } from '../services/downloadService.js';
import { fetchOfficialFicha } from '../services/fichaService.js';
import { createReportPackage } from '../services/reportPackageService.js';
import { indicatorsWithHistory, indicatorsWithOfficialFicha } from '../utils/reportPackages.js';

export function createReportController({ getSelectedProgram, apiBaseUrl }) {
    let active = false;

    function isActive() {
        return active;
    }

    function setProgress(status, progress) {
        if (!status) return;

        if (progress.phase === 'compression') {
            status.textContent = `Comprimiendo archivos... ${progress.percent}%`;
            return;
        }
        if (progress.type === 'csv') {
            status.textContent = `Preparando ${progress.fileCount} archivos CSV...`;
            return;
        }

        status.textContent = `Preparando ficha ${progress.current} de ${progress.total}...`;
    }

    function lockControls(activeButton) {
        const controls = [...document.querySelectorAll('[data-action="download-program-package"]')];
        controls.forEach(item => {
            if (item === activeButton) {
                item.disabled = true;
                return;
            }

            item.setAttribute('aria-disabled', 'true');
            item.classList.add('is-download-locked');
        });

        const programPicker = document.querySelector('.program-select[data-section="descargas"]');
        if (programPicker) programPicker.disabled = true;
        return { controls, programPicker };
    }

    function unlockControls({ controls, fichaIndicators, csvIndicators, programPicker }) {
        controls.forEach(item => {
            if (!item.isConnected) return;
            const hasFiles = item.dataset.type === 'fichas'
                ? fichaIndicators.length > 0
                : csvIndicators.length > 0;

            item.removeAttribute('aria-disabled');
            item.classList.remove('is-download-locked');
            item.disabled = !hasFiles;
        });
        if (programPicker) programPicker.disabled = false;
    }

    async function downloadProgramPackage(type, button) {
        const program = getSelectedProgram();
        const indicators = program?.indicadores || [];
        const fichaIndicators = indicatorsWithOfficialFicha(indicators);
        const csvIndicators = indicatorsWithHistory(indicators);
        const status = document.getElementById('report-status');
        const label = button.querySelector('.report-download-label');
        const packageIndicators = type === 'fichas' ? fichaIndicators : csvIndicators;

        if (!program || !['fichas', 'csv'].includes(type) || !packageIndicators.length || active) return;

        if (typeof window.JSZip !== 'function') {
            if (status) status.textContent = 'No fue posible iniciar el generador de paquetes ZIP.';
            return;
        }

        active = true;
        const locked = lockControls(button);
        button.setAttribute('aria-busy', 'true');
        if (label) label.textContent = 'Preparando archivos...';

        try {
            const result = await createReportPackage({
                type,
                program,
                ZipConstructor: window.JSZip,
                fetchFicha: indicator => fetchOfficialFicha(indicator, apiBaseUrl),
                onProgress: progress => setProgress(status, progress)
            });

            downloadBlob(result.archive, result.fileName);
            if (status) {
                const omitted = result.skippedCount
                    ? ` ${result.skippedCount} ${result.skippedCount === 1 ? 'ficha fue omitida' : 'fichas fueron omitidas'}.`
                    : '';
                status.textContent = `Paquete listo: ${result.fileCount} ${result.fileCount === 1 ? 'archivo' : 'archivos'}.${omitted}`;
            }
        } catch (error) {
            console.error('No se pudo generar el paquete del programa.', error);
            if (status) {
                status.textContent = error instanceof RangeError
                    ? error.message
                    : 'No fue posible generar el paquete. Intenta nuevamente.';
            }
        } finally {
            active = false;
            button.removeAttribute('aria-busy');
            if (label) {
                label.textContent = type === 'fichas'
                    ? 'Descargar paquete de fichas'
                    : 'Descargar paquete CSV';
            }
            unlockControls({ ...locked, fichaIndicators, csvIndicators });
        }
    }

    return { downloadProgramPackage, isActive };
}
