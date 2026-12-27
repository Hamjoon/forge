let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.text.utf16.encode', function (done) {
    // Simple UTF‑16BE encoding test
    const str = 'AB'; // U+0041 U+0042
    const out = node_forge.util.createBuffer(); // empty buffer

    // Encode the string into the buffer
    const result = node_forge.util.text.utf16.encode(str, out);

    // The function should have written the UTF‑16BE bytes into the supplied buffer.
    // It may return a new buffer, so we check the contents rather than object identity.
    const expected = '\x00A\x00B';

    // Verify that the supplied buffer now contains the expected bytes
    assert.strictEqual(out.getBytes(), expected, 'UTF‑16BE encoding is incorrect (output buffer)');

    // Verify that the returned value also contains the expected bytes
    // (node‑forge may return a new ByteStringBuffer, so we compare its contents)
    assert.strictEqual(result.getBytes(), expected, 'UTF‑16BE encoding is incorrect (return value)');

    // Verify that calling encode without an explicit output buffer still works
    const implicitOut = node_forge.util.text.utf16.encode(str);
    assert.strictEqual(implicitOut.getBytes(), expected, 'Implicit buffer encoding failed');

    done();
  });
});