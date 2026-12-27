let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.modes.gcm.prototype.generateSubHashTable', function (done) {
    // Create an instance of the GCM mode
    let gcm = new node_forge.cipher.modes.gcm();

    // Prepare a deterministic 16‑byte block (mid) and a window size (bits)
    let mid = new Uint8Array(16);
    for (let i = 0; i < 16; ++i) {
      mid[i] = i; // 0x00, 0x01, … 0x0f
    }
    const bits = 4; // typical window size used by GCM

    // Helper: normalize an entry to Uint8Array regardless of its original type
    const toUint8Array = (entry) => {
      // Buffer is a Uint8Array subclass – return as‑is
      if (entry instanceof Uint8Array) return entry;
      // node‑forge may return a string (binary) – convert each char to its code
      if (typeof entry === 'string') {
        const arr = new Uint8Array(entry.length);
        for (let i = 0; i < entry.length; ++i) {
          arr[i] = entry.charCodeAt(i) & 0xff;
        }
        return arr;
      }
      // Fallback – try to treat it as an array‑like object
      if (Array.isArray(entry) && entry.length === 16) {
        return Uint8Array.from(entry);
      }
      throw new Error('Unsupported entry type returned by generateSubHashTable');
    };

    // Generate the sub‑hash table
    let rawTable = gcm.generateSubHashTable(mid, bits);

    // Verify the table shape
    assert(Array.isArray(rawTable), 'Result should be an array');
    assert.strictEqual(rawTable.length, 1 << bits, 'Table length should be 2^bits');

    // Convert each entry to Uint8Array for uniform testing
    let table = rawTable.map(toUint8Array);

    // Verify each entry is a Uint8Array of length 16
    table.forEach((entry, idx) => {
      assert(entry instanceof Uint8Array, `Entry ${idx} should be Uint8Array`);
      assert.strictEqual(entry.length, 16, `Entry ${idx} should have length 16`);
    });

    // Verify deterministic output: calling again yields the same table
    let rawTable2 = gcm.generateSubHashTable(mid, bits);
    let table2 = rawTable2.map(toUint8Array);
    assert.deepStrictEqual(table, table2, 'Repeated calls should produce identical tables');

    done();
  });
});