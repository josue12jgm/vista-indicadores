import { applyIndicatorMetrics } from './utils/indicatorMetrics.js';
import { programCatalog } from './catalog.js';

/**
 * data.js
 * Fuente demostrativa de indicadores para la API local incluida en el proyecto.
 * En producción, el repositorio del servidor puede reemplazarla por la fuente oficial.
 */

const senses = ['Ascendente', 'Descendente', 'Constante'];

function createSeededRandom(seed) {
    let value = seed >>> 0;

    return () => {
        value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
        return value / 4294967296;
    };
}

function variationRate(previousValue, currentValue) {
    if (previousValue === null || previousValue === undefined || previousValue === 0) return null;
    return ((currentValue - previousValue) / previousValue) * 100;
}

function roundOne(value) {
    return value === null || value === undefined ? null : parseFloat(value.toFixed(1));
}

function buildIndicator(data) {
    return applyIndicatorMetrics(data);
}

function buildVariationIndicator(data) {
    const values = data.valoresAbsolutos;
    const baselineRate = roundOne(variationRate(values[0].resultado, values[1].resultado));
    const historico = [
        {
            anio: values[1].anio,
            tipo: 'base',
            valorAnterior: values[0].resultado,
            valorResultado: values[1].resultado,
            resultado: baselineRate
        }
    ];

    for (let i = 2; i < values.length; i++) {
        const previousActual = values[i - 1].resultado;
        historico.push({
            anio: values[i].anio,
            valorAnterior: previousActual,
            valorProgramado: values[i].programado,
            valorResultado: values[i].resultado,
            programado: roundOne(variationRate(previousActual, values[i].programado)),
            resultado: roundOne(variationRate(previousActual, values[i].resultado))
        });
    }

    return buildIndicator({
        ...data,
        lineaBase: baselineRate,
        historico
    });
}

function indexValue(baselineValue, currentValue) {
    if (!baselineValue) return null;
    return roundOne((currentValue / baselineValue) * 100);
}

function buildIndexIndicator(data) {
    const values = data.valoresAbsolutos;
    const baselineValue = values[0].resultado;
    const historico = values.map((point, index) => ({
        anio: point.anio,
        tipo: index === 0 ? 'base' : undefined,
        valorProgramado: point.programado,
        valorResultado: point.resultado,
        programado: point.programado !== null && point.programado !== undefined
            ? indexValue(baselineValue, point.programado)
            : undefined,
        resultado: indexValue(baselineValue, point.resultado)
    }));

    return buildIndicator({
        ...data,
        lineaBase: 100,
        meta2027: data.metaIndice2027,
        historico
    });
}

