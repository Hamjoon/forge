let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.des.Algorithm', function(done) {
        // Mock mode constructor to capture the options passed by Algorithm
        function MockMode(options) {
            this.options = options;
        }

        // Create an instance of the Algorithm with the mock mode
        const alg = new node_forge.des.Algorithm('myAlg', MockMode);

        // Verify that the name property is set correctly
        assert.strictEqual(alg.name, 'myAlg');

        // Verify that the mode property is an instance of the mock mode
        assert.ok(alg.mode instanceof MockMode);

        // Verify that the mode received the expected configuration
        assert.strictEqual(alg.mode.options.blockSize, 8);
        assert.ok(typeof alg.mode.options.cipher.encrypt === 'function');
        assert.ok(typeof alg.mode.options.cipher.decrypt === 'function');

        // Verify that the internal _init flag is false by default
        assert.strictEqual(alg._init, false);

        done();
    });
});