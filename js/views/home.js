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
            <div class="home-landing-main home-hero" data-enter>
                <div class="home-introduction">
                    <h1 id="home-landing-title" tabindex="-1"><span class="home-period">Nayarit · 2021–2027</span>Seguimiento y evaluación del desarrollo estatal</h1>
                    <p class="home-lead">Consulta metas, resultados e históricos de los programas publicados por la fuente oficial.</p>
                </div>

                <div class="home-program-directory" aria-labelledby="home-program-directory-title">
                    <div class="home-program-directory-heading">
                        <h2 id="home-program-directory-title">Consulta de indicadores</h2>
                    </div>
                    <div class="home-program-links">
                        ${programTypes.map(renderProgramTypeLink).join('')}
                    </div>
                </div>
            </div>

            <div class="home-capabilities" aria-labelledby="home-capabilities-title">
                <div class="home-capabilities-copy">
                    <h2 id="home-capabilities-title">De la meta al resultado</h2>
                    <p>Cada ficha reúne el dato programado, el resultado observado y su recorrido hacia la Meta 2027.</p>
                    <a class="home-text-link" href="/metodologia" data-action="select-section" data-section="metodologia">Ver metodología</a>
                </div>
                <div class="home-capability-visual" role="img" aria-label="Comparación de meta programada y resultado observado a través del tiempo">
                    <div class="home-chart-legend">
                        <span><i class="is-target"></i> Meta programada</span>
                        <span><i class="is-result"></i> Resultado observado</span>
                    </div>
                    <svg viewBox="0 0 640 300" fill="none" aria-hidden="true" focusable="false">
                        <path class="home-chart-grid" d="M40 40H610M40 110H610M40 180H610M40 250H610" />
                        <path class="home-chart-target" d="M40 218C125 202 158 170 232 164C310 158 359 121 433 110C507 99 544 79 610 60" />
                        <path class="home-chart-result" d="M40 236C111 222 169 197 232 192C302 186 371 166 433 142C500 116 555 118 610 89" />
                        <g class="home-chart-dots">
                            <circle cx="40" cy="236" r="6" />
                            <circle cx="232" cy="192" r="6" />
                            <circle cx="433" cy="142" r="6" />
                            <circle cx="610" cy="89" r="6" />
                        </g>
                    </svg>
                </div>
                <div class="home-capability-list">
                    <div>
                        <h3>Evolución histórica</h3>
                        <p>Revisa el comportamiento reportado a lo largo del tiempo.</p>
                    </div>
                    <div>
                        <h3>Avance de metas</h3>
                        <p>Compara el resultado observado con los valores programados.</p>
                    </div>
                    <div>
                        <h3>Descarga de información</h3>
                        <p>Obtén fichas técnicas e históricos CSV por programa.</p>
                    </div>
                </div>
            </div>
        </section>`;
}