function buildEducationIndicators() {
    return [
        buildIndicator({
            id: 'edu-20-1',
            nombre: 'Tasa de analfabetismo en población de 15 años y más',
            lineaBase: 4.2,
            meta2027: 3.2,
            sentido: 'Descendente',
            unidad: 'Porcentaje',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 4.2 },
                { anio: 2022, programado: 4.0, resultado: 4.3 },
                { anio: 2023, programado: 3.9, resultado: 4.2 },
                { anio: 2024, programado: 3.8, resultado: 3.9 }
            ],
            formula: '(Población de 15 años y más analfabeta / Población total de 15 años y más) * 100',
            descripcion: 'Mide la proporción de personas de 15 años y más que no saben leer ni escribir. Un valor menor refleja reducción del rezago educativo básico.',
            observacion: 'El resultado se acerca a lo programado para el ejercicio; requiere reforzar alfabetización en localidades con mayor dispersión territorial.'
        }),
        buildIndicator({
            id: 'edu-20-2',
            nombre: 'Población de 15 años y más en rezago educativo',
            lineaBase: 29.5,
            meta2027: 25.0,
            sentido: 'Descendente',
            unidad: 'Porcentaje',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 29.5 },
                { anio: 2022, programado: 28.9, resultado: 29.0 },
                { anio: 2023, programado: 28.3, resultado: 29.2 },
                { anio: 2024, programado: 27.8, resultado: 28.1 }
            ],
            formula: '(Población sin educación básica concluida / Población de 15 años y más) * 100',
            descripcion: 'Da seguimiento a la población adulta que no ha concluido primaria o secundaria, de acuerdo con criterios de rezago educativo.',
            observacion: 'La trayectoria es favorable, aunque ligeramente por debajo de lo programado. Conviene focalizar certificación de secundaria abierta.'
        }),
        buildIndicator({
            id: 'edu-20-3',
            nombre: 'Eficiencia terminal en educación media superior',
            lineaBase: 67.0,
            meta2027: 75.0,
            sentido: 'Ascendente',
            unidad: 'Porcentaje',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 67.0 },
                { anio: 2022, programado: 68.2, resultado: 68.0 },
                { anio: 2023, programado: 69.4, resultado: 66.8 },
                { anio: 2024, programado: 70.5, resultado: 69.8 }
            ],
            formula: '(Egresados de la cohorte / Alumnos de nuevo ingreso de la cohorte) * 100',
            descripcion: 'Mide el porcentaje de estudiantes que concluyen la educación media superior en el tiempo esperado.',
            observacion: 'El avance anual es casi satisfactorio; tutorías, becas de permanencia y alertas tempranas pueden cerrar la brecha.'
        }),
        buildIndicator({
            id: 'edu-20-4',
            nombre: 'Cobertura neta en educación preescolar',
            lineaBase: 71.0,
            meta2027: 80.0,
            sentido: 'Ascendente',
            unidad: 'Porcentaje',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 71.0 },
                { anio: 2022, programado: 72.0, resultado: 72.4 },
                { anio: 2023, programado: 73.0, resultado: 73.0 },
                { anio: 2024, programado: 74.0, resultado: 73.5 }
            ],
            formula: '(Matrícula de 3 a 5 años en preescolar / Población de 3 a 5 años) * 100',
            descripcion: 'Observa la atención educativa oportuna de niñas y niños en edad preescolar.',
            observacion: 'El resultado mantiene una ruta positiva, con margen de mejora en zonas rurales y periferias urbanas.'
        }),
        buildIndicator({
            id: 'edu-20-5',
            nombre: 'Tasa de abandono escolar en secundaria',
            lineaBase: 5.6,
            meta2027: 3.5,
            sentido: 'Descendente',
            unidad: 'Porcentaje',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 5.6 },
                { anio: 2022, programado: 5.3, resultado: 5.4 },
                { anio: 2023, programado: 5.0, resultado: 5.8 },
                { anio: 2024, programado: 4.8, resultado: 5.4 }
            ],
            formula: '(Alumnos que abandonan el ciclo escolar / Matrícula total de secundaria) * 100',
            descripcion: 'Mide la proporción de estudiantes de secundaria que interrumpen sus estudios durante el ciclo escolar.',
            observacion: 'La reducción es consistente, aunque aún queda una brecha mínima respecto a la programación anual.'
        }),
        buildIndicator({
            id: 'edu-20-6',
            nombre: 'Escuelas públicas con conectividad funcional para uso pedagógico',
            lineaBase: 58.0,
            meta2027: 78.0,
            sentido: 'Ascendente',
            unidad: 'Porcentaje',
            historico: [
                { anio: 2021, tipo: 'base', resultado: 58.0 },
                { anio: 2022, programado: 61.0, resultado: 57.0 },
                { anio: 2023, programado: 64.0, resultado: 65.0 },
                { anio: 2024, programado: 66.0, resultado: 68.0 }
            ],
            formula: '(Escuelas con conectividad funcional / Total de escuelas públicas) * 100',
            descripcion: 'Mide el porcentaje de escuelas públicas que cuentan con conexión suficiente para actividades educativas digitales.',
            observacion: 'El indicador supera la programación anual y acelera su contribución a la meta 2027.'
        }),
        buildVariationIndicator({
            id: 'edu-20-7',
            nombre: 'Tasa de variación anual de la matrícula en educación media superior',
            meta2027: 2.5,
            sentido: 'Ascendente',
            unidad: 'Tasa porcentual',
            tipoCalculo: 'variacion',
            valoresAbsolutos: [
                { anio: 2020, resultado: 43800 },
                { anio: 2021, resultado: 44100 },
                { anio: 2022, programado: 44900, resultado: 44700 },
                { anio: 2023, programado: 45400, resultado: 45050 },
                { anio: 2024, programado: 45900, resultado: 46100 }
            ],
            formula: '((Valor del año t - Valor del año t-1) / Valor del año t-1) * 100',
            descripcion: 'Mide el cambio porcentual anual de la matrícula de educación media superior respecto al año inmediato anterior.',
            observacion: 'El resultado 2024 supera la variación programada; conviene revisar si el crecimiento se concentra en planteles con capacidad instalada suficiente.'
        })
    ];
}

