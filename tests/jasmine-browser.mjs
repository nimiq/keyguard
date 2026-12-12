// Configuration for jasmine-browser-runner, see https://jasmine.github.io/api/browser-runner/edge/Configuration.html
import { globSync } from 'node:fs';
import path from 'node:path';

// jasmine-browser-runner starts the browsers via selenium-webdriver, which runs Selenium Manager to find their drivers.
// Opt out of the usage statistics it sends to plausible.io.
process.env.SE_AVOID_STATS = 'true';

/**
 * Our source files are classic scripts which depend on each other via globals, and thus need to be loaded in a stable
 * order. jasmine-browser-runner's globbing returns files in arbitrary order, therefore we expand the globs ourselves,
 * sorted alphabetically within each glob, de-duplicated, and pass the resulting list of files on.
 * @param {string[]} patterns
 * @param {(file: string) => boolean} [filter]
 * @returns {string[]}
 */
function expand(patterns, filter = () => true) {
    /** @type {Set<string>} */
    const files = new Set();
    for (const pattern of patterns) {
        // Use forward slashes on Windows, too: the filter expects them, and jasmine-browser-runner's globbing reads
        // backslashes as escape characters.
        for (const file of globSync(pattern).map(match => match.replaceAll(path.sep, '/')).sort()) {
            if (filter(file)) files.add(file);
        }
    }
    return [...files];
}

export default {
    // The whole project directory is served, such that the files imported by Nimiq.mjs from node_modules/@nimiq/core
    // are available.
    srcDir: '.',
    srcFiles: expand([
        'tests/Setup.js', // Must be loaded before common.js
        'src/lib/Observable.js', // Force load of Observable before global use in I18n.
        'src/lib/*.js', // Force load of lib files before components and common.js
        'src/request/TopLevelApi.js', // Force load of TopLevelApi before BitcoinEnabledTopLevelApi
        'src/lib/bitcoin/*.js',
        'node_modules/ethers/dist/ethers.umd.js',
        'src/components/BackupCodesIllustrationBase.js', // Force load of parent class before others that extend it
        'src/**/*.js',
    ], file => !/^src\/(config\/config\.(?!local\.)[^/]+\.js|request\/.+\/index\.js|redirect\.js)$/.test(file)),
    specDir: '.',
    // Loaded as ES module, i.e. deferred until after all classic scripts. ES modules in srcFiles would be skipped by
    // jasmine-browser-runner, unless modulesWithSideEffectsInSrcFiles is set, which however defers all classic scripts.
    helpers: [
        'src/lib/Nimiq.mjs',
    ],
    specFiles: expand([
        'tests/**/*.spec.js',
    ]),
    env: {
        random: true,
    },
    browser: {
        name: 'headlessFirefox',
    },
};
