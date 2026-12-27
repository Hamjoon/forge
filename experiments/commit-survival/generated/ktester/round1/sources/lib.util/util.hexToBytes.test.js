const assert = require('assert');
const node_forge = require('node-forge');

describe('util.hexToBytes', function () {
  // No special setup required for these pure‑function tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should convert an even‑length hex string to the correct binary string', function () {
    const hex = 'deadbeef';
    const bytes = node_forge.util.hexToBytes(hex);
    // Convert back to hex to verify the round‑trip
    const roundTripHex = node_forge.util.bytesToHex(bytes);
    // The function returns lower‑case hex characters
    assert.strictEqual(roundTripHex, hex.toLowerCase());
  });

  it('should handle an odd‑length hex string by converting the first character alone', function () {
    const hex = 'abc'; // odd length
    const bytes = node_forge.util.hexToBytes(hex);
    // Expected bytes: 0x0a, 0xbc → hex "0abc"
    const expectedHex = '0abc';
    const roundTripHex = node_forge.util.bytesToHex(bytes);
    assert.strictEqual(roundTripHex, expectedHex);
  });

  it('should return an empty string for an empty input', function () {
    const bytes = node_forge.util.hexToBytes('');
    assert.strictEqual(bytes, '');
  });

  it('should be equivalent to util.binary.hex.decode (Uint8Array) when converted back to a string', function () {
    const hex = '0123456789abcdef';
    const bytesFromHexToBytes = node_forge.util.hexToBytes(hex);
    const decodedArray = node_forge.util.binary.hex.decode(hex);
    // Build a binary string from the Uint8Array for comparison
    const bytesFromDecode = String.fromCharCode.apply(null, decodedArray);
    assert.strictEqual(bytesFromHexToBytes, bytesFromDecode);
  });

    it('should correctly convert a variety of even/odd length hex strings (basic cases)', function () {
        const cases = [
          {
            input: '0a1b2c',
            expected: '\n\u001b,',
            description: 'Even‑length hex string; each pair of characters is converted to a byte (0x0a, 0x1b, 0x2c).'
          },
          {
            input: 'abc',
            expected: '\n¼',
            description: 'Odd‑length hex string; first character is processed alone (0x0a) then the remaining pair (0xbc).'
          },
          {
            input: '',
            expected: '',
            description: 'Empty string should return an empty binary string.'
          },
          {
            input: 'zz',
            expected: '\u0000',
            description: 'Non‑hex characters cause parseInt to return NaN, which is coerced to 0; therefore a single null byte is returned.'
          },
          {
            input: 'AaBb',
            expected: 'ª»',
            description: 'Hex parsing is case‑insensitive; "AaBb" yields bytes 0xAA and 0xBB.'
          },
          {
            input: 'f',
            expected: '\u000f',
            description: 'Single‑character odd length; the lone nibble is parsed as a full byte (0x0f).'
          },
          {
            input: '00112233445566778899aabbccddeeff',
            expected: '\u0000\u0011"3DUfw\u0088\u0099ª»ÌÝîÿ',
            description: 'Long even‑length hex string (32 chars) to verify the loop processes many iterations correctly.'
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          const result = node_forge.util.hexToBytes(input);
          assert.strictEqual(result, expected, description);
        });
      });

    it('should handle edge‑case inputs according to the specification', function () {
        const cases = [
          {
            input: '123',
            expected: '\u0001#',
            description: 'Odd‑length string (3 chars). First character \'1\' → 0x01, remaining pair \'23\' → 0x23 (\'#\').'
          },
          {
            input: '0g1h',
            expected: '\u0000\u0001',
            description: 'Even length with non‑hex characters inside pairs. \'0g\' → NaN → 0x00, \'1h\' → 0x01.'
          },
          {
            input: ' 1a',
            expected: '\u0000\u001a',
            description: 'String containing a space. Space parses to NaN → 0x00, pair \'1a\' → 0x1a.'
          },
          {
            input: '0001',
            expected: '\u0000\u0001',
            description: 'Even length with leading zeros. \'00\' → 0x00, \'01\' → 0x01.'
          },
          {
            input: 'abcdef1',
            expected: '\n¼Þñ',
            description: 'Odd‑length (7 chars). First char \'a\' → 0x0a (newline), then pairs \'bc\' → 0xbc (¼), \'de\' → 0xde (Þ), \'f1\' → 0xf1 (ñ).'
          },
          {
            input: 'zzzz',
            expected: '\u0000\u0000',
            description: 'All non‑hex characters; each pair parses to NaN → 0x00.'
          },
          {
            input: '+a',
            expected: '\n',
            description: 'Pair starts with \'+\'. parseInt(\'+a\',16) = 10 → 0x0a (newline).'
          },
          {
            input: ' ',
            expected: '\u0000',
            description: 'Single space (odd length). parseInt(\' \',16) → NaN → 0x00.'
          },
          {
            input: 'fF',
            expected: 'ÿ',
            description: 'Mixed‑case hex pair; 0xFF → \'ÿ\'.'
          },
          {
            input: null,
            expected: 'TypeError',
            description: 'Passing null (or undefined) causes a TypeError because the function accesses `hex.length`.'
          }
        ];
    
        cases.forEach(({input, expected, description}) => {
          if (expected === 'TypeError') {
            assert.throws(
              () => node_forge.util.hexToBytes(input),
              TypeError,
              description
            );
          } else {
            const result = node_forge.util.hexToBytes(input);
            assert.strictEqual(result, expected, description);
          }
        });
      });
});
