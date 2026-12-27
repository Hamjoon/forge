let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[10].update', function(done) {
    const pool = node_forge.random.pools[10];

    // Record the initial entropy (if the property is missing, treat it as 0)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Update the pool with a UTF‑8 string
    pool.update('test-string', 'utf8');

    // Verify that entropy increased
    const afterStringEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
    assert(afterStringEntropy > initialEntropy, 'Entropy should increase after string update');

    // Update the pool with a Buffer (binary data, encoding omitted)
    const beforeBufferEntropy = afterStringEntropy;
    const buf = Buffer.from('another-test', 'utf8');
    pool.update(buf);

    // Verify that entropy increased again
    const afterBufferEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
    assert(afterBufferEntropy > beforeBufferEntropy, 'Entropy should increase after binary update');

    done();
  });
});