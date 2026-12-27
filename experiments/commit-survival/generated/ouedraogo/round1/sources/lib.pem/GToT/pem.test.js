/**
 * Mocha tests for the `node-forge/lib/pem` module.
 *
 * The tests cover:
 *   1. Exported functions `encode` and `decode`.
 *   2. Edge‑cases and error handling for header parsing, folding and
 *      required fields.
 *   3. Indirect verification of the internal helpers `foldHeader` and `ltrim`
 *      via the exported API.
 *
 * Run with:   mocha pem.test.js
 */

const assert = require('assert');
const pem = require('node-forge/lib/pem');
const forge = require('node-forge');

describe('node-forge/lib/pem', function () {
  /* ---------------------------------------------------------------------- */
  /* 1.  Exported function list (for documentation)                         */
  /* ---------------------------------------------------------------------- */
  // pem.encode(msg, options)
  // pem.decode(str)

  /* ---------------------------------------------------------------------- */
  /* 2.  Basic functionality tests                                          */
  /* ---------------------------------------------------------------------- */
  describe('#encode – basic usage', function () {
    it('should encode a minimal PEM message', function () {
      const msg = {
        type: 'TEST MESSAGE',
        body: 'hello world'               // binary string expected by forge.util
      };
      const out = pem.encode(msg);

      // Header and footer must be present
      assert.ok(out.startsWith('-----BEGIN TEST MESSAGE-----\r\n'));
      assert.ok(out.endsWith('-----END TEST MESSAGE-----\r\n'));

      // Body must be base64‑encoded
      const expectedBody = forge.util.encode64(msg.body, 64);
      assert.ok(out.includes(expectedBody));
    });

    it('should honour the maxline option when encoding the body', function () {
      // 100‑byte body → base64 length = 136 chars
      const body = 'a'.repeat(100);
      const msg = {type: 'MAXLINE', body};
      const out = pem.encode(msg, {maxline: 20});   // force short lines

      // Split the part between header/footer into lines
      const lines = out.split('\r\n');
      // Find the line that contains the base64 body (first line after a blank line)
      const bodyLines = lines.slice(2, -2); // skip BEGIN, possible blank, END
      bodyLines.forEach(line => {
        // each line (except possibly the last) must be ≤ 20 chars
        assert.ok(line.length <= 20);
      });
    });
  });

  describe('#decode – basic usage', function () {
    it('should decode a simple PEM string', function () {
      const original = {
        type: 'SIMPLE',
        body: 'sample data'
      };
      const pemStr = pem.encode(original);
      const decoded = pem.decode(pemStr);

      assert.strictEqual(decoded.length, 1);
      const msg = decoded[0];
      assert.strictEqual(msg.type, original.type);
      assert.strictEqual(msg.body, original.body);
    });

    it('should convert "NEW CERTIFICATE REQUEST" to "CERTIFICATE REQUEST"', function () {
      const body = 'dummy';
      const pemStr =
        '-----BEGIN NEW CERTIFICATE REQUEST-----\r\n' +
        forge.util.encode64(body) + '\r\n' +
        '-----END NEW CERTIFICATE REQUEST-----\r\n';

      const decoded = pem.decode(pemStr);
      assert.strictEqual(decoded[0].type, 'CERTIFICATE REQUEST');
    });
  });

  /* ---------------------------------------------------------------------- */
  /* 3.  Edge‑case & error handling tests                                   */
  /* ---------------------------------------------------------------------- */
  describe('Edge cases & error handling', function () {
    it('should correctly fold a very long header value (foldHeader)', function () {
      // Create a header with a 200‑character value
      const longValue = 'A'.repeat(200);
      const msg = {
        type: 'FOLD',
        body: 'test',
        headers: [{name: 'X-Long-Header', values: [longValue]}]
      };
      const out = pem.encode(msg);

      // The folded header must contain a CRLF followed by a single space
      // after the first 65 characters (per implementation)
      const headerPart = out.split('\r\n')[1]; // first header line after BEGIN
      assert.ok(headerPart.includes('X-Long-Header:'));
      // Look for the folding sequence
      assert.ok(out.includes('\r\n '));
    });

    it('should preserve Proc‑Type, Content‑Domain and DEK‑Info ordering', function () {
      const msg = {
        type: 'ORDERED',
        procType: {version: 4, type: 'ENCRYPTED'},
        contentDomain: 'RFC822',
        dekInfo: {algorithm: 'DES-CBC', parameters: '0123456789ABCDEF'},
        body: 'data'
      };
      const out = pem.encode(msg);

      // Expected order:
      // Proc-Type, Content-Domain, DEK-Info
      const lines = out.split('\r\n');
      const procIdx = lines.findIndex(l => l.startsWith('Proc-Type:'));
      const cdIdx   = lines.findIndex(l => l.startsWith('Content-Domain:'));
      const dekIdx  = lines.findIndex(l => l.startsWith('DEK-Info:'));

      assert.ok(procIdx !== -1 && cdIdx !== -1 && dekIdx !== -1);
      assert.ok(procIdx < cdIdx && cdIdx < dekIdx);
    });

    it('should throw when the first encapsulated header is not Proc‑Type', function () {
      // Header order: X-Foo first → should raise an error
      const pemStr =
        '-----BEGIN BAD HEADER-----\r\n' +
        'X-Foo: bar\r\n' +
        '\r\n' +
        forge.util.encode64('payload') + '\r\n' +
        '-----END BAD HEADER-----\r\n';

      assert.throws(() => pem.decode(pemStr), /The first encapsulated header must be "Proc-Type"/);
    });

    it('should throw when Proc‑Type header does not contain exactly two sub‑fields', function () {
      const pemStr =
        '-----BEGIN BAD PROC-----\r\n' +
        'Proc-Type: 4\r\n' +           // only one sub‑field
        '\r\n' +
        forge.util.encode64('payload') + '\r\n' +
        '-----END BAD PROC-----\r\n';

      assert.throws(() => pem.decode(pemStr), /The "Proc-Type" header must have two subfields/);
    });

    it('should throw when DEK‑Info header has no sub‑fields', function () {
      const pemStr =
        '-----BEGIN NO DEK-----\r\n' +
        'Proc-Type: 4,ENCRYPTED\r\n' +
        'DEK-Info: \r\n' +            // empty value list
        '\r\n' +
        forge.util.encode64('payload') + '\r\n' +
        '-----END NO DEK-----\r\n';

      assert.throws(() => pem.decode(pemStr), /The "DEK-Info" header must have at least one subfield/);
    });

    it('should throw when Proc‑Type is ENCRYPTED but DEK‑Info is missing', function () {
      const pemStr =
        '-----BEGIN MISSING DEK-----\r\n' +
        'Proc-Type: 4,ENCRYPTED\r\n' +
        '\r\n' +
        forge.util.encode64('payload') + '\r\n' +
        '-----END MISSING DEK-----\r\n';

      assert.throws(() => pem.decode(pemStr), /The "DEK-Info" header must be present if "Proc-Type" is "ENCRYPTED"/);
    });

    it('should correctly unfold folded header lines (RFC2822 folding)', function () {
      const pemStr =
        '-----BEGIN FOLDED-----\r\n' +
        'Proc-Type: 4,ENCRYPTED\r\n' +
        'DEK-Info: DES-CBC,0123456789ABCDEF\r\n' +
        'X-Long: first part\r\n' +          // folded line starts with whitespace
        '  second part\r\n' +                // continuation line
        '\r\n' +
        forge.util.encode64('body') + '\r\n' +
        '-----END FOLDED-----\r\n';

      const decoded = pem.decode(pemStr);
      const customHeader = decoded[0].headers.find(h => h.name === 'X-Long');
      assert.ok(customHeader);
      // Values should be concatenated and trimmed of leading whitespace
      assert.deepStrictEqual(customHeader.values, ['first partsecond part']);
    });

    it('should trim leading whitespace in header values (ltrim)', function () {
      // ltrim is used internally when parsing header values.
      const pemStr =
        '-----BEGIN LTRIM-----\r\n' +
        'Proc-Type: 4,ENCRYPTED\r\n' +
        'X-Trim:    spaced\r\n' +   // leading spaces before "spaced"
        '\r\n' +
        forge.util.encode64('x') + '\r\n' +
        '-----END LTRIM-----\r\n';

      const decoded = pem.decode(pemStr);
      const header = decoded[0].headers.find(h => h.name === 'X-Trim');
      assert.ok(header);
      assert.deepStrictEqual(header.values, ['spaced']);
    });

    it('should throw a generic error when no PEM messages are found', function () {
      const emptyStr = 'Just some random text without PEM delimiters';
      assert.throws(() => pem.decode(emptyStr), /Invalid PEM formatted message\./);
    });
  });

  /* ---------------------------------------------------------------------- */
  /* 4.  Round‑trip tests (encode → decode)                                  */
  /* ---------------------------------------------------------------------- */
  describe('Round‑trip encode → decode', function () {
    it('should preserve all fields after a full encode/decode cycle', function () {
      const original = {
        type: 'FULL',
        procType: {version: 4, type: 'ENCRYPTED'},
        contentDomain: 'RFC822',
        dekInfo: {algorithm: 'AES-256-CBC', parameters: '00112233445566778899AABBCCDDEEFF'},
        headers: [
          {name: 'X-Custom-1', values: ['value1']},
          {name: 'X-Custom-2', values: ['value2', 'value3']}
        ],
        body: forge.util.encodeUtf8('The quick brown fox jumps over the lazy dog')
      };
      const pemStr = pem.encode(original);
      const decoded = pem.decode(pemStr)[0];

      // Compare primitive fields
      assert.strictEqual(decoded.type, original.type);
      assert.deepStrictEqual(decoded.procType, original.procType);
      assert.strictEqual(decoded.contentDomain, original.contentDomain);
      assert.deepStrictEqual(decoded.dekInfo, original.dekInfo);
      assert.strictEqual(decoded.body, original.body);

      // Compare custom headers (order must be preserved)
      assert.deepStrictEqual(decoded.headers, original.headers);
    });
  });
});
