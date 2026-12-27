let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.gcm.prototype.multiply', function(done) {
    // Helper to convert a hex string to Uint8Array
    function hexToUint8(hex) {
      return Uint8Array.from(Buffer.from(hex, 'hex'));
    }

    // Create a GCM mode instance to access the prototype method
    const gcm = new node_forge.cipher.modes.gcm();

    // -------------------------------------------------------------------------
    // Test 1: multiplication with the zero block should yield zero
    const zeroBlock = new Uint8Array(16); // all 0x00
    const someBlock = hexToUint8('00112233445566778899aabbccddeeff');
    const mulZero = gcm.multiply(zeroBlock, someBlock);
    const expectedZero = new Uint8Array(16);
    assert.deepStrictEqual(mulZero, expectedZero, 'Zero multiplied by any block must be zero');

    // -------------------------------------------------------------------------
    // Test 2: multiplication should be commutative (a * b == b * a)
    const a = hexToUint8('112233445566778899aabbccddeeff00');
    const b = hexToUint8('ffeeddccbbaa99887766554433221100');
    const ab = gcm.multiply(a, b);
    const ba = gcm.multiply(b, a);
    assert.deepStrictEqual(ab, ba, 'GCM multiplication must be commutative');

    // -------------------------------------------------------------------------
    // Test 3: verify against a known test vector from NIST SP 800‑38D
    // H = 0x66e94bd4ef8a2c3b884cfa59ca342b2e
    // X = 0x0388dace60b6a392f328c2b971b2fe78
    // Expected Y = 0x5e2ec746917062882c85b0685353deb7
    const H = hexToUint8('66e94bd4ef8a2c3b884cfa59ca342b2e');
    const X = hexToUint8('0388dace60b6a392f328c2b971b2fe78');
    const expectedY = '5e2ec746917062882c85b0685353deb7';
    const Y = gcm.multiply(H, X);
    const Yhex = Buffer.from(Y).toString('hex');
    assert.strictEqual(Yhex, expectedY, 'Multiplication must match NIST test vector');

    done();
  });
});