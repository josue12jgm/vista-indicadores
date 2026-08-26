import test from 'node:test';
import assert from 'node:assert/strict';
import { COLOR_THEME_STORAGE_KEY, createColorThemeController, resolveColorTheme } from '../js/utils/colorTheme.js';

test('resolveColorTheme respeta la preferencia almacenada', () => {
    assert.equal(resolveColorTheme('dark'), 'dark');
    assert.equal(resolveColorTheme('light'), 'light');
    assert.equal(resolveColorTheme('invalid', true), 'dark');
    assert.equal(resolveColorTheme('invalid', false), 'light');
    assert.equal(resolveColorTheme(null, true), 'dark');
    assert.equal(resolveColorTheme(null, false), 'light');
});

test('createColorThemeController aplica el tema inicial desde la preferencia del sistema', () => {
    const root = { dataset: {}, style: {} };
    const storage = { getItem: () => null, setItem: () => {} };
    const mediaQuery = { matches: true, addEventListener() {}, removeEventListener() {} };

    const controller = createColorThemeController({
        root,
        storage,
        mediaQuery,
        onChange: () => {}
    });

    assert.equal(root.dataset.theme, 'dark');
    assert.equal(root.style.colorScheme, 'dark');
    assert.equal(controller.theme, 'dark');
});

test('createColorThemeController guarda y aplica el toggle', () => {
    const root = { dataset: {}, style: {} };
    const stored = { value: null };
    const storage = {
        getItem: () => stored.value,
        setItem: (_, value) => { stored.value = value; }
    };
    const mediaQuery = { matches: false, addEventListener() {}, removeEventListener() {} };
    let changeCount = 0;

    const controller = createColorThemeController({
        root,
        storage,
        mediaQuery,
        onChange: () => { changeCount++; }
    });

    assert.equal(controller.theme, 'light');
    assert.equal(root.dataset.theme, 'light');

    controller.toggle();
    assert.equal(controller.theme, 'dark');
    assert.equal(root.dataset.theme, 'dark');
    assert.equal(root.style.colorScheme, 'dark');
    assert.equal(stored.value, 'dark');
    assert.equal(changeCount, 1);

    controller.toggle();
    assert.equal(controller.theme, 'light');
    assert.equal(stored.value, 'light');
    assert.equal(changeCount, 2);
});

test('createColorThemeController respeta la preferencia almacenada sobre el sistema', () => {
    const root = { dataset: {}, style: {} };
    const storage = { getItem: () => 'dark', setItem: () => {} };
    const mediaQuery = { matches: false, addEventListener() {}, removeEventListener() {} };

    const controller = createColorThemeController({
        root,
        storage,
        mediaQuery,
        onChange: () => {}
    });

    assert.equal(controller.theme, 'dark');
    assert.equal(root.dataset.theme, 'dark');
});

test('createColorThemeController respeta la preferencia almacenada en dataset del root', () => {
    const root = { dataset: { theme: 'dark' }, style: {} };
    const storage = { getItem: () => null, setItem: () => {} };
    const mediaQuery = { matches: false, addEventListener() {}, removeEventListener() {} };

    const controller = createColorThemeController({
        root,
        storage,
        mediaQuery,
        onChange: () => {}
    });

    assert.equal(controller.theme, 'dark');
});

test('createColorThemeController no persiste cuando se aplica desde el listener del sistema', () => {
    const root = { dataset: {}, style: {} };
    let saved = null;
    const storage = {
        getItem: () => null,
        setItem: (_, value) => { saved = value; }
    };
    let systemHandler;
    const mediaQuery = {
        matches: false,
        addEventListener(_, handler) { systemHandler = handler; },
        removeEventListener() {}
    };

    createColorThemeController({
        root,
        storage,
        mediaQuery,
        onChange: () => {}
    });

    assert.equal(root.dataset.theme, 'light');

    systemHandler({ matches: true });
    assert.equal(root.dataset.theme, 'dark');
    assert.equal(saved, null);
});

test('createColorThemeController limpia el listener del sistema al destruirse', () => {
    const root = { dataset: {}, style: {} };
    let removed = false;
    const storage = { getItem: () => null, setItem: () => {} };
    const mediaQuery = {
        matches: false,
        addEventListener() {},
        removeEventListener() { removed = true; }
    };

    const controller = createColorThemeController({
        root,
        storage,
        mediaQuery,
        onChange: () => {}
    });

    controller.destroy();
    assert.equal(removed, true);
});

test('la clave de almacenamiento del tema es estable', () => {
    assert.equal(COLOR_THEME_STORAGE_KEY, 'sira:color-theme:v1');
});
