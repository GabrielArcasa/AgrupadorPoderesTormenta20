import { ToggleInjector } from './toggle-injector.mjs';
import PowerFolderManager from './power-folder-manager.mjs';
import { CSSInjector } from './css-injector.mjs';
import './template-override.mjs';

Hooks.once('init', () => {
    window.PowerFolderManager = PowerFolderManager;
    window.ToggleInjector = ToggleInjector;
});

Hooks.once('ready', () => {
    CSSInjector.init();
    ToggleInjector.init();
});
