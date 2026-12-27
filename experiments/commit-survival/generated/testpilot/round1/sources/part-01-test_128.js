let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher.prototype.start', function(done) {
        // create a random key and iv
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // create an AES-CBC cipher (encryption mode)
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);

        // provide a custom output buffer
        const customOutput = node_forge.util.createBuffer();

        // spy on the mode.start method to capture the options passed to it
        let capturedOpts = null;
        const originalStart = cipher.mode.start;
        cipher.mode.start = function(opts) {
            capturedOpts = opts;
            // call the original start so the cipher still works if needed
            return originalStart.call(this, opts);
        };

        // invoke start with our options
        cipher.start({ iv: iv, output: customOutput });

        // assertions about internal state after start()
        assert.strictEqual(cipher._decrypt, false, 'cipher should be in encryption mode');
        assert.strictEqual(cipher._finish, false, '_finish should be false after start');
        assert.ok(cipher._input && typeof cipher._input === 'object', '_input should be a buffer');
        assert.strictEqual(cipher.output, customOutput, 'output should be the buffer we supplied');

        // assertions about the options passed to mode.start
        assert.ok(capturedOpts, 'mode.start should have been called');
        assert.strictEqual(capturedOpts.decrypt, false, 'mode.start should receive decrypt flag = false');
        assert.strictEqual(capturedOpts.iv, iv, 'mode.start should receive the iv we passed');

        // clean up spy
        cipher.mode.start = originalStart;

        done();
    });
});