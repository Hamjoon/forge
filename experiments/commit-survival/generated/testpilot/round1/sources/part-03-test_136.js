let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge CBC mode start behavior', function () {
  // Helper to create a fresh AES‑CBC cipher with a dummy key
  function newCipher() {
    // 16‑byte (128‑bit) key – any value works for the purpose of the test
    const key = forge.util.createBuffer('0123456789abcdef', 'raw');
    return forge.cipher.createCipher('AES-CBC', key);
  }

  it('should handle IV correctly when starting the cipher', function () {
    // 1. Valid IV – should start without error
    const iv = '1234567890abcdef'; // 16‑byte string
    const cipher1 = newCipher();
    assert.doesNotThrow(() => {
      cipher1.start({ iv: iv });
    }, 'Valid IV should not throw');

    // 2. IV is null but a previous block exists – forge re‑uses the previous block
    //    (Forge stores the previous block internally; we simulate this by starting
    //    a cipher, encrypting one block, then starting a new operation with iv:null)
    const cipher2 = newCipher();
    // start with a valid IV first so that an internal previous block is set
    cipher2.start({ iv: iv });
    // encrypt a single block of dummy data to establish a previous block
    cipher2.update(forge.util.createBuffer('aaaaaaaaaaaaaaaa', 'raw'));
    cipher2.finish();

    // now start a new operation with iv:null – Forge should reuse the previous block
    assert.doesNotThrow(() => {
      cipher2.start({ iv: null });
    }, 'Null IV with previous block should not throw');

    // 3. IV is null with no previous block – should throw
    const cipher3 = newCipher();
    assert.throws(() => {
      cipher3.start({ iv: null });
    }, /Invalid IV parameter/, 'Null IV without previous block should throw');

    // 4. IV option missing entirely – should throw
    const cipher4 = newCipher();
    assert.throws(() => {
      // passing an empty options object
      cipher4.start({});
    }, /Invalid IV parameter/, 'Missing IV should throw');
  });
});