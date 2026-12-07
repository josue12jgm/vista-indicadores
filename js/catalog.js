/** Catálogo institucional usado para construir la navegación sin consultar la API. */
export const DEFAULT_PROGRAM_TYPE = 'sectoriales';

export const PROGRAM_TYPES = Object.freeze([
    Object.freeze({ id: 'sectoriales', apiValue: 'sectorial', label: 'Programas sectoriales', shortLabel: 'Sectoriales', hierarchical: true }),
    Object.freeze({ id: 'regionales', apiValue: 'regional', label: 'Programas regionales', shortLabel: 'Regionales', hierarchical: false }),
    Object.freeze({ id: 'especiales', apiValue: 'especial', label: 'Programas especiales', shortLabel: 'Especiales', hierarchical: false }),
    Object.freeze({ id: 'institucionales', apiValue: 'institucional', label: 'Programas institucionales', shortLabel: 'Institucionales', hierarchical: false })
]);

export function getProgramType(type) {
    return PROGRAM_TYPES.find(item => item.id === type) || null;
}

export function createProgramKey(type, id) {
    return `${type}:${id}`;
}

const ejeRectorAliases = new Map([
    ['Desarrollo Regional Sostenible para el Bienestar', 'Desarrollo Regional Sostenible']
]);

export function normalizeEjeRector(value) {
    return ejeRectorAliases.get(value) || value;
}

const catalogEntries = [
    "Gobernanza, Seguridad y Cultura de la Legalidad / Gobierno Eficiente / 1 / Eficiencia y eficacia en el gasto público",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Gobierno Eficiente / 2 / Transparencia y rendición de cuentas",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Gobierno Eficiente / 3 / Política estatal anticorrupción",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Gobierno Eficiente / 4 / Calidad e innovación gubernamental",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Gobierno Eficiente / 5 / Evaluación al desempeño gubernamental",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Gobierno Eficiente / 6 / Gerencia pública",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 7 / Seguridad ciudadana",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 8 / Confianza ciudadana en las policías",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 9 / Profesionalización de los cuerpos policiacos",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 10 / Modernización y uso de tecnología para mejorar la seguridad ciudadana",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 11 / Honestidad y transparencia en las dependencias encargadas de la seguridad",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 12 / Derechos Humanos",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 13 / Dignificación del sistema penitenciario",
    "Gobernanza, Seguridad y Cultura de la Legalidad / Seguridad y Justicia / 14 / Mejora Regulatoria",
    "Disminuir la Pobreza y Desigualdad / Desigualdades / 15 / Incremento del bienestar de los nayaritas",
    "Disminuir la Pobreza y Desigualdad / Desigualdades / 16 / Vivienda digna para personas en extrema pobreza",
    "Disminuir la Pobreza y Desigualdad / Desigualdades / 17 / Dotar de servicios públicos a las zonas de pobreza extrema",
    "Disminuir la Pobreza y Desigualdad / Desigualdades / 18 / Seguridad alimentaria, hambre cero, mejor salud",
    "Disminuir la Pobreza y Desigualdad / Salud / 19 / Atención a la salud pública",
    "Disminuir la Pobreza y Desigualdad / Educación / 20 / Disminuir el rezago educativo",
    "Disminuir la Pobreza y Desigualdad / Identidad / 21 / Equidad y justicia social para los más vulnerables",
    "Disminuir la Pobreza y Desigualdad / Identidad / 22 / Arte y Cultura",
    "Disminuir la Pobreza y Desigualdad / Identidad / 23 / Deporte",
    "Desarrollo Regional Sostenible / Infraestructura y Ordenamiento Territorial / 24 / Servicios públicos de calidad",
    "Desarrollo Regional Sostenible / Infraestructura y Ordenamiento Territorial / 25 / Infraestructura estratégica para el desarrollo",
    "Desarrollo Regional Sostenible / Infraestructura y Ordenamiento Territorial / 26 / Protección Civil",
    "Desarrollo Regional Sostenible / Recursos Naturales / 27 / Medio ambiente sostenible",
    "Desarrollo Regional Sostenible / Movilidad / 28 / Desarrollo urbano y movilidad incluyente",
    "Desarrollo Regional Sostenible / Movilidad / 29 / Ordenamiento Territorial",
    "Competitividad, Crecimiento Económico y Empleo / Reactivación Económica / 30 / Diversificación económica y agroalimentaria competitiva",
    "Competitividad, Crecimiento Económico y Empleo / Reactivación Económica / 31 / Fomentar e impulsar el emprendimiento",
    "Competitividad, Crecimiento Económico y Empleo / Reactivación Económica / 32 / Fortalecimiento y desarrollo turístico sostenible y social",
    "Competitividad, Crecimiento Económico y Empleo / Reactivación Económica / 33 / Atracción de inversiones y talento",
    "Competitividad, Crecimiento Económico y Empleo / Innovación Productiva / 34 / Vinculación y articulación del sistema de innovación",
    "Competitividad, Crecimiento Económico y Empleo / Innovación Productiva / 35 / Desarrollo integral de ciencia, tecnología e innovación para la competitividad",
    "Competitividad, Crecimiento Económico y Empleo / Desarrollo Regional / 36 / Desarrollo regional socioeconómico incluyente",
    "Competitividad, Crecimiento Económico y Empleo / Desarrollo Regional / 37 / Justicia laboral y mayor productividad",
    "Ejes Transversales / Igualdad e Inclusión / 38 / Para la Igualdad entre Mujeres y Hombres",
    "Ejes Transversales / Igualdad e Inclusión / 39 / Para prevenir, atender, sancionar y erradicar la violencia contra las Mujeres",
    "Ejes Transversales / Igualdad e Inclusión / 40 / Para la No Discriminación"
];

export const programCatalog = Object.freeze(catalogEntries.map(entry => {
    const [ejeRector, ejeGeneral, numero, nombre] = entry.split(' / ');

    return Object.freeze({
        id: Number(numero),
        tipo: DEFAULT_PROGRAM_TYPE,
        key: createProgramKey(DEFAULT_PROGRAM_TYPE, numero),
        ejeRector,
        ejeGeneral,
        numero: Number(numero),
        nombre
    });
}));
