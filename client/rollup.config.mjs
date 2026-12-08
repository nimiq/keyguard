// rollup.config.mjs
export default [
    {
        input: 'build/main.js',
        output: {
            file: 'dist/KeyguardClient.common.js',
            format: 'cjs',
            esModule: true, // Rollup >= 3 only adds the __esModule marker for bundles with a default export by default
            globals: { '@nimiq/rpc': 'rpc' }
        },
        external: [ '@nimiq/rpc' ],
    },
    {
        input: 'build/main.js',
        output: {
            file: 'dist/KeyguardClient.umd.js',
            format: 'umd',
            esModule: true,
            name: 'KeyguardClient',
            globals: { '@nimiq/rpc': 'rpc' }
        },
        external: [ '@nimiq/rpc' ]
    },
    {
        input: 'build/main.js',
        output: {
            file: 'dist/KeyguardClient.es.js',
            format: 'es',
            name: 'KeyguardClient',
            globals: { '@nimiq/rpc': 'rpc' }
        },
        external: [ '@nimiq/rpc' ]
    }
];
