*
 * Mocha test suite for the `node-forge/lib/pem` module.
 *
 * The tests cover:
 *   • Exported API (`encode`, `decode`)
 *   • Indirect verification of the internal helpers `foldHeader` and `ltrim`
 *   • Normal operation, edge‑cases and error handling.
 *
 * Run with:
 *   $ mocha pem.test.js
 *
 * -------------------------------------------------------------------------
 * NOTE: Only Node built‑in modules and `node-forge` are used.
 */
const assert = require('assert');
const forge = require('node-forge');
const pem = require('node-forge/lib/pem');

describe('PEM Module – Exported Functions', function () {
  /**
   * -----------------------------------------------------------------------
   * 1.  Exported function signatures
   * -----------------------------------------------------------------------
   *   pem.encode(msg, options?)
   *       msg – {type:string, procType?, contentDomain?, dekInfo?, headers?, body:string}
   *       options – {maxline?:number}
   *
   *   pem.decode(str)
   *       str – PEM formatted string (may contain one or many messages)
   *
   * Both functions return the transformed value (string / array of objects).
   */
});

/* -------------------------------------------------------------------------
 * Helper to create a simple PEM object.
 * ------------------------------------------------------------------------- */
function makeMessage(overrides = {}) {
  return Object.assign({
    type: 'TEST MESSAGE',
    procType: null,
    contentDomain: null,
    dekInfo: null,
    headers: [],
    body: 'Hello World'                // binary string (Forge works with binary strings)
  }, overrides);
}

/* -------------------------------------------------------------------------
 * 2.  Basic encode / decode round‑trip
 * ------------------------------------------------------------------------- */
describe('pem.encode / pem.decode – basic functionality', function () {
  it('should encode a minimal PEM object and decode it back unchanged', function () {
    const msg = makeMessage();
    const pemStr = pem.encode(msg);
    const decoded = pem.decode(pemStr);
    assert.strictEqual(decoded.length, 1);
    const out = decoded[0];
    assert.strictEqual(out.type, msg.type);
    assert.strictEqual(out.body, msg.body);
    assert.strictEqual(out.procType, null);
    assert.deepStrictEqual(out.headers, []);
  });

  it('should preserve Proc‑Type, Content‑Domain, DEK‑Info and custom headers', function () {
    const msg = makeMessage({
      procType: { version: 4, type: 'ENCRYPTED' },
      contentDomain: 'RFC822',
      dekInfo: { algorithm: 'DES-CBC', parameters: 'A1B2C3D4E5F6' },
      headers: [
        { name: 'X-Custom-Header', values: ['Value1', 'Value2'] },
        { name: 'Another-Header', values: ['JustOne'] }
      ]
    });
    const pemStr = pem.encode(msg);
    const decoded = pem.decode(pemStr)[0];

    assert.deepStrictEqual(decoded.procType, { version: '4', type: 'ENCRYPTED' });
    assert.strictEqual(decoded.contentDomain, 'RFC822');
    assert.deepStrictEqual(decoded.dekInfo, { algorithm: 'DES-CBC', parameters: 'A1B2C3D4E5F6' });
    assert.strictEqual(decoded.headers.length, 2);
    assert.strictEqual(decoded.headers[0].name, 'X-Custom-Header');
    assert.deepStrictEqual(decoded.headers[0].values, ['Value1', 'Value2']);
    assert.strictEqual(decoded.headers[1].name, 'Another-Header');
    assert.deepStrictEqual(decoded.headers[1].values, ['JustOne']);
  });
});

/* -------------------------------------------------------------------------
 * 3.  Tests that exercise the internal `foldHeader` implementation
 * ------------------------------------------------------------------------- */
describe('pem.encode – header folding (indirect test of foldHeader)', function () {
  it('should fold a very long header value according to RFC‑2822 rules', function () {
    const longValue = 'a'.repeat(120); // > 65 characters → must be folded
    const msg = makeMessage({
      headers: [{ name: 'X-Long-Header', values: [longValue] }]
    });
    const pemStr = pem.encode(msg);
    // The folded header must contain a CRLF followed by a single space
    const headerSection = pemStr.split('\r\n\r\n')[0]; // everything before the blank line
    const foldedLine = headerSection.split('\r\n').find(l => l.startsWith('X-Long-Header:'));

    // The header must contain at least one "\r\n " sequence
    assert.ok(/[\r\n]+ /.test(foldedLine), 'Header line was not folded with CRLF + space');

    // Verify that the total length of the first line (excluding the CRLF) does not exceed 65
    const firstLine = foldedLine.split('\r\n')[0];
    assert.ok(firstLine.length <= 65, 'First folded line exceeds 65 characters');
  });
});

/* -------------------------------------------------------------------------
 * 4.  Tests that exercise the internal `ltrim` implementation
 * ------------------------------------------------------------------------- */
