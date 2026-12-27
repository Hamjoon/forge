let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.error', function(done) {
        // Save the original logMessage implementation
        const originalLogMessage = node_forge.log.logMessage;
        let captured = null;

        // Stub logMessage to capture the message object
        node_forge.log.logMessage = function(msg) {
            captured = msg;
        };

        // Call the function under test
        node_forge.log.error('myCategory', 'myMessage', 42, 'extra');

        // Restore the original implementation
        node_forge.log.logMessage = originalLogMessage;

        // Verify the captured message
        try {
            assert.ok(captured, 'forge.log.logMessage should have been called');
            assert.strictEqual(captured.category, 'myCategory');
            assert.strictEqual(captured.message, 'myMessage');
            assert.deepStrictEqual(captured['arguments'], [42, 'extra']);
            assert.ok(captured.timestamp instanceof Date, 'timestamp should be a Date');
            // The level is usually set on the function; fall back to 'error' if not present
            const expectedLevel = node_forge.log.error.level || 'error';
            assert.strictEqual(captured.level, expectedLevel);
            done();
        } catch (err) {
            done(err);
        }
    });
});