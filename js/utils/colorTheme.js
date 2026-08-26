export const COLOR_THEME_STORAGE_KEY = 'sira:color-theme:v1';

const VALID_THEMES = new Set(['light', 'dark']);

export function resolveColorTheme(storedTheme, prefersDark = false) {
    return VALID_THEMES.has(storedTheme) ? storedTheme : (prefersDark ? 'dark' : 'light');
}

export function createColorThemeController({
    root = document.documentElement,
    storage = window.localStorage,
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)'),
    onChange = () => {}
} = {}) {
    let explicitTheme = readStoredTheme(storage);
    let currentTheme = resolveColorTheme(explicitTheme || root.dataset.theme, mediaQuery.matches);

    function apply(theme, persist = true) {
        if (!VALID_THEMES.has(theme)) return currentTheme;

        currentTheme = theme;
        root.dataset.theme = theme;
        root.style.colorScheme = theme;

        if (persist) {
            explicitTheme = theme;
            writeStoredTheme(storage, theme);
        }

        onChange(theme);
        return theme;
    }

    function toggle() {
        return apply(currentTheme === 'dark' ? 'light' : 'dark');
    }

    function handleSystemChange(event) {
        if (!explicitTheme) apply(event.matches ? 'dark' : 'light', false);
    }

    root.dataset.theme = currentTheme;
    root.style.colorScheme = currentTheme;
    mediaQuery.addEventListener?.('change', handleSystemChange);

    return {
        get theme() {
            return currentTheme;
        },
        toggle,
        destroy() {
            mediaQuery.removeEventListener?.('change', handleSystemChange);
        }
    };
}

function readStoredTheme(storage) {
    try {
        const theme = storage?.getItem(COLOR_THEME_STORAGE_KEY);
        return VALID_THEMES.has(theme) ? theme : null;
    } catch {
        return null;
    }
}

function writeStoredTheme(storage, theme) {
    try {
        storage?.setItem(COLOR_THEME_STORAGE_KEY, theme);
    } catch {
        // The selected theme still applies when storage is unavailable.
    }
}
