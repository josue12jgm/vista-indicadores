import {
    addHistoryCsvFiles,
    indicatorsWithHistory,
    numberedFileName,
    reportPackageFileName
} from '../utils/reportPackages.js';
import { fichaFileName, generatedFichaBlob } from './fichaService.js';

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
        ? indicators
        : indicatorsWithHistory(indicators);

    if (!program || !packageIndicators.length) {
        throw new RangeError('El programa no contiene archivos para este paquete');
    }

    const zip = new ZipConstructor();
    let fileCount = 0;

    if (type === 'csv') {
        fileCount = addHistoryCsvFiles(zip, indicators);
        onProgress({ phase: 'files', type, fileCount });
    } else {
        for (let index = 0; index < indicators.length; index += 1) {
            const indicator = indicators[index];
            let blob;
            let extension = 'html';

            onProgress({
                phase: 'files',
                type,
                current: index + 1,
                total: indicators.length
            });

            if (indicator.fichaTecnica && indicator.fichaUrl && fetchFicha) {
                try {
                    const file = await fetchFicha(indicator);
                    blob = file.blob;
                    extension = file.extension;
                } catch (error) {
                    console.error('No se pudo agregar la ficha oficial; se usará la ficha local.', error);
                }
            }

            blob ||= generatedFichaBlob(program, indicator);
            zip.file(
                numberedFileName(index, fichaFileName(indicator.nombre, extension)),
                blob
            );
            fileCount += 1;
        }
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
        fileName: reportPackageFileName(program.numero, type)
    };
}
