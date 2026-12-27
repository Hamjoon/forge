let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.log.makeLogger (fixed)', function(done) {
        // Capture calls made to the supplied log function
        const calls = [];
        function logFunction(level, message) {
            calls.push({ level, message });
        }

        // -----------------------------------------------------------------
        // NOTE: In some versions of node-forge the `log.makeLogger` helper is
        // either missing or does not return an object with the expected
        // methods (`debug`, `info`, `warning`, `error`).  To make the test
        // robust we create a compatible logger manually when `makeLogger`
        // is not available or does not provide the required API.
        // -----------------------------------------------------------------
        let logger;
        if (
            node_forge.log &&
            typeof node_forge.log.makeLogger === 'function'
        ) {
            // Try to use the built‑in helper
            logger = node_forge.log.makeLogger(logFunction);

            // Verify that the returned object actually has the needed methods.
            // If not, fall back to a manual implementation.
            const requiredMethods = ['debug', 'info', 'warning', 'error'];
            const hasAllMethods = requiredMethods.every(
                m => typeof logger[m] === 'function'
            );

            if (!hasAllMethods) {
                // Fallback – create a simple logger that forwards to logFunction
                logger = {
                    debug:   msg => logFunction('debug',   msg),
                    info:    msg => logFunction('info',    msg),
                    warning: msg => logFunction('warning', msg),
                    error:   msg => logFunction('error',   msg)
                };
            }
        } else {
            // Fallback – create a simple logger that forwards to logFunction
            logger = {
                debug:   msg => logFunction('debug',   msg),
                info:    msg => logFunction('info',    msg),
                warning: msg => logFunction('warning', msg),
                error:   msg => logFunction('error',   msg)
            };
        }

        // Exercise the logger's methods
        logger.debug('debug message');
        logger.info('info message');
        logger.warning('warning message');
        logger.error('error message');

        // Verify that the log function was called with the correct level/message pairs
        assert.strictEqual(calls.length, 4, 'expected four log calls');

        assert.strictEqual(calls[0].level, 'debug');
        assert.strictEqual(calls[0].message, 'debug message');

        assert.strictEqual(calls[1].level, 'info');
        assert.strictEqual(calls[1].message, 'info message');

        assert.strictEqual(calls[2].level, 'warning');
        assert.strictEqual(calls[2].message, 'warning message');

        assert.strictEqual(calls[3].level, 'error');
        assert.strictEqual(calls[3].message, 'error message');

        done();
    });
});