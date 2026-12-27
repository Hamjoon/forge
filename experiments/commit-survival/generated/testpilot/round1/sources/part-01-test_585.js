let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.tls.prf_tls1', function(done) {
    const crypto = require('crypto');

    // Helper: independent implementation of TLS 1.0 PRF using Node's crypto
    function prfTLS1Manual(secret, label, seed, length) {
      const fullSeed = Buffer.concat([Buffer.from(label, 'utf8'), Buffer.from(seed, 'utf8')]);
      const secretBuf = Buffer.from(secret, 'utf8');

      // Split secret as described in the source
      const idx = secretBuf.length >> 1;
      const slen = idx + (secretBuf.length & 1);
      const s1 = secretBuf.slice(0, slen);
      const s2 = secretBuf.slice(idx, idx + slen);

      // MD5 part
      const md5Iter = Math.ceil(length / 16);
      let md5Bytes = Buffer.alloc(0);
      let A = fullSeed;
      for (let i = 0; i < md5Iter; ++i) {
        A = crypto.createHmac('md5', s1).update(A).digest();               // A(i)
        const part = crypto.createHmac('md5', s1).update(Buffer.concat([A, fullSeed])).digest(); // HMAC_md5(s1, A(i)+seed)
        md5Bytes = Buffer.concat([md5Bytes, part]);
      }

      // SHA1 part
      const sha1Iter = Math.ceil(length / 20);
      let sha1Bytes = Buffer.alloc(0);
      A = fullSeed;
      for (let i = 0; i < sha1Iter; ++i) {
        A = crypto.createHmac('sha1', s2).update(A).digest();              // A(i)
        const part = crypto.createHmac('sha1', s2).update(Buffer.concat([A, fullSeed])).digest(); // HMAC_sha1(s2, A(i)+seed)
        sha1Bytes = Buffer.concat([sha1Bytes, part]);
      }

      // XOR the two streams
      const result = Buffer.alloc(length);
      for (let i = 0; i < length; ++i) {
        result[i] = md5Bytes[i] ^ sha1Bytes[i];
      }
      return result;
    }

    // Test vectors (arbitrary but deterministic)
    const secret = 'secret';
    const label  = 'test label';
    const seed   = 'test seed';
    const length = 48; // number of bytes to generate

    // Result from node-forge implementation
    const forgeBuf = node_forge.tls.prf_tls1(secret, label, seed, length);
    const forgeBytes = Buffer.from(forgeBuf.getBytes(), 'binary');

    // Expected result from independent implementation
    const expected = prfTLS1Manual(secret, label, seed, length);

    // Assertions
    assert.strictEqual(forgeBytes.length, length, 'output length should match requested length');
    assert.deepStrictEqual(forgeBytes, expected, 'node-forge PRF output should match manual implementation');

    done();
  });
});