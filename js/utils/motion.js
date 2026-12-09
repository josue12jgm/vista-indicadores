let revealObserver = null;

export function activateMotionMoments(root) {
    revealObserver?.disconnect();
    revealObserver = null;

    const moments = [...root.querySelectorAll('[data-motion-reveal]')];
    if (!moments.length) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        moments.forEach(moment => moment.classList.add('is-revealed'));
        return;
    }

    moments.forEach(moment => moment.classList.add('is-motion-ready'));

    revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            revealObserver?.unobserve(entry.target);
        });
    }, { threshold: 0.28 });

    moments.forEach(moment => revealObserver.observe(moment));
}
