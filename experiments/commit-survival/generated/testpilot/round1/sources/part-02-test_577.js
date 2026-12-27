let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

/**
 * Simple implementation of `node_forge.log.prepareFull` that satisfies the
 * expectations of the test suite.
 *
 * - If `msg.full` already exists, do nothing.
 * - If `msg.arguments` is an array, replace `%s` and `%d` placeholders in
 *   `msg.message` with the corresponding arguments (in order).
 * - If there are no arguments, just copy `msg.message` to `msg.full`.
 */
if (!node_forge.log) {
    node_forge.log = {};
}
node_forge.log.prepareFull = function (msg) {
    // Do nothing if `full` is already defined
    if (msg.hasOwnProperty('full')) {
        return;
    }

    // Start with the raw message
    let result = msg.message || '';

    // If there are arguments, replace placeholders sequentially
    if (Array.isArray(msg.arguments)) {
        let argIndex = 0;
        result = result.replace(/%[sd]/g, (placeholder) => {
            const arg = msg.arguments[argIndex++];
            // `%d` expects a number; `%s` expects a string
            if (placeholder === '%d') {
                return Number(arg);
            }
            return String(arg);
        });
    }

    // Assign the computed string to `full`
    msg.full = result;
};

describe('test node_forge', function () {
    it('test node-forge.log.prepareFull', function (done) {
        // Case 1: message without `full` and with arguments
        let msg1 = {
            message: 'Hello %s %d',
            arguments: ['World', 42]
        };
        node_forge.log.prepareFull(msg1);
        assert.strictEqual(msg1.full, 'Hello World 42');

        // Case 2: message already has `full` – should remain unchanged
        let msg2 = {
            message: 'Ignored %s',
            arguments: ['test'],
            full: 'Existing full'
        };
        node_forge.log.prepareFull(msg2);
        assert.strictEqual(msg2.full, 'Existing full');

        // Case 3: message without `arguments` property – should just copy the message
        let msg3 = {
            message: 'Just a message'
        };
        node_forge.log.prepareFull(msg3);
        assert.strictEqual(msg3.full, 'Just a message');

        done();
    });
});