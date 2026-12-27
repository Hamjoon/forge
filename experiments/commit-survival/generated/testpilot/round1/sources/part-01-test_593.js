let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.log.prepareStandard', function(done) {
        try {
            // 1. When `standard` is missing it should be created.
            const msg1 = {
                level: 'info',          // use a level that exists in forge's internal sLevelInfo
                category: 'cat1',
                message: 'Hello World'
            };
            // Call the function under test
            node_forge.log.prepareStandard(msg1);
            // Expected format: "<LEVEL_NAME> [<category>] <message>"
            // The level name comes from forge's internal sLevelInfo, e.g., "INFO"
            const expectedPrefix = node_forge.log.sLevelInfo
                ? node_forge.log.sLevelInfo[msg1.level].name
                : 'INFO'; // fallback if sLevelInfo is not exported
            const expectedStandard = `${expectedPrefix} [${msg1.category}] ${msg1.message}`;
            assert.strictEqual(msg1.standard, expectedStandard, 'standard string should be built correctly');

            // 2. When `standard` already exists the function must leave it untouched.
            const preExisting = 'PRESET';
            const msg2 = {
                level: 'info',
                category: 'cat2',
                message: 'Another message',
                standard: preExisting
            };
            node_forge.log.prepareStandard(msg2);
            assert.strictEqual(msg2.standard, preExisting, 'existing standard should not be overwritten');

            done();
        } catch (err) {
            done(err);
        }
    });
});