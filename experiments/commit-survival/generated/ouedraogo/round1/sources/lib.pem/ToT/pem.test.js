/**
 * Mocha test suite for the internal helpers of node‑forge's PEM module:
 *   - foldHeader
 *   - ltrim
 *
 * The tests cover typical usage, edge‑cases and error scenarios.
 * No third‑party libraries are used – only Node's built‑in `assert`
 * and the `node-forge` package itself.
 */

const assert = require('assert');
const forge = require('node-forge');               // needed for util helpers
const pem = require('node-forge/lib/pem');          // the module under test

describe('node-forge/lib/pem internal helpers', () => {

  /* ---------------------------------------------------------------------- *
   *  ltrim – simple left‑trim implementation
   * ---------------------------------------------------------------------- */
  describe('ltrim()', () => {
    it('should remove leading spaces', () => {
      assert.strictEqual(pem.ltrim('   hello'), 'hello');
    });

    it('should remove leading tabs', () => {
      assert.strictEqual(pem.ltrim('\t\tworld'), 'world');
    });

    it('should remove mixed whitespace', () => {
      assert.strictEqual(pem.ltrim(' \t  mixed'), 'mixed');
    });

    it('should leave a string unchanged when there is no leading whitespace', () => {
      assert.strictEqual(pem.ltrim('node-forge'), 'node-forge');
    });

    it('should return an empty string when the input is only whitespace', () => {
      assert.strictEqual(pem.ltrim(' \t \n\r'), '');
    });

    it('should return the original string when it is empty', () => {
      assert.strictEqual(pem.ltrim(''), '');
    });

    it('should throw a TypeError when the argument is not a string', () => {
      assert.throws(() => pem.ltrim(null), TypeError);
      assert.throws(() => pem.ltrim(undefined), TypeError);
      assert.throws(() => pem.ltrim(12345), TypeError);
      assert.throws(() => pem.ltrim({}), TypeError);
    });
  });

  /* ---------------------------------------------------------------------- *
   *  foldHeader – header folding according to RFC 1421
   * ---------------------------------------------------------------------- */
  describe('foldHeader()', () => {
    const CRLF = '\r\n';

    /**
     * Helper that splits a folded header into its logical lines (without the
     * trailing CRLF) so we can measure line lengths.
     */
    function splitLines(folded) {
      // The last line always ends with CRLF – remove the empty element after split.
      return folded.split(CRLF).filter(Boolean);
    }

    it('should return a single line when the header is short', () => {
      const header = { name: 'Proc-Type', values: ['4', 'ENCRYPTED'] };
      const result = pem.foldHeader(header);
      const lines = splitLines(result);
      // Expected format: "Proc-Type: 4,ENCRYPTED\r\n"
      assert.strictEqual(lines.length, 1);
      assert.strictEqual(lines[0], 'Proc-Type: 4,ENCRYPTED');
    });

    it('should fold a long header value at a space/comma boundary', () => {
      // Create a value of 80 characters (no internal spaces) – the algorithm
      // will fold at the last comma or whitespace before column 65.
      const longValue = 'A'.repeat(70);
      const header = { name: 'X-Long-Header', values: [longValue] };
      const result = pem.foldHeader(header);
      const lines = splitLines(result);

      // The first line should be <= 65 characters (excluding CRLF)
      assert.ok(lines[0].length <= 65, 'first line exceeds 65 chars');

      // The second line must start with a single space (folded line indicator)
      assert.ok(/^ /.test(lines[1]), 'folded line does not start with a space');

      // Re‑assemble the lines (removing the folding space) and compare to the original.
      const recombined = lines.map(l => l.trimStart()).join('');
      assert.strictEqual(recombined, `X-Long-Header: ${longValue}`);
    });

    it('should preserve commas when folding', () => {
      const values = [
        'firstvalue',
        'secondvalue',
        'thirdvalue',
        'fourthvalue',
        'fifthvalue',
        'sixthvalue'
      ]; // total length > 65 when joined with commas
      const header = { name: 'X-CSV', values };
      const result = pem.foldHeader(header);
      const lines = splitLines(result);

      // Each line (except possibly the last) must be <= 65 chars
      lines.forEach(line => {
        assert.ok(line.length <= 65, `line too long: ${line.length}`);
      });

      // All commas must still be present in the joined representation
      const recombined = lines.map(l => l.trimStart()).join('');
      assert.strictEqual(
        recombined,
        `X-CSV: ${values.join(',')}`,
        'comma separation lost after folding'
      );
    });

    it('should insert a space after a CRLF occurring inside a value', () => {
      const valueWithCRLF = 'AAA\r\nBBB';
      const header = { name: 'X-Embedded', values: [valueWithCRLF] };
      const result = pem.foldHeader(header);
      // The internal CRLF should become "AAA\r\n BBB"
      assert.ok(result.includes('AAA\r\n BBB'), 'embedded CRLF not space‑prefixed');
    });

    it('should correctly handle an empty values array (produces just the name and colon)', () => {
      const header = { name: 'X-Empty', values: [] };
      const result = pem.foldHeader(header);
      const lines = splitLines(result);
      assert.strictEqual(lines.length, 1);
      assert.strictEqual(lines[0], 'X-Empty: ');
    });

    it('should not modify header names that already contain spaces', () => {
      const header = { name: 'X-Name With Space', values: ['val'] };
      const result = pem.foldHeader(header);
      const lines = splitLines(result);
      assert.strictEqual(lines[0], 'X-Name With Space: val');
    });

    it('should work when values contain leading/trailing whitespace (they are not trimmed)', () => {
      const header = { name: 'X-Trim', values: ['  left', 'right  '] };
      const result = pem.foldHeader(header);
      const lines = splitLines(result);
      // Values are joined with commas, whitespace is preserved.
      assert.strictEqual(lines[0], 'X-Trim:   left,right  ');
    });
  });

  /* ---------------------------------------------------------------------- *
   *  Integration test – encode() uses foldHeader internally
   * ---------------------------------------------------------------------- */
  describe('integration via pem.encode() / pem.decode()', () => {
    const sampleBody = forge.util.createBuffer('Hello PEM world!').bytes();

    const sampleMsg = {
      type: 'TEST MESSAGE',
      procType: { version: 4, type: 'ENCRYPTED' },
      contentDomain: 'RFC822',
      dekInfo: { algorithm: 'DES-CBC', parameters: 'A1B2C3D4E5F6A7B8' },
      headers: [
        { name: 'X-Custom-Header', values: ['first', 'second', 'third'] },
        { name: 'X-Long-Header', values: ['A'.repeat(80)] } // forces folding
      ],
      body: sampleBody
    };

    it('should round‑trip a PEM message and preserve all fields', () => {
      const encoded = pem.encode(sampleMsg, { maxline: 64 });
      const decodedArray = pem.decode(encoded);
      assert.strictEqual(decodedArray.length, 1, 'expected a single PEM message');

      const decoded = decodedArray[0];
      // Verify primitive fields
      assert.strictEqual(decoded.type, sampleMsg.type);
      assert.deepStrictEqual(decoded.procType, {
        version: String(sampleMsg.procType.version), // encode stores version as string
        type: sampleMsg.procType.type
      });
      assert.strictEqual(decoded.contentDomain, sampleMsg.contentDomain);
      assert.deepStrictEqual(decoded.dekInfo, sampleMsg.dekInfo);
      // Verify custom headers (order must be preserved)
      assert.strictEqual(decoded.headers.length, sampleMsg.headers.length);
      decoded.headers.forEach((h, i) => {
        const orig = sampleMsg.headers[i];
        assert.strictEqual(h.name, orig.name);
        assert.deepStrictEqual(h.values, orig.values);
      });
      // Verify body (binary data)
      assert.strictEqual(decoded.body, sampleMsg.body);
    });

    it('should correctly fold very long header names/values during encode', () => {
      const encoded = pem.encode(sampleMsg);
      // The long header we added should contain a folded line ("\r\n ")
      const foldedPattern = /X-Long-Header: A{65}\r\n A{15}/;
      assert.ok(foldedPattern.test(encoded), 'Long header not folded as expected');
    });

    it('should reject a PEM block missing the mandatory Proc‑Type when encrypted', () => {
      const brokenMsg = {
        type: 'BROKEN',
        // procType omitted intentionally
        dekInfo: { algorithm: 'DES-CBC', parameters: '1234' },
        body: sampleBody
      };
      const encoded = pem.encode(brokenMsg);
      // Manually remove the Proc‑Type line to simulate the error condition
      const tampered = encoded.replace(/Proc-Type:.*\r\n/, '');
      assert.throws(() => pem.decode(tampered), /Invalid PEM formatted message/);
    });

    it('should accept the "NEW CERTIFICATE REQUEST" alias', () => {
      const certReq = {
        type: 'NEW CERTIFICATE REQUEST',
        body: sampleBody
      };
      const encoded = pem.encode(certReq);
      const decoded = pem.decode(encoded);
      assert.strictEqual(decoded[0].type, 'CERTIFICATE REQUEST');
    });
  });
});
