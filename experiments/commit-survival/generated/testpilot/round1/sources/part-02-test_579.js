let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.info', function(done) {
        const originalLog = console.log;
        let logged = null;
        console.log = function(...args) {
            logged = args.join(' ');
        };
        try {
            // Call the function under test
            node_forge.log.info('myCategory', 'Hello %s', 'World');
            // Verify that something was logged
            assert.ok(logged, 'log should have been called');
            // Verify that the category appears in the output
            assert.ok(logged.includes('myCategory'), 'logged output should contain category');
            // Verify that the formatted message appears in the output
            assert.ok(logged.includes('Hello World'), 'logged output should contain formatted message');
        } finally {
            // Restore original console.log
            console.log = originalLog;
        }
        done();
    });
});