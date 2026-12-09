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

function renderProgramTypeLink(type, index) {
    return `
        <a class="home-program-link" href="/${type.id}" data-action="select-program-type" data-program-type="${type.id}">
            <span class="home-program-index" aria-hidden="true">0${index + 1}</span>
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
                    <p class="home-period">Nayarit · 2021–2027</p>
                    <h1 id="home-landing-title" tabindex="-1">Seguimiento y evaluación del desarrollo estatal</h1>
                    <p class="home-lead">Consulta metas, resultados e históricos de los 40 programas derivados del Plan Estatal de Desarrollo.</p>
                    <div class="home-actions">
                        <a class="action-button action-button--primary home-primary-action" href="#consulta-indicadores">Consultar indicadores</a>
                        <a class="home-text-link" href="/metodologia" data-action="select-section" data-section="metodologia">Ver metodología</a>
                    </div>
                    <p class="home-proof">Información pública organizada por eje, programa e indicador.</p>
                </div>

                <div class="home-product-visual" role="img" aria-label="Vista de SIRA con programas organizados para consultar sus indicadores">
                    <div class="home-product-window">
                        <div class="home-product-toolbar">
                            <span class="home-product-mark">SIRA</span>
                            <span>Programas sectoriales</span>
                        </div>
                        <div class="home-product-body">
                            <div class="home-product-sidebar" aria-hidden="true">
                                <span class="is-active"></span>
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>
                            <div class="home-product-content">
                                <div class="home-product-route">Eje rector <span aria-hidden="true">/</span> Programa</div>
                                <strong>Seguimiento por programa</strong>
                                <div class="home-product-list">
                                    <span><b>02</b> Transparencia y rendición de cuentas</span>
                                    <span><b>19</b> Atención a la salud pública</span>
                                    <span><b>27</b> Medio ambiente sostenible</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="home-result-card">
                        <span>Plan Estatal</span>
                        <strong>40 programas</strong>
                        <small>4 rutas de consulta</small>
                    </div>
                </div>
            </div>

            <div class="home-program-access" id="consulta-indicadores" aria-labelledby="home-program-access-title">
                <div class="home-section-heading">
                    <h2 id="home-program-access-title">Consulta de indicadores</h2>
                    <p>Elige la estructura que necesitas. Cada ruta conserva el contexto del programa hasta sus datos y descargas.</p>
                </div>
                <div class="home-program-directory">
                    <div class="home-program-links">
                        ${programTypes.map(renderProgramTypeLink).join('')}
                    </div>
                </div>
            </div>

            <div class="home-capabilities" aria-labelledby="home-capabilities-title" data-motion-reveal data-moment="line-carries-colour">
                <div class="home-capabilities-copy">
                    <h2 id="home-capabilities-title">De la meta al resultado</h2>
                    <p>Cada ficha reúne el dato programado, el resultado observado y su recorrido hacia la Meta 2027.</p>
                    <a class="home-text-link" href="/sectoriales" data-action="select-program-type" data-program-type="sectoriales">Consultar programas sectoriales</a>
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
