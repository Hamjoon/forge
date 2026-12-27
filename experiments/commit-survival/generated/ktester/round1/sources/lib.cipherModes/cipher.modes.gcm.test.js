const assert = require('assert');
const node_forge = require('node-forge');

describe('cipher.modes.gcm', function () {
  // low‑level block cipher (AES) that GCM expects
  let aesCipher;
  // key used for the block cipher (16 bytes = 128 bits)
  const keyBytes = node_forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f');

  // objects that will be recreated for each test
  let gcmMode;
  let inputBuffer;
  let outputBuffer;

  // runs once before all tests
  before(function () {
    // create the low‑level AES cipher; it provides encrypt(in, out)
    aesCipher = node_forge.cipher.createCipher('AES-ECB', keyBytes);
    // start the cipher in “encrypt” mode – the high‑level API is not used,
    // we only need the underlying block‑cipher object
    aesCipher.start();
  });

  // runs before each individual test
  beforeEach(function () {
    // instantiate a fresh GCM mode object with the AES block cipher
    gcmMode = new node_forge.cipher.modes.gcm({
      cipher: aesCipher,
      blockSize: 16
    });

    // empty buffers that tests can fill as needed
    inputBuffer = node_forge.util.createBuffer();
    outputBuffer = node_forge.util.createBuffer();
  });

  // runs after each individual test
  afterEach(function () {
    // clear references so that a failing test does not affect the next one
    gcmMode = null;
    inputBuffer = null;
    outputBuffer = null;
  });

  // runs once after all tests have finished
  after(function () {
    // clean up the low‑level cipher
    aesCipher = null;
  });

    it('encrypts data and generates the correct authentication tag', function () {
        // initialise GCM with the IV (no additional data)
        gcmMode.start({ iv });
    
        // feed the plaintext (one full block)
        inputBuffer.putBytes(plaintext);
    
        // encrypt – the third argument signals “finish” (final block)
        gcmMode.encrypt(inputBuffer, outputBuffer, true);
    
        // finalize – this computes the tag and stores it in gcmMode.tag
        const ok = gcmMode.afterFinish(outputBuffer, { decrypt: false });
        assert.strictEqual(ok, true, 'afterFinish should succeed');
    
        // verify ciphertext
        assert.strictEqual(
          outputBuffer.bytes(),
          node_forge.util.createBuffer(expectedCipher).bytes(),
          'ciphertext does not match expected value'
        );
    
        // verify authentication tag
        assert.strictEqual(
          gcmMode.tag.bytes(),
          node_forge.util.createBuffer(expectedTag).bytes(),
          'authentication tag does not match expected value'
        );
      });

    it('decrypts data correctly when the tag is valid', function () {
        // ---------- encryption (to obtain ciphertext) ----------
        gcmMode.start({ iv });
        inputBuffer.putBytes(plaintext);
        gcmMode.encrypt(inputBuffer, outputBuffer, true);
        gcmMode.afterFinish(outputBuffer, { decrypt: false });
        const cipherBytes = outputBuffer.bytes(); // store for decryption
    
        // ---------- decryption ----------
        // create a fresh GCM instance for decryption
        const gcmDec = new node_forge.cipher.modes.gcm({
          cipher: aesCipher,
          blockSize: 16
        });
        // start with the same IV, indicate decryption and provide the tag
        gcmDec.start({ iv, decrypt: true, tag: expectedTag });
    
        // feed the ciphertext
        const decInput = node_forge.util.createBuffer(cipherBytes);
        const decOutput = node_forge.util.createBuffer();
        gcmDec.decrypt(decInput, decOutput, true);
    
        // afterFinish will verify the tag; it should return true
        const ok = gcmDec.afterFinish(decOutput, { decrypt: true, overflow: 0 });
        assert.strictEqual(ok, true, 'authentication should succeed with correct tag');
    
        // verify recovered plaintext
        assert.strictEqual(
          decOutput.bytes(),
          node_forge.util.createBuffer(plaintext).bytes(),
          'decrypted plaintext does not match original'
        );
      });

    it('fails authentication when an incorrect tag is supplied', function () {
        // encrypt once to get a ciphertext (tag will be correct)
        gcmMode.start({ iv });
        inputBuffer.putBytes(plaintext);
        gcmMode.encrypt(inputBuffer, outputBuffer, true);
        gcmMode.afterFinish(outputBuffer, { decrypt: false });
        const cipherBytes = outputBuffer.bytes();
    
        // corrupt the tag (flip the last byte)
        const badTag = Buffer.from(expectedTag);
        badTag[badTag.length - 1] ^= 0xff; // invert last byte
    
        // attempt decryption with the bad tag
        const gcmBad = new node_forge.cipher.modes.gcm({
          cipher: aesCipher,
          blockSize: 16
        });
        gcmBad.start({ iv, decrypt: true, tag: badTag });
    
        const decIn = node_forge.util.createBuffer(cipherBytes);
        const decOut = node_forge.util.createBuffer();
        gcmBad.decrypt(decIn, decOut, true);
    
        // afterFinish should return false indicating authentication failure
        const ok = gcmBad.afterFinish(decOut, { decrypt: true, overflow: 0 });
        assert.strictEqual(ok, false, 'authentication should fail with incorrect tag');
      });

    it('throws an error when IV is missing on start', function () {
        assert.throws(() => {
          gcmMode.start({}); // no iv supplied
        }, /Invalid IV parameter/);
      });
});
