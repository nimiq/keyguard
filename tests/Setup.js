// The ServiceWorker is not built for the tests. Without this, its registration in common.js fails with a 404, which
// newer Jasmine versions report as an unhandled promise rejection, failing the test run.
Object.defineProperty(navigator, 'serviceWorker', { value: undefined });

// jasmine-browser-runner does not print the browser console. In a browser under WebDriver control, as with `yarn test`,
// pass messages logged during a spec on to jasmine.debugLog, which adds them to the results of failed specs, where they
// are printed as "Debug logs". With `yarn test:serve`, the console stays as is, so that the devtools still show where
// each message was logged.
if (navigator.webdriver) {
    for (const method of /** @type {const} */ (['debug', 'log', 'info', 'warn', 'error'])) {
        const log = console[method];
        console[method] = (...args) => {
            log.apply(console, args);
            try {
                const formattedArgs = args.map(arg => (arg instanceof Error
                    ? `${arg}\n${arg.stack}`
                    : typeof arg === 'string'
                        ? arg
                        : jasmine.pp(arg)));
                jasmine.debugLog(`${method.toUpperCase()}: ${formattedArgs.join(' ')}`);
            } catch (e) {
                // Not within a spec
            }
        };
    }
}
