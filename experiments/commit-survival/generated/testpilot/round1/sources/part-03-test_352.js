let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[14].update', function (done) {
    // Grab a pool – the internal pools array is exposed as `forge.random.pools`
    const pool = forge.random.pools[14];
    // pool must exist
    assert(pool, 'Pool 14 should exist');

    // In newer versions of node‑forge the digest object is stored on the
    // private `_md` property rather than `md`.  Fall back to `md` for older
    // releases.
    const md = pool._md || pool.md;
    assert(md, 'Digest object (md) should exist on the pool');

    // ----- Test with UTF‑8 encoding (multibyte character) -----
    const initMsgLen = md.messageLength;
    const initFull = md.fullMessageLength.slice(); // copy [high, low]

    // "é" is U+00E9, encoded as two UTF‑8 bytes (0xC3 0xA9)
    const retUtf8 = pool.update('é', 'utf8');
    // update should return the same pool (not the md object)
    assert.strictEqual(retUtf8, pool);
    // messageLength should increase by 2 bytes
    assert.strictEqual(md.messageLength, initMsgLen + 2);

    // compute expected 64‑bit length (high, low) after adding 2
    const added = 2;
    const low = (initFull[1] + added) >>> 0;
    const carry = (initFull[1] + added) > 0xFFFFFFFF ? 1 : 0;
    const high = (initFull[0] + carry) >>> 0;
    assert.strictEqual(md.fullMessageLength[1], low);
    assert.strictEqual(md.fullMessageLength[0], high);

    // ----- Test without specifying encoding (raw string) -----
    const initMsgLen2 = md.messageLength;
    const initFull2 = md.fullMessageLength.slice();

    // Without encoding, "é" is treated as a single byte (0xE9)
    const retRaw = pool.update('é');
    assert.strictEqual(retRaw, pool);
    // messageLength should increase by 1 byte
    assert.strictEqual(md.messageLength, initMsgLen2 + 1);

    // compute expected 64‑bit length after adding 1
    const low2 = (initFull2[1] + 1) >>> 0;
    const carry2 = (initFull2[1] + 1) > 0xFFFFFFFF ? 1 : 0;
    const high2 = (initFull2[0] + carry2) >>> 0;
    assert.strictEqual(md.fullMessageLength[1], low2);
    assert.strictEqual(md.fullMessageLength[0], high2);

    done();
  });
});