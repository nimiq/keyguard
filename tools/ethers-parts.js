// The parts of ethers that the Keyguard uses, which `yarn build:ethers` bundles into src/lib/polygon/EthersJS.js.
// They are re-exported as an ES module, such that esbuild can tree-shake out the rest; `require('ethers')` would
// bundle its CommonJS build whole.
/* eslint-disable import/no-extraneous-dependencies */
export {
    HDNodeWallet,
    MaxUint256,
    ZeroAddress,
    getAddress,
    isAddress,
    toBeHex,
    // Only used in the specs
    Signature,
    TypedDataEncoder,
    verifyTypedData,
} from 'ethers';
/* eslint-enable import/no-extraneous-dependencies */
