const EJE_THEMES = [
    { bg: '#E7B957', color: '#8A5D12', light: '#FBF1DC', text: '#172033' },
    { bg: '#4F92D8', color: '#2F659F', light: '#E6F0FB', text: '#172033' },
    { bg: '#22C55E', color: '#15803D', light: '#F0FDF4', text: '#172033' },
    { bg: '#EE5A9D', color: '#B83370', light: '#FDE8F1', text: '#172033' },
    { bg: '#8C64D2', color: '#6543A0', light: '#EFE9FA', text: '#172033' }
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
    return `--theme-bg:${theme.bg};--theme-color:${theme.color};--theme-light:${theme.light};--theme-text:${theme.text};--theme-border:${theme.color}20`;
}
