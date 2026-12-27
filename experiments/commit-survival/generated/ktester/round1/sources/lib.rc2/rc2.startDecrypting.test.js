const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('rc2.startDecrypting', function () {
  // Shared variables for the whole suite
  let key;
  let iv;
  let plaintext;
  let ciphertext;

  // Runs once before all tests
  before(function () {
    // Simple deterministic values for reproducibility
    key = '0123456789abcdef';          // 16‑byte key (128‑bit)
    iv = '12345678';                   // 8‑byte IV (block size)
    plaintext = 'The quick brown fox jumps over the lazy dog';

    // Encrypt the plaintext so we have a ciphertext to decrypt later
    const encryptCipher = node_forge.rc2.startEncrypting(key, iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();

    // Store ciphertext as raw bytes (string) for later decryption
    ciphertext = encryptCipher.output.getBytes();
  });

  // Runs before each individual test
  beforeEach(function () {
    // No per‑test initialization needed at the moment
  });

  // Runs after each individual test
  afterEach(function () {
    // No per‑test cleanup needed at the moment
  });

  // Runs once after all tests
  after(function () {
    // Clean up shared variables (optional, helps GC)
    key = null;
    iv = null;
    plaintext = null;
    ciphertext = null;
  });

  it('should correctly decrypt data encrypted with rc2.startEncrypting', function () {
    // Create a decryption cipher with the same key and IV
    const decryptCipher = node_forge.rc2.startDecrypting(key, iv);
    decryptCipher.update(node_forge.util.createBuffer(ciphertext));
    const success = decryptCipher.finish();

    // Ensure the finish step succeeded
    assert.strictEqual(success, true, 'Decryption finish should return true');

    // Retrieve the decrypted bytes
    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted output should equal original plaintext');
  });

    it('parameter handling and error cases', function () {
        const cases = [
          {
            description: 'ECB mode, no IV, no pre‑allocated output buffer',
            key: forge.util.createBuffer('00112233445566778899aabbccddeeff', 'raw'),
            iv: null,
            output: null,
            expect: {type: 'noError', outputNew: true, ivNull: true}
          },
          {
            description: 'CBC mode, IV supplied as a string',
            key: 'mysecretkey',
            iv: '12345678',
            output: null,
            expect: {type: 'noError', outputNew: true, ivConverted: true}
          },
          {
            description: 'CBC mode, IV supplied as a ByteBuffer',
            key: forge.util.createBuffer('00112233445566778899aabbccddeeff', 'raw'),
            iv: forge.util.createBuffer('a1b2c3d4e5f6g7h8', 'raw'),
            output: null,
            expect: {type: 'noError', outputNew: true, ivDirect: true}
          },
          {
            description: 'pre‑allocated output buffer, ECB mode',
            key: 'anotherkey',
            iv: null,
            output: forge.util.createBuffer(),
            expect: {type: 'noError', outputNew: false}
          },
          {
            description: 'string IV + custom output buffer (CBC mode)',
            key: forge.util.createBuffer('deadbeef', 'raw'),
            iv: '\x00\x01\x02\x03\x04\x05\x06\x07',
            output: forge.util.createBuffer(),
            expect: {type: 'noError', outputNew: false, ivConverted: true}
          },
          {
            description: 'key supplied as plain string, ECB mode',
            key: 'simplekey',
            iv: null,
            output: null,
            expect: {type: 'noError', outputNew: true}
          },
          {
            description: 'pre‑allocated output buffer with key buffer, ECB mode',
            key: forge.util.createBuffer('00112233445566778899aabbccddeeff', 'raw'),
            iv: null,
            output: forge.util.createBuffer(),
            expect: {type: 'noError', outputNew: false}
          },
          {
            description: 'CBC mode, IV supplied as a ByteBuffer',
            key: 'mysecretkey',
            iv: forge.util.createBuffer('a1b2c3d4e5f6g7h8', 'raw'),
            output: null,
            expect: {type: 'noError', outputNew: true, ivDirect: true}
          },
          {
            description: 'CBC mode, both IV and output are ByteBuffers',
            key: 'anotherkey',
            iv: forge.util.createBuffer('1122334455667788', 'raw'),
            output: forge.util.createBuffer(),
            expect: {type: 'noError', outputNew: false, ivDirect: true}
          },
          {
            description: 'IV = undefined (treated like ECB)',
            key: forge.util.createBuffer('00112233445566778899aabbccddeeff', 'raw'),
            iv: undefined,
            output: null,
            expect: {type: 'noError', outputNew: true, ivNull: true}
          },
          {
            description: 'Empty string IV (falsy, ECB mode)',
            key: 'emptyiv',
            iv: '',
            output: null,
            expect: {type: 'noError', outputNew: true, ivNull: true}
          },
          {
            description: 'Empty string key – should throw during key expansion',
            key: '',
            iv: null,
            output: null,
            expect: {type: 'throw'}
          },
          {
            description: 'Invalid key type (number) – should throw',
            key: 12345,
            iv: null,
            output: null,
            expect: {type: 'throw'}
          },
          {
            description: 'Non‑buffer output – start succeeds, later update fails',
            key: forge.util.createBuffer('00112233', 'raw'),
            iv: null,
            output: 'notABuffer',
            expect: {type: 'laterThrow'}
          },
          {
            description: 'Null key – immediate TypeError',
            key: null,
            iv: null,
            output: null,
            expect: {type: 'throw'}
          },
          {
            description: 'Empty ByteBuffer key – should throw',
            key: forge.util.createBuffer('', 'raw'),
            iv: null,
            output: null,
            expect: {type: 'throw'}
          },
          {
            description: 'Key longer than 128 bytes – should throw',
            key: forge.util.createBuffer('a'.repeat(200), 'raw'),
            iv: null,
            output: null,
            expect: {type: 'throw'}
          },
          {
            description: 'Native Node Buffer as key – should throw',
            key: Buffer.from('00112233445566778899aabbccddeeff', 'hex'),
            iv: null,
            output: null,
            expect: {type: 'throw'}
          },
          {
            description: 'Non‑buffer, non‑string IV (number) – later error on update',
            key: 'mysecretkey',
            iv: 12345,
            output: null,
            expect: {type: 'laterThrow'}
          }
        ];
    
        // Helper to encrypt a single block (8 bytes) for decryption checks
        function encryptBlock(key, iv, plainBytes) {
          const enc = forge.rc2.startEncrypting(key, iv);
          enc.update(forge.util.createBuffer(plainBytes));
          enc.finish();
          return enc.output.getBytes();
        }
    
        cases.forEach((tc, idx) => {
          const caseId = `case #${idx + 1}`;
          // -----------------------------------------------------------------------
          // Prepare parameters – evaluate possible expressions like strings that
          // need to become buffers.
          // -----------------------------------------------------------------------
          const key = typeof tc.key === 'string' && tc.key.startsWith('forge.util.createBuffer')
            ? eval(tc.key) // not used; all keys are already objects or strings
            : tc.key;
          const iv = tc.iv;
          const output = tc.output;
    
          // -----------------------------------------------------------------------
          // Execute according to expected outcome.
          // -----------------------------------------------------------------------
          if (tc.expect.type === 'throw') {
            assert.throws(
              () => forge.rc2.startDecrypting(key, iv, output),
              /TypeError|RangeError|Error/,
              `${caseId}: ${tc.description} – expected to throw`
            );
            return; // continue to next case
          }
    
          // For cases where we expect the constructor itself to succeed:
          const cipher = forge.rc2.startDecrypting(key, iv, output);
    
          // -----------------------------------------------------------------------
          // Validate output buffer handling.
          // -----------------------------------------------------------------------
          if (tc.expect.outputNew) {
            assert(
              cipher.output instanceof forge.util.ByteBuffer,
              `${caseId}: output should be a ByteBuffer`
            );
            if (output !== null && typeof output !== 'string') {
              // when a custom buffer was supplied we expect the same instance
              assert.notStrictEqual(
                cipher.output,
                output,
                `${caseId}: output should be a newly created buffer`
              );
            }
          } else if (tc.expect.outputNew === false) {
            // output buffer should be exactly the one we passed in
            assert.strictEqual(
              cipher.output,
              output,
              `${caseId}: output buffer should be the same instance as provided`
            );
          }
    
          // -----------------------------------------------------------------------
          // Validate IV handling where possible.
          // -----------------------------------------------------------------------
          // The internal IV is not exposed, so we test behaviour by encrypting a block
          // and then decrypting it, checking that we obtain the original plaintext.
          // For ECB mode (iv null/undefined/empty) we simply check that decryption works.
          // For CBC mode we use the same IV for encryption and decryption.
          // -----------------------------------------------------------------------
          const testPlain = '\x01\x02\x03\x04\x05\x06\x07\x08'; // 8 bytes
    
          // If we have a valid IV (string or ByteBuffer) we need to use it for both
          // encryption and decryption to get a meaningful round‑trip.
          const ivForEncrypt = (function () {
            if (iv === null || iv === undefined || iv === '') return null;
            // If iv is a string, use it directly; if it's a ByteBuffer, use it as is.
            return iv;
          })();
    
          // -----------------------------------------------------------------------
          // Cases that are expected to fail later (e.g., bad output or bad IV)
          // -----------------------------------------------------------------------
          if (tc.expect.type === 'laterThrow') {
            // Attempt an update – should throw.
            assert.throws(
              () => {
                cipher.update(forge.util.createBuffer(testPlain));
                cipher.finish();
              },
              /TypeError|Error/,
              `${caseId}: ${tc.description} – expected later error on update/finish`
            );
            return;
          }
    
          // -----------------------------------------------------------------------
          // Normal operation – encrypt a block, then decrypt and compare.
          // -----------------------------------------------------------------------
          const ciphertext = encryptBlock(key, ivForEncrypt, testPlain);
          cipher.update(forge.util.createBuffer(ciphertext));
          const ok = cipher.finish();
          assert.strictEqual(ok, true, `${caseId}: finish should return true`);
    
          const decrypted = cipher.output.getBytes();
          assert.strictEqual(decrypted, testPlain, `${caseId}: decrypted data must match original`);
        });
      });
});
