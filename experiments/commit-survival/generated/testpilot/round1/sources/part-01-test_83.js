let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('\r\n');
        // All lines except possibly the last must be exactly maxline characters
        lines.slice(0, -1).forEach((line, idx) => {
            assert.strictEqual(line.length, maxline,
                `Line ${idx} length is ${line.length}, expected ${maxline}`);
        });
        // Re‑assemble without line breaks and compare to normal encoding
        const reassembled = lines.join('');
        const normal = encode(longBuf);
        assert.strictEqual(reassembled, normal,
            'Re‑assembled output does not match encoding without maxline');

        done();
    });
});