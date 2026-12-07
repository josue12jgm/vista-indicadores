const programTypes = [
    {
        id: 'sectoriales',
        title: 'Programas sectoriales',
        description: 'Consulta de programas por eje rector y eje general.'
    },
    {
        id: 'regionales',
        title: 'Programas regionales',
        description: 'Seguimiento de los programas de desarrollo regional.'
    },
    {
        id: 'especiales',
        title: 'Programas especiales',
        description: 'Consulta de los programas orientados a temáticas específicas.'
    },
    {
        id: 'institucionales',
        title: 'Programas institucionales',
        description: 'Seguimiento de los programas de las dependencias y entidades.'
    }
];

function renderProgramTypeLink(type) {
    return `
        <a class="home-program-link" href="/${type.id}" data-action="select-program-type" data-program-type="${type.id}">
            <span class="home-program-link-copy">
                <strong>${type.title}</strong>
                <span>${type.description}</span>
            </span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false">
                <path d="m9 6 6 6-6 6" />
            </svg>
        </a>`;
}

export function renderLandingView(animate = true) {
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';

    return `
        <section class="home-landing ${animationClass}" aria-labelledby="home-landing-title">
            <div class="home-landing-main">
                <div class="home-introduction">
                    <span class="home-introduction-rule" aria-hidden="true"></span>
                    <p class="home-period">Nayarit · 2021–2027</p>
                    <h2 id="home-landing-title" tabindex="-1">Seguimiento y evaluación del desarrollo estatal</h2>
                    <p>Conoce el avance de los indicadores de los programas derivados del Plan Estatal de Desarrollo 2021–2027.</p>
                    <p>Un espacio de consulta pública para conocer la evolución de los indicadores y los resultados alcanzados respecto a las metas establecidas.</p>
                </div>

                <div class="home-program-access" aria-labelledby="home-program-access-title">
                    <h3 id="home-program-access-title">Consulta de indicadores</h3>
                    <div class="home-program-links">
                        ${programTypes.map(renderProgramTypeLink).join('')}
                    </div>
                </div>
            </div>

            <div class="home-capabilities" aria-label="Capacidades de consulta">
                <div>
                    <h3>Evolución histórica</h3>
                    <p>Consulta el comportamiento de los indicadores a lo largo del tiempo.</p>
                </div>
                <div>
                    <h3>Avance de metas</h3>
                    <p>Conoce los valores observados respecto a las metas establecidas.</p>
                </div>
                <div>
                    <h3>Descarga de información</h3>
                    <p>Accede a los datos disponibles para su consulta y análisis.</p>
                </div>
            </div>
        </section>`;
}
