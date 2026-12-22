// @ts-expect-error Cannot read types
// Browsers need the file's relative path, as they resolve neither package names nor omitted extensions.
// eslint-disable-next-line import/extensions, import/no-relative-packages
import * as NimiqPoS from '../../node_modules/@nimiq/core/web/index.js';

// Move any defined `Nimiq` global to `NimiqPoW`
// @ts-expect-error window.NimiqPoW is not defined
window.NimiqPoW = window.Nimiq;

// Overwrite the global `Nimiq` with the PoS version
window.Nimiq = NimiqPoS;
