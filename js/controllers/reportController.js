import { downloadBlob } from '../services/downloadService.js';
import { fetchOfficialFicha } from '../services/fichaService.js';
import { createReportPackage } from '../services/reportPackageService.js';
import { indicatorsWithHistory } from '../utils/reportPackages.js';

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
        document.querySelectorAll('[data-action="download-program-package"]').forEach(item => {
            if (item === activeButton) {
                item.disabled = true;
                return;
            }

            item.setAttribute('aria-disabled', 'true');
            item.classList.add('is-download-locked');
        });

        const programPicker = document.querySelector('.program-select[data-section="reportes"]');
        if (programPicker) programPicker.disabled = true;
        return programPicker;
    }

    function unlockControls({ indicators, csvIndicators, programPicker }) {
        document.querySelectorAll('[data-action="download-program-package"]').forEach(item => {
            const hasFiles = item.dataset.type === 'fichas'
                ? indicators.length > 0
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
        const csvIndicators = indicatorsWithHistory(indicators);
        const status = document.getElementById('report-status');
        const label = button.querySelector('.report-download-label');
        const packageIndicators = type === 'fichas' ? indicators : csvIndicators;

        if (!program || !['fichas', 'csv'].includes(type) || !packageIndicators.length || active) return;

        if (typeof window.JSZip !== 'function') {
            if (status) status.textContent = 'No fue posible iniciar el generador de paquetes ZIP.';
            return;
        }

        active = true;
        const programPicker = lockControls(button);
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
                status.textContent = `Paquete listo: ${result.fileCount} ${result.fileCount === 1 ? 'archivo' : 'archivos'}.`;
            }
        } catch (error) {
            console.error('No se pudo generar el paquete del programa.', error);
            if (status) status.textContent = 'No fue posible generar el paquete. Intenta nuevamente.';
        } finally {
            active = false;
            button.removeAttribute('aria-busy');
            if (label) {
                label.textContent = type === 'fichas'
                    ? 'Descargar paquete de fichas'
                    : 'Descargar paquete CSV';
            }
            unlockControls({ indicators, csvIndicators, programPicker });
        }
    }

    return { downloadProgramPackage, isActive };
}
