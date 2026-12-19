// @ts-expect-error Cannot read types
import * as NimiqPoS from '../../node_modules/@nimiq/core/web/index.js';

// Move any defined `Nimiq` global to `NimiqPoW`
// @ts-expect-error window.NimiqPoW is not defined
window.NimiqPoW = window.Nimiq;

// Overwrite the global `Nimiq` with the PoS version
window.Nimiq = NimiqPoS;

/** @type {Promise<void>} */
let cryptoWorkerPreload;

/**
 * Starts @nimiq/core's crypto worker ahead of its first use. Note that otpKdf is the only crypto method @nimiq/core
 * runs in a worker, as it's quite expensive and is used in every request for unlocking the Key. The worker is loaded
 * on the first call of otpKdf.
 * We call otpKdf with the smallest values that Argon2 accepts. Errors are ignored, as the actual use reports them.
 * Repeated calls return the promise of the first call, so the method can safely be called multiple times.
 * @returns {Promise<void>}
 */
window.preloadNimiqCryptoWorker = () => {
    cryptoWorkerPreload = cryptoWorkerPreload || NimiqPoS.CryptoUtils.otpKdf(
        /* message */ new Uint8Array(4),
        /* key */ new Uint8Array(0),
        /* salt */ new Uint8Array(8),
        /* iterations */ 1,
    ).then(() => {}).catch(() => {});
    return cryptoWorkerPreload;
};
