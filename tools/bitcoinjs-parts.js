// The parts of bitcoinjs-lib, bip32 and ecpair that the Keyguard uses, which `yarn build:bitcoinjs` bundles into
// src/lib/bitcoin/BitcoinJS.js. They are imported as ES modules, such that esbuild can tree-shake out the rest;
// `require()` would bundle their CommonJS builds whole.
/* eslint-disable import/no-extraneous-dependencies */
import {
    networks,
    payments,
    address,
    script,
    Psbt,
} from 'bitcoinjs-lib';
import { BIP32Factory } from 'bip32';
import { ECPairFactory } from 'ecpair';
// Use the package's ES module source instead of its CommonJS build ("main"), such that esbuild can tree-shake out the
// parts of @noble/curves that are not used, like FROST and hash-to-curve.
import * as ecc from '@bitcoinerlab/secp256k1/index';
/* eslint-enable import/no-extraneous-dependencies */

// The factories run a computationally expensive ECC self-test when called, so call them on first use rather than on
// every page that loads this bundle.
let bip32;
let ECPair;

// An ES module can't export getters, so the global is set here instead of by esbuild's --global-name.
window.BitcoinJS = {
    /** @returns {BIP32API} */
    get bip32() {
        if (!bip32) {
            bip32 = BIP32Factory(ecc);
        }
        return bip32;
    },
    networks,
    payments,
    address,
    script,
    Psbt,
    /**
     * Used in swap-iframe to recreate keypairs from stored privatekeys, and to validate signatures
     * @returns {ECPairAPI}
     */
    get ECPair() {
        if (!ECPair) {
            ECPair = ECPairFactory(ecc);
        }
        return ECPair;
    },
};
