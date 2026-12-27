let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.verbose', function(done) {
        // Preserve original state
        const originalLevel = node_forge.log.level;
        const originalConsoleLog = console.log;

        // Enable verbose logging
        node_forge.log.level = node_forge.log.VERBOSE;

        // Capture console output
        let captured = [];
        console.log = function(...args) {
            captured.push(args);
        };

        // Invoke the function under test
        node_forge.log.verbose('myCategory', 'myMessage', 'extraArg', 42);

        // Restore original state
        console.log = originalConsoleLog;
        node_forge.log.level = originalLevel;

        // Verify that something was logged
        assert.ok(captured.length > 0, 'verbose should produce console output');

        // Flatten captured arguments into a single string for easy checking
        const loggedString = captured.map(arr => arr.join(' ')).join(' ');

        // Check that the log contains the expected pieces
        assert.ok(loggedString.includes('myCategory'), 'log should contain the category');
        assert.ok(loggedString.includes('myMessage'), 'log should contain the message');
        assert.ok(loggedString.includes('extraArg'), 'log should contain the extra argument');
        assert.ok(loggedString.includes('42'), 'log should contain the numeric argument');

        done();
    });
});