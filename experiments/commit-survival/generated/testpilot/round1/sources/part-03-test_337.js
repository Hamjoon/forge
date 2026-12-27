/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[10].update', function (done) {
    const pool = forge.random.pools[10];

    // Record the initial entropy (if the property is missing, treat it as 0)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // ---- Update the pool with a UTF‑8 string -----------------
    // node‑forge expects raw binary data, so we must encode the string
    // as UTF‑8 bytes first.
    const utf8String = 'test-string';
    const binaryString = forge.util.encodeUtf8(utf8String);
    pool.update(binaryString);

    // Verify that entropy increased
    const afterStringEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
    assert(
      afterStringEntropy > initialEntropy,
      'Entropy should increase after string update'
    );

    // ---- Update the pool with a Buffer (binary data) ----------
    // Convert the Buffer to a binary string (node‑forge works with binary strings)
    const beforeBufferEntropy = afterStringEntropy;
    const buf = Buffer.from('another-test', 'utf8');
    const binaryBuf = buf.toString('binary'); // raw binary representation
    pool.update(binaryBuf);

    // Verify that entropy increased again
    const afterBufferEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
    assert(
      afterBufferEntropy > beforeBufferEntropy,
      'Entropy should increase after binary update'
    );

    done();
  });
});