let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node_forge.random.pools[15].update', function(done) {
    const pool = node_forge.random.pools[15];

    // Capture the starting state (no data added yet)
    const startMd = pool.update('', undefined);
    const startLen = startMd.messageLength;

    // 1. Update with a plain ASCII string (no encoding argument)
    const ascii = 'hello';
    const mdAfterAscii = pool.update(ascii);
    // The messageLength should have increased exactly by the number of ASCII bytes
    assert.strictEqual(mdAfterAscii.messageLength, startLen + ascii.length);

    // 2. Update with a UTF‑8 string and explicit 'utf8' encoding
    const utf8Str = 'é'; // U+00E9, encoded as two UTF‑8 bytes
    const expectedUtf8Bytes = node_forge.util.encodeUtf8(utf8Str).length;
    const mdAfterUtf8 = pool.update(utf8Str, 'utf8');
    // The increase should equal the UTF‑8 byte length of the string
    const expectedTotal = mdAfterAscii.messageLength + expectedUtf8Bytes;
    assert.strictEqual(mdAfterUtf8.messageLength, expectedTotal);

    // 3. Verify that successive calls accumulate correctly
    const another = 'world';
    const mdAfterAnother = pool.update(another);
    assert.strictEqual(mdAfterAnother.messageLength, expectedTotal + another.length);

    done();
  });
});