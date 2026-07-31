import {
    addHistoryCsvFiles,
    indicatorsWithHistory,
    indicatorsWithOfficialFicha,
    numberedFileName,
    reportPackageFileName
} from '../utils/reportPackages.js';
import { fichaFileName } from './fichaService.js';

export async function createReportPackage({
    type,
    program,
    ZipConstructor,
    fetchFicha,
    onProgress = () => {}
}) {
    if (!['fichas', 'csv'].includes(type)) {
        throw new TypeError('El tipo de paquete no es válido');
    }
    if (typeof ZipConstructor !== 'function') {
        throw new TypeError('El generador de paquetes ZIP no está disponible');
    }

    const indicators = program?.indicadores || [];
    const packageIndicators = type === 'fichas'
        ? indicatorsWithOfficialFicha(indicators)
        : indicatorsWithHistory(indicators);

    if (!program || !packageIndicators.length) {
        throw new RangeError(type === 'fichas'
            ? 'No hay fichas técnicas disponibles para descargar.'
            : 'El programa no contiene archivos para este paquete');
    }

    const zip = new ZipConstructor();
    let fileCount = 0;
    let skippedCount = 0;

    if (type === 'csv') {
        fileCount = addHistoryCsvFiles(zip, indicators);
        onProgress({ phase: 'files', type, fileCount });
    } else {
        for (let index = 0; index < packageIndicators.length; index += 1) {
            const indicator = packageIndicators[index];
            onProgress({
                phase: 'files',
                type,
                current: index + 1,
                total: packageIndicators.length
            });

            try {
                if (typeof fetchFicha !== 'function') throw new TypeError('No se configuró la descarga de fichas');
                const file = await fetchFicha(indicator);
                zip.file(
                    numberedFileName(fileCount, fichaFileName(indicator.nombre, file.extension)),
                    file.blob
                );
                fileCount += 1;
            } catch (error) {
                skippedCount += 1;
                console.error('No se pudo agregar la ficha oficial al paquete.', error);
            }
        }

        if (!fileCount) throw new RangeError('No hay fichas técnicas disponibles para descargar.');
    }

    const archive = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
    }, metadata => {
        onProgress({ phase: 'compression', percent: Math.round(metadata.percent) });
    });

    return {
        archive,
        fileCount,
        skippedCount,
        fileName: reportPackageFileName(program.numero, type)
    };
}
