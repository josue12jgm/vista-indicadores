export function renderMethodologyView(animate = true) {
    const animationClass = animate ? 'fade-in' : 'no-enter-animation';

    return `
        <section class="methodology-page ${animationClass}" aria-labelledby="methodology-heading">
            <header class="methodology-hero">
                <h1 id="methodology-heading" tabindex="-1">Metodología de cálculo</h1>
                <p>Consulta cómo se obtienen el cumplimiento anual y el avance hacia la Meta 2027.</p>
            </header>

            <div class="methodology-notice" role="note">
                <strong>Metodología técnica vigente</strong>
                <p>Las fórmulas reflejan la implementación actual del sistema y están pendientes de validación metodológica institucional.</p>
            </div>

            <section class="methodology-section" aria-labelledby="methodology-variables">
                <div class="methodology-section-heading">
                    <span>Variables</span>
                    <h2 id="methodology-variables">Datos utilizados en las fórmulas</h2>
                </div>
                <dl class="methodology-variables">
                    <div><dt>R</dt><dd>Resultado anual observado</dd></div>
                    <div><dt>M</dt><dd>Meta anual programada</dd></div>
                    <div><dt>B</dt><dd>Línea base</dd></div>
                    <div><dt>T</dt><dd>Meta 2027</dd></div>
                </dl>
            </section>

            <section class="methodology-section" aria-labelledby="annual-progress-heading">
                <div class="methodology-section-heading">
                    <span>Cálculo 1</span>
                    <h2 id="annual-progress-heading">Cumplimiento anual</h2>
                    <p>Compara el resultado observado con la meta programada del ejercicio.</p>
                </div>
                <div class="methodology-formula-grid">
                    <article class="methodology-formula-card is-ascending">
                        <span>Ascendente</span>
                        <p>Un valor mayor representa un mejor desempeño.</p>
                        <code>(R / M) × 100</code>
                    </article>
                    <article class="methodology-formula-card is-descending">
                        <span>Descendente</span>
                        <p>Un valor menor representa un mejor desempeño.</p>
                        <code>(M / R) × 100</code>
                    </article>
                    <article class="methodology-formula-card is-constant">
                        <span>Constante</span>
                        <p>Se mide la cercanía del resultado respecto de la meta anual.</p>
                        <code>[1 - |R - M| / max(|M|, 1)] × 100</code>
                    </article>
                </div>
                <div class="methodology-example">
                    <strong>Ejemplo ascendente</strong>
                    <span>Meta anual: 100</span>
                    <span>Resultado: 80</span>
                    <span class="methodology-example-result">Cumplimiento: 80.0%</span>
                </div>
                <p class="methodology-note">Cuando la meta anual es negativa, el cálculo usa la distancia direccional respecto de la meta para conservar el sentido ascendente o descendente.</p>
            </section>

            <section class="methodology-section" aria-labelledby="target-progress-heading">
                <div class="methodology-section-heading">
                    <span>Cálculo 2</span>
                    <h2 id="target-progress-heading">Avance hacia Meta 2027</h2>
                    <p>Mide el recorrido del resultado anual desde la línea base hasta la meta sexenal.</p>
                </div>
                <div class="methodology-formula-grid">
                    <article class="methodology-formula-card is-ascending">
                        <span>Ascendente</span>
                        <p>El resultado avanza al incrementarse desde la línea base.</p>
                        <code>[(R - B) / (T - B)] × 100</code>
                    </article>
                    <article class="methodology-formula-card is-descending">
                        <span>Descendente</span>
                        <p>El resultado avanza al disminuir desde la línea base.</p>
                        <code>[(B - R) / (B - T)] × 100</code>
                    </article>
                    <article class="methodology-formula-card is-constant">
                        <span>Constante</span>
                        <p>La implementación vigente requiere T informado, aunque mide la cercanía respecto de la línea base.</p>
                        <code>[1 - |R - B| / max(|B|, 1)] × 100</code>
                    </article>
                </div>
                <div class="methodology-example">
                    <strong>Ejemplo ascendente</strong>
                    <span>Línea base: 50</span>
                    <span>Meta 2027: 100</span>
                    <span>Resultado: 80</span>
                    <span class="methodology-example-result">Avance: 60.0%</span>
                </div>
            </section>

            <section class="methodology-section methodology-rules" aria-labelledby="methodology-rules-heading">
                <div class="methodology-section-heading">
                    <span>Reglas generales</span>
                    <h2 id="methodology-rules-heading">Tratamiento y presentación</h2>
                </div>
                <ul>
                    <li>Se utiliza el último periodo que tenga un resultado reportado.</li>
                    <li>Los porcentajes se presentan con un decimal y se limitan al intervalo de 0% a 150%.</li>
                    <li>Las tarjetas de programa muestran conteos. El avance hacia la Meta 2027 se presenta por indicador.</li>
                    <li>El cero es un resultado válido. Si una meta anual es cero, solo la coincidencia con un resultado cero equivale a 100%.</li>
                    <li>En indicadores descendentes, un resultado cero con una meta distinta de cero se representa como 150%.</li>
                    <li>Si faltan datos indispensables o no existe un rango calculable, el avance se muestra sin dato.</li>
                    <li>Para sentidos ascendente y descendente, si la línea base y la Meta 2027 coinciden, solo un resultado igual recibe 100%.</li>
                </ul>
            </section>

            <section class="methodology-section" aria-labelledby="methodology-status-heading">
                <div class="methodology-section-heading">
                    <span>Clasificación</span>
                    <h2 id="methodology-status-heading">Semáforo de cumplimiento anual</h2>
                    <p>El semáforo utiliza únicamente el cumplimiento anual; no considera el avance hacia Meta 2027.</p>
                </div>
                <div class="methodology-status-grid">
                    <div class="methodology-status status-red"><strong>Rezago</strong><span>Menor que 60%</span></div>
                    <div class="methodology-status status-yellow"><strong>Atención</strong><span>De 60% a menos de 90%</span></div>
                    <div class="methodology-status status-green"><strong>Cumple</strong><span>90% o superior</span></div>
                    <div class="methodology-status status-gray"><strong>Sin dato</strong><span>No existe un cálculo válido</span></div>
                </div>
            </section>
        </section>`;
}
