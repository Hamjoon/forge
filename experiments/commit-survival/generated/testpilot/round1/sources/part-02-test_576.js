let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.prepareFull', function(done) {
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