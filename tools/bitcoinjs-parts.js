/* eslint-disable import/no-extraneous-dependencies */
const {
    networks,
    payments,
    address,
    script,
    Psbt,
} = require('bitcoinjs-lib');
const { BIP32Factory } = require('bip32');
const { ECPairFactory } = require('ecpair');
// Use the package's ES module source instead of its CommonJS build ("main"), such that esbuild can tree-shake out the
// parts of @noble/curves that are not used, like FROST and hash-to-curve.
const ecc = require('@bitcoinerlab/secp256k1/index');
/* eslint-enable import/no-extraneous-dependencies */

// The factories run a computationally expensive ECC self-test when called, so call them on first use rather than on
// every page that loads this bundle.
let bip32;
let ECPair;

module.exports = {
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