describe('pem.decode – whitespace trimming (indirect test of ltrim)', function () {
  it('should trim leading spaces from header values', function () {
    // Construct a PEM string manually with spaces after commas
    const rawPem = [
      '-----BEGIN TEST MESSAGE-----',
      'Proc-Type: 4,   ENCRYPTED',
      'DEK-Info: DES-CBC,   A1B2C3D4E5F6',
      '',
      forge.util.encode64('trim test'), // body
      '-----END TEST MESSAGE-----'
    ].join('\r\n');

    const decoded = pem.decode(rawPem)[0];
    assert.deepStrictEqual(decoded.procType, { version: '4', type: 'ENCRYPTED' });
    // The DEK‑Info parameters should be trimmed as well
    assert.deepStrictEqual(decoded.dekInfo, { algorithm: 'DES-CBC', parameters: 'A1B2C3D4E5F6' });
  });
});

/* -------------------------------------------------------------------------
 * 5.  Edge‑case & exception handling tests for pem.decode
 * ------------------------------------------------------------------------- */
describe('pem.decode – error handling', function () {
  it('should throw when the input string contains no PEM messages', function () {
    assert.throws(() => pem.decode('not a pem'), /Invalid PEM formatted message/);
  });

  it('should throw when the first encapsulated header is not Proc‑Type', function () {
    const badPem = [
      '-----BEGIN TEST MESSAGE-----',
      'Content-Domain: RFC822',
      '',
      forge.util.encode64('data'),
      '-----END TEST MESSAGE-----'
    ].join('\r\n');
    assert.throws(() => pem.decode(badPem), /first encapsulated header must be "Proc-Type"/);
  });

  it('should throw when Proc‑Type header does not contain exactly two subfields', function () {
    const badPem = [
      '-----BEGIN TEST MESSAGE-----',
      'Proc-Type: 4',
      '',
      forge.util.encode64('data'),
      '-----END TEST MESSAGE-----'
    ].join('\r\n');
    assert.throws(() => pem.decode(badPem), /Proc-Type' header must have two subfields/);
  });

  it('should throw when DEK‑Info header is missing for an ENCRYPTED Proc‑Type', function () {
    const badPem = [
      '-----BEGIN TEST MESSAGE-----',
      'Proc-Type: 4, ENCRYPTED',
      '',
      forge.util.encode64('data'),
      '-----END TEST MESSAGE-----'
    ].join('\r\n');
    assert.throws(() => pem.decode(badPem), /DEK-Info' header must be present if "Proc-Type" is "ENCRYPTED"/);
  });

  it('should throw when DEK‑Info header has no subfields', function () {
    const badPem = [
      '-----BEGIN TEST MESSAGE-----',
      'Proc-Type: 4, ENCRYPTED',
      'DEK-Info:',
      '',
      forge.util.encode64('data'),
      '-----END TEST MESSAGE-----'
    ].join('\r\n');
    assert.throws(() => pem.decode(badPem), /DEK-Info' header must have at least one subfield/);
  });

  it('should correctly handle multiple PEM messages in one string', function () {
    const msg1 = pem.encode(makeMessage({ type: 'ONE' }));
    const msg2 = pem.encode(makeMessage({ type: 'TWO' }));
    const combined = msg1 + msg2;
    const decoded = pem.decode(combined);
    assert.strictEqual(decoded.length, 2);
    assert.strictEqual(decoded[0].type, 'ONE');
    assert.strictEqual(decoded[1].type, 'TWO');
  });

  it('should normalize "NEW CERTIFICATE REQUEST" to "CERTIFICATE REQUEST"', function () {
    const rawPem = [
      '-----BEGIN NEW CERTIFICATE REQUEST-----',
      '',
      forge.util.encode64('abc'),
      '-----END NEW CERTIFICATE REQUEST-----'
    ].join('\r\n');
    const decoded = pem.decode(rawPem)[0];
    assert.strictEqual(decoded.type, 'CERTIFICATE REQUEST');
  });
});

/* -------------------------------------------------------------------------
 * 6.  Additional sanity checks for pem.encode options
 * ------------------------------------------------------------------------- */
describe('pem.encode – options handling', function () {
  it('should respect the maxline option when encoding the body', function () {
    const longBody = 'a'.repeat(200); // body longer than default 64 chars
    const msg = makeMessage({ body: longBody });
    const pemStr = pem.encode(msg, { maxline: 50 });
    // Count the number of lines that contain body data (excluding header/footer)
    const bodyLines = pemStr
      .split('\r\n')
      .filter(line => /^[A-Za-z0-9+\/=]+$/.test(line)); // base64 line
    // Each line should be <= 50 characters
    bodyLines.forEach(line => assert.ok(line.length <= 50, 'Body line exceeds maxline'));
  });
});

/**
 *
