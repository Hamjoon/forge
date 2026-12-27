let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.pbe.generatePkcs12Key', function(done) {
    // test parameters
    const password = 'test';
    const salt = node_forge.util.createBuffer('12345678', 'utf8'); // 8‑byte salt
    const iter = 1;               // iteration count
    const n = 24;                 // number of bytes to derive
    const md = node_forge.md.sha1.create(); // explicit hash algorithm

    // generate keys with various parameters
    const key1 = node_forge.pki.pbe.generatePkcs12Key(password, salt, 1, iter, n, md);
    const key2 = node_forge.pki.pbe.generatePkcs12Key(password, salt, 1, iter, n, md);
    const keyDiffId = node_forge.pki.pbe.generatePkcs12Key(password, salt, 2, iter, n, md);
    const keyDiffIter = node_forge.pki.pbe.generatePkcs12Key(password, salt, 1, 2, n, md);

    // 1. length must be exactly n bytes
    assert.strictEqual(key1.length(), n, 'key length should be n bytes');
    assert.strictEqual(key2.length(), n, 'key length should be n bytes');
    assert.strictEqual(keyDiffId.length(), n, 'key length should be n bytes');
    assert.strictEqual(keyDiffIter.length(), n, 'key length should be n bytes');

    // 2. same inputs must give identical output
    assert.deepStrictEqual(key1.bytes(), key2.bytes(),
      'identical parameters must produce identical keys');

    // 3. changing the diversifier (id) must change the output
    assert.notDeepStrictEqual(key1.bytes(), keyDiffId.bytes(),
      'different id should produce a different key');

    // 4. changing the iteration count must change the output
    assert.notDeepStrictEqual(key1.bytes(), keyDiffIter.bytes(),
      'different iteration count should produce a different key');

    done();
  });
});