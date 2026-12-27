/**
 * pem.test.js
 *
 * Comprehensive tests for the `node-forge/lib/pem` module.
 *
 * The tests cover:
 *   - pem.encode (including header folding and body line‑length handling)
 *   - pem.decode (including header parsing, error handling and special cases)
 *   - indirect verification of the internal helpers `foldHeader` and `ltrim`
 *
 * Run with Mocha:
 *   $ mocha pem.test.js
 */

const assert = require('assert');
const pem = require('node-forge/lib/pem');

/**
 * Helper to create a simple PEM string without using pem.encode.
 * Useful for constructing malformed PEMs for negative tests.
 */
function rawPemString(beginType, headers, body, endType) {
  const hdr = headers ? headers.join('\r\n') + '\r\n' : '';
  const b64 = Buffer.from(body, 'utf8').toString('base64');
  return [
    `-----BEGIN ${beginType}-----`,
    hdr,
    b64,
    `-----END ${endType}-----`,
    ''
  ].join('\r\n');
}

/* -------------------------------------------------------------------------- */
/*  Encode Tests                                                              */
/* -------------------------------------------------------------------------- */
describe('pem.encode', function () {
  it('should encode a minimal PEM message (no special headers)', function () {
    const msg = {
      type: 'TEST MESSAGE',
      body: 'HelloWorld' // plain string, forge will treat it as binary
    };
    const encoded = pem.encode(msg);
    const lines = encoded.split('\r\n');

    // Verify BEGIN and END lines
    assert.strictEqual(lines[0], '-----BEGIN TEST MESSAGE-----');
    assert.strictEqual(lines[lines.length - 2], '-----END TEST MESSAGE-----');

    // No header lines between BEGIN and empty line before body
    // The empty line is inserted only when procType is present; here it should not exist.
    // Thus the line after BEGIN should be the base64 body.
    const bodyB64 = lines[1];
    assert.strictEqual(bodyB64, 'SGVsbG9Xb3JsZA=='); // "HelloWorld" in base64
  });

  it('should correctly fold long header values', function () {
    const longVal = 'A'.repeat(80); // 80 characters, forces folding (>65)
    const msg = {
      type: 'FOLD',
      procType: { version: 4, type: 'ENCRYPTED' },
      dekInfo: { algorithm: 'DES-CBC', parameters: longVal },
      headers: [{ name: 'Long-Header', values: [longVal] }],
      body: 'data'
    };
    const encoded = pem.encode(msg);
    // The folded header must contain a CRLF followed by a single space
    // after the first 65‑plus characters.
    const foldedHeaderPattern = /Long-Header: A{65,}\r\n A{1,}/;
    assert.ok(foldedHeaderPattern.test(encoded), 'Header was not folded as expected');
  });

  it('should honor the maxline option for the body', function () {
    const msg = {
      type: 'MAXLINE',
      body: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' // 26 chars
    };
    const encoded = pem.encode(msg, { maxline: 4 });
    const bodyLines = encoded.split('\r\n').filter(l => /^[A-Za-z0-9+\/=]+$/.test(l));
    // All body lines must be <= 4 characters (except possibly the last line)
    bodyLines.forEach(line => {
      assert.ok(line.length <= 4, `Body line exceeds maxline: ${line}`);
    });
  });

  it('should round‑trip all fields via encode → decode', function () {
    const original = {
      type: 'ROUNDTRIP',
      procType: { version: 4, type: 'ENCRYPTED' },
      contentDomain: 'RFC822',
      dekInfo: { algorithm: 'DES-CBC', parameters: 'ABCDEF1234567890' },
      headers: [
        { name: 'X-Custom', values: ['Value1', 'Value2'] },
        { name: 'Another-Header', values: ['One'] }
      ],
      body: 'RoundTripTestBody'
    };
    const encoded = pem.encode(original, { maxline: 64 });
    const decoded = pem.decode(encoded);
    assert.strictEqual(decoded.length, 1);
    const msg = decoded[0];

    // Verify primitive fields
    assert.strictEqual(msg.type, original.type);
    assert.deepStrictEqual(msg.procType, original.procType);
    assert.strictEqual(msg.contentDomain, original.contentDomain);
    assert.deepStrictEqual(msg.dekInfo, original.dekInfo);
    assert.strictEqual(msg.body, original.body);
    // Verify custom headers (order must be preserved)
    assert.deepStrictEqual(msg.headers, original.headers);
  });
});

