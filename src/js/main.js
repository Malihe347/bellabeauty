import { installGlobalErrorHandlers } from './ui.js';
import { initHero } from './hero.js';
import { initServices } from './services.js';
import { initGallery } from './gallery.js';
import { initChrome } from './chrome.js';

installGlobalErrorHandlers();
initChrome({ heroSelector: '[data-hero]' });
initHero();
initServices();
initGallery();
