let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.createKeyPairGenerationState', function(done) {
    // 1. Default call (no arguments)
    const defState = node_forge.pki.rsa.createKeyPairGenerationState();
    assert.strictEqual(defState.bits, 2048, 'default bits should be 2048');
    assert.strictEqual(defState.algorithm, 'PRIMEINC', 'default algorithm should be PRIMEINC');
    assert.strictEqual(defState.eInt, 65537, 'default exponent should be 65537');

    // e is a BigInteger; verify it matches eInt (if the implementation provides it)
    if (defState.e) {
      // forge's BigInteger can be constructed from a decimal string
      const expectedBigInt = new node_forge.jsbn.BigInteger('65537');
      assert.strictEqual(
        defState.e.toString(),
        expectedBigInt.toString(),
        'e BigInteger should represent 65537'
      );
    }

    // pBits and qBits should split bits correctly
    assert.strictEqual(
      defState.pBits,
      2048 - (2048 >> 1),
      'pBits should be bits - bits/2'
    );
    assert.strictEqual(
      defState.qBits,
      2048 >> 1,
      'qBits should be bits/2'
    );

    // 2. Bits passed as a string and custom exponent
    const customState = node_forge.pki.rsa.createKeyPairGenerationState('1024', 3);
    assert.strictEqual(customState.bits, 1024, 'bits string should be parsed to number');
    assert.strictEqual(customState.eInt, 3, 'custom exponent should be set');
    assert.strictEqual(
      customState.pBits,
      1024 - (1024 >> 1),
      'pBits split for 1024 bits'
    );
    assert.strictEqual(
      customState.qBits,
      1024 >> 1,
      'qBits split for 1024 bits'
    );

    // 3. Provide a custom PRNG via options and verify rng.nextBytes works
    const mockPrng = {
      // deterministic bytes: each byte is 0xAB
      getBytesSync: function(len) {
        // forge expects a string, so we return a string of the required length
        return String.fromCharCode(...new Array(len).fill(0xAB));
      }
    };
    const optState = node_forge.pki.rsa.createKeyPairGenerationState(512, 17, { prng: mockPrng });
    // Use the rng to fill a Uint8Array and verify contents
    const byteArray = new Uint8Array(8);
    // forge's rng.nextBytes can accept a Uint8Array (it will fill it)
    optState.rng.nextBytes(byteArray);
    for (let i = 0; i < byteArray.length; ++i) {
      assert.strictEqual(byteArray[i], 0xAB, 'rng.nextBytes should fill with mock PRNG bytes');
    }

    // 4. Invalid algorithm should throw
    assert.throws(() => {
      node_forge.pki.rsa.createKeyPairGenerationState(256, 65537, { algorithm: 'UNKNOWN' });
    }, /Invalid key generation algorithm/, 'should throw on unknown algorithm');

    done();
  });
});