/* -------------------------------------------------------------------------- */
/*  Decode Tests                                                              */
/* -------------------------------------------------------------------------- */
describe('pem.decode', function () {
  it('should parse a PEM with all supported special headers', function () {
    const msg = {
      type: 'FULL',
      procType: { version: 4, type: 'ENCRYPTED' },
      contentDomain: 'RFC822',
      dekInfo: { algorithm: 'DES-CBC', parameters: '1234ABCD' },
      headers: [{ name: 'X-Header', values: ['Value'] }],
      body: 'SomeBody'
    };
    const encoded = pem.encode(msg);
    const decoded = pem.decode(encoded);
    assert.strictEqual(decoded.length, 1);
    const out = decoded[0];
    assert.strictEqual(out.type, msg.type);
    assert.deepStrictEqual(out.procType, msg.procType);
    assert.strictEqual(out.contentDomain, msg.contentDomain);
    assert.deepStrictEqual(out.dekInfo, msg.dekInfo);
    assert.deepStrictEqual(out.headers, msg.headers);
    assert.strictEqual(out.body, msg.body);
  });

  it('should trim leading whitespace in header values (indirect test of ltrim)', function () {
    // Construct a PEM where values have leading spaces after commas
    const raw = rawPemString(
      'CUSTOM',
      [
        'Proc-Type: 4, ENCRYPTED',
        'X-Header:   firstValue,   secondValue ,   thirdValue'
      ],
      'ABCD',
      'CUSTOM'
    );
    const decoded = pem.decode(raw);
    const hdr = decoded[0].headers.find(h => h.name === 'X-Header');
    assert.ok(hdr, 'X-Header not found');
    assert.deepStrictEqual(hdr.values, ['firstValue', 'secondValue', 'thirdValue']);
  });

  it('should treat "NEW CERTIFICATE REQUEST" as "CERTIFICATE REQUEST"', function () {
    const raw = rawPemString(
      'NEW CERTIFICATE REQUEST',
      ['Proc-Type: 4, ENCRYPTED'],
      'ABCD',
      'NEW CERTIFICATE REQUEST'
    );
    const decoded = pem.decode(raw);
    assert.strictEqual(decoded[0].type, 'CERTIFICATE REQUEST');
  });

  it('should throw if the first encapsulated header is not Proc-Type', function () {
    const raw = rawPemString(
      'BAD',
      ['X-Header: value', 'Proc-Type: 4, ENCRYPTED'],
      'ABCD',
      'BAD'
    );
    assert.throws(() => pem.decode(raw), /The first encapsulated header must be "Proc-Type"/);
  });

  it('should throw if Proc-Type does not contain exactly two sub‑fields', function () {
    const raw = rawPemString(
      'BAD',
      ['Proc-Type: 4'],
      'ABCD',
      'BAD'
    );
    assert.throws(() => pem.decode(raw), /The "Proc-Type" header must have two subfields/);
  });

  it('should throw if Proc-Type is ENCRYPTED but DEK-Info is missing', function () {
    const raw = rawPemString(
      'ENCRYPTED',
      ['Proc-Type: 4, ENCRYPTED'],
      'ABCD',
      'ENCRYPTED'
    );
    assert.throws(() => pem.decode(raw), /The "DEK-Info" header must be present if "Proc-Type" is "ENCRYPTED"/);
  });

  it('should throw when no PEM messages are present in the input', function () {
    assert.throws(() => pem.decode(''), /Invalid PEM formatted message\./);
  });

  it('should correctly handle folded header lines (RFC2822 unfolding)', function () {
    // Header line split across two lines, second line starts with whitespace
    const raw = [
      '-----BEGIN TEST-----',
      'Proc-Type: 4, ENCRYPTED',
      'X-Folded-Header: part1',
      '  part2,part3',
      '',
      Buffer.from('body', 'utf8').toString('base64'),
      '-----END TEST-----',
      ''
    ].join('\r\n');

    const decoded = pem.decode(raw);
    const hdr = decoded[0].headers.find(h => h.name === 'X-Folded-Header');
    assert.ok(hdr, 'Folded header not parsed');
    // After unfolding and splitting, we expect three values
    assert.deepStrictEqual(hdr.values, ['part1part2', 'part3']);
  });
});

/* -------------------------------------------------------------------------- */
/*  Internal Helper Indirect Tests                                            */
/* -------------------------------------------------------------------------- */
describe('internal helpers via public API', function () {
  it('foldHeader should insert CRLF + space when a header exceeds 65 characters', function () {
    const longVal = 'B'.repeat(70);
    const msg = {
      type: 'FOLDTEST',
      procType: { version: 4, type: 'ENCRYPTED' },
      dekInfo: { algorithm: 'DES-CBC', parameters: longVal },
      body: 'test'
    };
    const encoded = pem.encode(msg);
    // Look for the folding pattern in the DEK-Info header
    const pattern = /DEK-Info: DES-CBC,[B]{65,}\r\n [B]{1,}/;
    assert.ok(pattern.test(encoded), 'DEK-Info header was not folded as expected');
  });

  it('ltrim should remove leading whitespace from header values', function () {
    // Directly test via decode – we already have a test above, but repeat with a different header
    const raw = rawPemString(
      'LTRIM',
      ['Proc-Type: 4, ENCRYPTED', 'X-Trim:    spaced   ,\t\tmore'],
      'ABCD',
      'LTRIM'
    );
    const decoded = pem.decode(raw);
    const hdr = decoded[0].headers.find(h => h.name === 'X-Trim');
    assert.ok(hdr, 'X-Trim header missing');
    assert.deepStrictEqual(hdr.values, ['spaced', 'more']);
  });
});
