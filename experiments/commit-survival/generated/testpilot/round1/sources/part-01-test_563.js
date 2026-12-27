/* test/node_forge.test.js */
const assert = require('assert');
const forge = require('node-forge');

describe('node‑forge PEM handling', function () {
  /** --------------------------------------------------------------
   *  1️⃣  Test that a PEM body can be decoded correctly.
   * -------------------------------------------------------------- */
  it('\n')
      .filter(l => l && !l.startsWith('-----'));

    // Re‑assemble the Base64 body and decode it.
    const bodyB64 = bodyLines.join('');
    const decoded = forge.util.decode64(bodyB64);

    // The decoded buffer must be non‑empty.
    assert.ok(decoded && decoded.length > 0,
      'Decoded PEM body should not be empty');
  });

  /** --------------------------------------------------------------
   *  2️⃣  Test the `maxLine` option – no data line may be longer than
   *      the supplied limit.
   * -------------------------------------------------------------- */
  