import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHistoryCsv, historyCsvFileName } from '../js/utils/csv.js';

test('exporta únicamente año, programado y resultado en CSV para Excel', () => {
    const csv = buildHistoryCsv([
        { anio: 2021, tipo: 'base', resultado: 4.2, valorResultado: 4200 },
        { anio: 2022, programado: 0, resultado: null },
        { anio: 2023, programado: 3.9, resultado: 4.2 },
        { anio: 2024 }
    ]);

    assert.deepEqual([...csv.slice(0, 2)], [0xFF, 0xFE]);
    assert.equal(
        new TextDecoder('utf-16le').decode(csv),
        'sep=;\r\nAño;Programado;Resultado\r\n2021;;4.2\r\n2022;0;\r\n2023;3.9;4.2'
    );
});

test('usa el nombre legible del indicador y reemplaza caracteres inválidos', () => {
    assert.equal(
        historyCsvFileName('Tasa de analfabetismo en población de 15 años y más'),
        'Tasa de analfabetismo en población de 15 años y más.csv'
    );
    assert.equal(
        historyCsvFileName('Cobertura / avance: 2024?'),
        'Cobertura - avance- 2024-.csv'
    );
});
