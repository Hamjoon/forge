/* test/node_forge.test.js */
const assert = require('assert');
const forge = require('node-forge');

describe('node‑forge PEM handling', function () {
  /** --------------------------------------------------------------
   *  1️⃣  Test that a PEM body can be decoded correctly.
   * -------------------------------------------------------------- */
  it('\n');

    // Verify that every data line (i.e. not the -----BEGIN/END----- lines)
    // does not exceed `maxLine` characters.
    lines.forEach(line => {
      if (line && !line.startsWith('-----')) {
        assert.ok(
          line.length <= maxLine,
          `Line exceeds maxLine (${maxLine}): "${line}" (${line.length})`
        );
      }
    });
  });
});