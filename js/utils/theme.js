const EJE_THEMES = [
    { bg: '#8C64D2', color: '#6543A0', light: '#EFE9FA', darkAccent: '#B99AF5', darkSurface: '#2E2248' },
    { bg: '#4F92D8', color: '#2F659F', light: '#E6F0FB', darkAccent: '#76B9F2', darkSurface: '#1A3550' },
    { bg: '#22C55E', color: '#15803D', light: '#F0FDF4', darkAccent: '#4ADE80', darkSurface: '#1A3D2B' },
    { bg: '#E7B957', color: '#8A5D12', light: '#FBF1DC', darkAccent: '#E7B957', darkSurface: '#403420' },
    { bg: '#EE5A9D', color: '#B83370', light: '#FDE8F1', darkAccent: '#F487B9', darkSurface: '#401E35' }
];

const DEFAULT_THEME = EJE_THEMES[EJE_THEMES.length - 1];

export function createThemeByRector(programs) {
    return new Map(
        [...new Set(programs.map(program => program.ejeRector))].map((name, index) => [
            name,
            EJE_THEMES[index % EJE_THEMES.length]
        ])
    );
}

export function getEjeTheme(themeByRector, name) {
    return themeByRector.get(name) || DEFAULT_THEME;
}

export function getShortRectorLabel(themeByRector, name) {
    if (name === 'Ejes Transversales') return 'Eje transversal';

    const index = [...themeByRector.keys()].indexOf(name);
    return index >= 0 ? `Eje ${index + 1}` : name;
}

export function themeStyle(theme) {
    const isDark = typeof document !== 'undefined' &&
        document.documentElement?.getAttribute('data-theme') === 'dark';

    if (isDark) {
        return [
            `--theme-bg:${theme.darkAccent}`,
            `--theme-color:${theme.darkAccent}`,
            `--theme-light:${theme.darkSurface}`,
            `--theme-action-color:${theme.darkSurface}`,
            `--theme-action-text:${theme.darkAccent}`
        ].join(';');
    }

    return [
        `--theme-bg:${theme.bg}`,
        `--theme-color:${theme.color}`,
        `--theme-light:${theme.light}`,
        `--theme-action-color:${theme.color}`,
        '--theme-action-text:#FFFFFF'
    ].join(';');
}
