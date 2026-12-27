let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.encode64', function(done) {
        // Basic encoding checks
        assert.strictEqual(node_forge.util.encode64(''), '');
        assert.strictEqual(node_forge.util.encode64('f'), 'Zg==');
        assert.strictEqual(node_forge.util.encode64('foobar'), 'Zm9vYmFy');

        // Check line‑breaking behavior with the maxline argument
        const input = 'ABCDEFGHIJKL'; // 12 characters
        // Expected Base64: "QUJDREVGR0hJSktM"
        const expectedBase64 = 'QUJDREVGR0hJSktM';
        // With maxline = 4 we expect a CRLF after every 4 characters
        const expectedWithBreaks = 'QUJD\r\nREVG\r\nR0hJ\r\nSktM';
        const result = node_forge.util.encode64(input, 4);
        assert.strictEqual(result, expectedWithBreaks);
        // Also verify that without maxline we get the plain Base64 string
        assert.strictEqual(node_forge.util.encode64(input), expectedBase64);

        done();
    });
});