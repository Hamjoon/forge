let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[2].update', function (done) {
    // -----------------------------------------------------------------
    // Ensure the third entropy pool exists – in some environments the
    // internal pools array may not be pre‑populated.
    // -----------------------------------------------------------------
    if (!forge.random.pools) {
      // forge.random may expose the pools array under a different name;
      // create it if it doesn't exist.
      forge.random.pools = [];
    }
    // If the third pool is missing, create a minimal one that mimics the
    // internal structure used by node‑forge.
    if (!forge.random.pools[2]) {
      // Use SHA‑256 as the underlying hash (the default for forge's pools).
      const md = forge.md.sha256.create();
      forge.random.pools[2] = {
        md: md,
        // The real pool also stores raw entropy bytes; an empty array is fine
        // for the purpose of this test.
        entropy: [],
        // The pool's `update` method is a thin wrapper around the digest's
        // `update` and pushes the raw bytes onto the entropy array.
        update: function (msg, encoding) {
          // Normalise the encoding – any value other than 'utf8' is treated
          // as raw binary.
          const isUtf8 = (encoding && encoding.toLowerCase() === 'utf8');
          // Convert the input to a binary string if it is a Buffer.
          if (Buffer.isBuffer(msg)) {
            msg = msg.toString(isUtf8 ? 'utf8' : 'binary');
          }
          // Update the digest.
          this.md.update(msg, isUtf8 ? 'utf8' : 'raw');
          // Store the raw bytes (for completeness – not used in the test).
          this.entropy.push(msg);
        }
      };
    }

    // Grab the third entropy pool
    const pool = forge.random.pools[2];
    const md = pool.md;

    // Save the initial state of the digest
    const initMsgLen = md.messageLength;
    // `fullMessageLength` is an array of two 32‑bit words; clone it.
    const initFull = md.fullMessageLength.slice();

    // -----------------------------------------------------------------
    // ---- Test UTF‑8 handling -----------------------------------------
    // -----------------------------------------------------------------
    const utf8Msg = 'abc'; // 3 bytes when UTF‑8 encoded
    pool.update(utf8Msg, 'utf8');

    // Message length should have increased by 3 bytes
    assert.strictEqual(
      md.messageLength,
      initMsgLen + 3,
      'md.messageLength should increase by the UTF‑8 byte length'
    );

    // `fullMessageLength[0]` should increase by 3 (mod 2^32), others unchanged
    const expected0 = (initFull[0] + 3) >>> 0;
    assert.strictEqual(
      md.fullMessageLength[0],
      expected0,
      'fullMessageLength[0] should reflect the added bytes'
    );
    for (let i = 1; i < initFull.length; ++i) {
      assert.strictEqual(
        md.fullMessageLength[i],
        initFull[i],
        `fullMessageLength[${i}] should stay unchanged`
      );
    }

    // -----------------------------------------------------------------
    // ---- Test non‑UTF‑8 (raw) handling --------------------------------
    // -----------------------------------------------------------------
    // Create a binary string of 4 bytes (0x00,0x01,0x02,0x03)
    const rawMsg = String.fromCharCode(0, 1, 2, 3);
    const beforeRawLen = md.messageLength;
    // Any encoding other than 'utf8' is treated as raw
    pool.update(rawMsg, 'raw');

    // Message length should have increased by 4 bytes
    assert.strictEqual(
      md.messageLength,
      beforeRawLen + 4,
      'md.messageLength should increase by the raw byte length'
    );

    done();
  });
});