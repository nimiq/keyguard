/* global Constants */

// On this branch, the testnet config is for the public devnet of the NIM bridge, which runs the albatross-next-devnet
// branch of core-rs-albatross.

// @ts-expect-error (ts thinks CONFIG is redeclared in other config files as it doesn't know that only one is active)
const CONFIG = { // eslint-disable-line no-unused-vars
    ALLOWED_ORIGIN: 'https://hub.bridge.nimiq-devnet.com',
    NETWORK: Constants.NETWORK.TEST,
    NIMIQ_NETWORK_ID: 6,
    BTC_NETWORK: 'TEST', // BitcoinConstants is not included in the common bundle
    ROOT_REDIRECT: 'https://wallet.bridge.nimiq-devnet.com',

    POLYGON_CHAIN_ID: 80002,
    NATIVE_USDC_CONTRACT_ADDRESS: '0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582',
    NATIVE_USDC_DOMAIN_NAME: 'USDC', // Circle's test USDC on Amoy, unlike mainnet
    // Empty, as USDT is not available on this network: the official testnet token cannot be used with the gas
    // abstraction. USDT requests are rejected.
    BRIDGED_USDT_CONTRACT_ADDRESS: '',

    // Gasless USDC transfers on Amoy, see https://github.com/NimiqToolbox/gas-abstraction
    /** @type {Array<{ contract: string, relays: string[] }>} */
    POLYGON_GASLESS_DEPLOYMENTS: [{
        contract: '0xe5D40efb4a89F6D3aDd07D8881F4b372f02c8075',
        relays: ['0x6465e47837DB340D8Ac465E2F58cD6c08b275965'],
    }],
    POLYGON_GASLESS_MAX_ACCEPTABLE_FEE: '500000',
    /** @type {string[]} Contracts that cannot move tokens sent to them, in addition to the ones in this config. */
    POLYGON_GASLESS_DENIED_RECIPIENTS: [
        '0xfA9Dabbf3C68a126a627ad48098700DFc6F27c82', // Mock USDT0 of the Amoy deployment, not supported here
    ],

    // Bridge contracts the user may lock NIM in or release NIM from. A lock naming a wrong EVM chain or contract can
    // never be minted or returned, so requests for any other bridge are rejected.
    /** @type {Array<{ nimiqBridge: string, evmChainId: number, evmChainName: string, evmBridge: string }>} */
    NIMIQ_BRIDGES: [{
        nimiqBridge: 'NQ25 4XGL RHUK PCMS PJJS EJMF P8VM 9Q7K Q33N',
        evmChainId: 80002,
        evmChainName: 'Polygon Amoy',
        evmBridge: '0x32A593473F0EFB6077B421244839f82c33CEd3Ca',
    }, {
        nimiqBridge: 'NQ50 S75K 84KN VT94 6MHK 7Q5M YC18 482T TMXE',
        evmChainId: 11155111,
        evmChainName: 'Ethereum Sepolia',
        evmBridge: '0x27Df6696D9FB20Bf2dA3946f2AFbDd98E9E9e575',
    }],
};