function buildTourismIndicators() {
    return [
        buildIndexIndicator({
            id: 'tur-32-1',
            nombre: 'Índice de visitantes nacionales',
            metaIndice2027: 130.0,
            sentido: 'Ascendente',
            unidad: 'Índice base 2021 = 100',
            tipoCalculo: 'indice',
            valoresAbsolutos: [
                { anio: 2021, resultado: 1000000 },
                { anio: 2022, programado: 1060000, resultado: 1080000 },
                { anio: 2023, programado: 1130000, resultado: 1140000 },
                { anio: 2024, programado: 1200000, resultado: 1210000 }
            ],
            formula: '(Visitantes nacionales del año t / Visitantes nacionales de línea base 2021) * 100',
            descripcion: 'Mide el crecimiento acumulado de visitantes nacionales tomando 2021 como base 100. La meta 2027 equivale a incrementar 30% el volumen de visitantes nacionales respecto a la línea base.',
            observacion: 'El resultado 2024 alcanza un índice de 121.0, equivalente a 70% del crecimiento acumulado comprometido hacia la meta 2027.'
        }),
        ...generateDummyIndicators(3, 32)
    ];
}

// Generador de indicadores de prueba
function generateDummyIndicators(count, pNumber) {
    const inds = [];
    const random = createSeededRandom(pNumber * 1009 + count * 9176);

    for (let i = 1; i <= count; i++) {
        const isNoData = random() < 0.1;
        const baseline = Math.floor(random() * 40) + 10;
        const sentido = senses[Math.floor(random() * senses.length)];
        const targetChange = Math.floor(random() * 30) + 10;
        const meta = sentido === 'Descendente'
            ? Math.max(0, baseline - targetChange)
            : sentido === 'Constante'
                ? baseline
                : baseline + Math.floor(random() * 50) + 20;
        
        let result = null;
        if (!isNoData) {
            if (sentido === 'Descendente') {
                result = Math.max(0, baseline - Math.floor(random() * (baseline - meta + 15)));
            } else if (sentido === 'Constante') {
                result = Math.max(0, baseline + Math.floor(random() * 21) - 10);
            } else {
                result = baseline + Math.floor(random() * (meta - baseline + 15));
            }
        }

        inds.push(buildIndicator({
            id: `ind-${pNumber}-${i}`,
            nombre: `Indicador estratégico ${i} para medir el impacto del programa`,
            lineaBase: baseline,
            metaAnual: meta,
            meta2027: meta,
            resultadoAnual: result,
            sentido,
            formula: "(Valor alcanzado en el año t / Valor proyectado para el año t) * 100",
            descripcion: "Este indicador mide el porcentaje de avance respecto a la meta sexenal establecida. Los datos mostrados son demostrativos y requieren validación con la base oficial.",
            observacion: isNoData ? "Sin información reportada en el periodo de evaluación." : "El comportamiento técnico es consistente con lo planeado. Se sugiere mantener el seguimiento trimestral para asegurar el cumplimiento de la meta."
        }));
    }
    return inds;
}

// Generación de los indicadores demostrativos usados por la API local.
const dbPrograms = programCatalog.map(program => {
    const number = program.numero;
    const indicatorCount = 3 + Math.floor(createSeededRandom(number)() * 3);

    return {
        ...program,
        indicadores: number === 20
            ? buildEducationIndicators()
            : number === 32
                ? buildTourismIndicators()
                : generateDummyIndicators(indicatorCount, number)
    };
});

export { dbPrograms as programsData };
