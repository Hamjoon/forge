/* eslint-env mocha */
const assert = require('assert');
const pem = require('node-forge/lib/pem');
const forge = require('node-forge');

/**
 * Helper that creates a binary‑string body from a UTF‑8 string.
 * node‑forge’s util functions expect raw binary strings.
 */
function binaryFromUtf8(str) {
  return Buffer.from(str, 'utf8').toString('binary');
}

/**
 * Helper that builds a minimal PEM object.
 */
function makeMsg(overrides = {}) {
  const base = {
    type: 'TEST MESSAGE',
    procType: null,
    contentDomain: null,
    dekInfo: null,
    headers: [],
    body: binaryFromUtf8('sample body')
  };
  return Object.assign(base, overrides);
}

/**
 * Normalises line‑endings to CRLF (the implementation always uses CRLF).
 */
function normalizeCRLF(str) {
  return str.replace(/\r?\n/g, '\r\n');
}

/* -------------------------------------------------------------------------- */
/*  Encode tests                                                             */
/* -------------------------------------------------------------------------- */
describe('pem.encode', function () {
  it('encodes a minimal message (no optional headers)', function () {
    const msg = makeMsg({type: 'FOO', body: binaryFromUtf8('bar')});
    const out = pem.encode(msg);
    const expected =
      '-----BEGIN FOO-----\r\n' +
      forge.util.encode64(msg.body, 64) + '\r\n' +
      '-----END FOO-----\r\n';
    assert.strictEqual(out, expected);
  });

  it('encodes all optional headers in the correct order', function () {
    const msg = makeMsg({
      type: 'RSA PRIVATE KEY',
      procType: {version: 4, type: 'ENCRYPTED'},
      contentDomain: 'RFC822',
      dekInfo: {algorithm: 'DES-CBC', parameters: 'A1B2C3D4E5F6A7B8'},
      headers: [
        {name: 'Comment', values: ['this is a test']},
        {name: 'Another-Header', values: ['value1', 'value2']}
      ]
    });

    const out = pem.encode(msg);

    // Verify that the header order is exactly as the spec requires
    const lines = out.split('\r\n');
    assert.strictEqual(lines[0], '-----BEGIN RSA PRIVATE KEY-----');
    assert.strictEqual(lines[1], 'Proc-Type: 4,ENCRYPTED');
    assert.strictEqual(lines[2], 'Content-Domain: RFC822');
    assert.strictEqual(lines[3], 'DEK-Info: DES-CBC,A1B2C3D4E5F6A7B8');
    assert.strictEqual(lines[4], 'Comment: this is a test');
    assert.strictEqual(lines[5], 'Another-Header: value1,value2');
    // blank line separates headers from body
    assert.strictEqual(lines[6], '');
    // body line(s) follow
    assert.ok(lines[7].length > 0);
    // closing line
    assert.strictEqual(lines[lines.length - 2], '-----END RSA PRIVATE KEY-----');
  });

  it('folds a very long header value according to RFC‑2822 rules', function () {
    // Create a header whose folded representation will be longer than 65 chars
    const longValue = Array(20).fill('X').join(''); // 20 characters
    const veryLongHeader = {
      name: 'X-Long-Header',
      values: [longValue, longValue, longValue] // total > 65 after commas
    };
    const msg = makeMsg({
      type: 'LONG',
      headers: [veryLongHeader]
    });

    const out = pem.encode(msg);
    const headerBlock = out.split('\r\n').slice(1, -2).join('\r\n'); // everything between BEGIN and blank line

    // The header must contain CRLF + a space before the continuation
    const foldedLines = headerBlock.split('\r\n');
    // first line contains the header name
    assert.ok(/^X-Long-Header:/.test(foldedLines[0]));
    // subsequent lines must start with a single space (folded continuation)
    for (let i = 1; i < foldedLines.length; i++) {
      assert.ok(/^ /.test(foldedLines[i]), 'Continuation line should start with a space');
    }
  });

  it('respects the maxline option for the body', function () {
    const body = binaryFromUtf8('ABCDEFGHIJKLMNOPQRSTUVWXYZ'); // 26 bytes
    const msg = makeMsg({type: 'MAXLINE', body});
    const out = pem.encode(msg, {maxline: 10});

    // After the blank line, body should be split into chunks of at most 10 chars
    const parts = out.split('\r\n');
    const bodyLines = parts.slice(parts.indexOf('') + 1, parts.length - 2);
    bodyLines.forEach(line => assert.ok(line.length <= 10));
  });

  it('produces a round‑trip compatible PEM string (encode → decode)', function () {
    const original = makeMsg({
      type: 'ROUNDTRIP',
      procType: {version: 4, type: 'ENCRYPTED'},
      contentDomain: 'RFC822',
      dekInfo: {algorithm: 'AES-256-CBC', parameters: '00112233445566778899AABBCCDDEEFF'},
      headers: [
        {name: 'Custom', values: ['  leading space', 'trailing space   ', '  both  ']},
        {name: 'Another', values: ['value']}
      ]
    });

    const pemString = pem.encode(original);
    const decoded = pem.decode(pemString)[0];

    // Body should be identical (binary string)
    assert.strictEqual(decoded.body, original.body);
    // Type and optional fields should survive the round‑trip
    assert.deepStrictEqual(decoded.type, original.type);
    assert.deepStrictEqual(decoded.procType, original.procType);
    assert.strictEqual(decoded.contentDomain, original.contentDomain);
    assert.deepStrictEqual(decoded.dekInfo, original.dekInfo);
    // Header values are trimmed by ltrim – ensure leading whitespace is removed
    assert.deepStrictEqual(decoded.headers[0].values, [
      'leading space',
      'trailing space',
      'both'
    ]);
    // The non‑custom header stays unchanged
    assert.deepStrictEqual(decoded.headers[1].values, ['value']);
  });
});

/* -------------------------------------------------------------------------- */
/*  Decode tests                                                             */
/* -------------------------------------------------------------------------- */
describe('pem.decode', function () {
  it('decodes a simple PEM message without any optional headers', function () {
    const body = binaryFromUtf8('hello world');
    const pemStr =
      '-----BEGIN SIMPLE-----\r\n' +
      forge.util.encode64(body) + '\r\n' +
      '-----END SIMPLE-----\r\n';
    const msgs = pem.decode(pemStr);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.strictEqual(msg.type, 'SIMPLE');
    assert.strictEqual(msg.body, body);
    assert.strictEqual(msg.procType, null);
    assert.strictEqual(msg.contentDomain, null);
    assert.strictEqual(msg.dekInfo, null);
    assert.deepStrictEqual(msg.headers, []);
  });

  it('decodes all optional headers and preserves their values', function () {
    const body = binaryFromUtf8('test');
    const pemStr =
      '-----BEGIN RSA PRIVATE KEY-----\r\n' +
      'Proc-Type: 4,ENCRYPTED\r\n' +
      'Content-Domain: RFC822\r\n' +
      'DEK-Info: DES-CBC,ABCDEF0123456789\r\n' +
      'Comment: a comment\r\n' +
      'X-Custom:  value1 , value2 ,value3\r\n' +
      '\r\n' +
      forge.util.encode64(body) + '\r\n' +
      '-----END RSA PRIVATE KEY-----\r\n';
    const [msg] = pem.decode(pemStr);
    assert.strictEqual(msg.type, 'RSA PRIVATE KEY');
    assert.deepStrictEqual(msg.procType, {version: '4', type: 'ENCRYPTED'});
    assert.strictEqual(msg.contentDomain, 'RFC822');
    assert.deepStrictEqual(msg.dekInfo, {algorithm: 'DES-CBC', parameters: 'ABCDEF0123456789'});
    // custom headers
    assert.strictEqual(msg.headers.length, 2);
    assert.deepStrictEqual(msg.headers[0], {name: 'Comment', values: ['a comment']});
    assert.deepStrictEqual(msg.headers[1], {name: 'X-Custom', values: ['value1', 'value2', 'value3']});
  });

  it('folded header lines are unfolded correctly (ltrim exercised)', function () {
    // Build a PEM string where the "X-Long" header is folded across lines
    const body = binaryFromUtf8('data');
    const longHeader = 'X-Long-Header: ' + Array(30).fill('A').join('') + ',B\r\n' +
                       ' C,D\r\n' + ' E\r\n';
    const pemStr =
      '-----BEGIN FOLDED-----\r\n' +
      'Proc-Type: 4,ENCRYPTED\r\n' +
      longHeader +
      '\r\n' +
      forge.util.encode64(body) + '\r\n' +
      '-----END FOLDED-----\r\n';
    const [msg] = pem.decode(pemStr);
    // The values should be trimmed of leading spaces on each continuation piece
    const expectedValues = [
      Array(30).fill('A').join('') + 'B',
      'C',
      'D',
      'E'
    ];
    assert.deepStrictEqual(msg.headers[0].values, expectedValues);
  });

  it('recognises "NEW CERTIFICATE REQUEST" as "CERTIFICATE REQUEST"', function () {
    const body = binaryFromUtf8('req');
    const pemStr =
      '-----BEGIN NEW CERTIFICATE REQUEST-----\r\n' +
      forge.util.encode64(body) + '\r\n' +
      '-----END NEW CERTIFICATE REQUEST-----\r\n';
    const [msg] = pem.decode(pemStr);
    assert.strictEqual(msg.type, 'CERTIFICATE REQUEST');
  });

  it('decodes multiple PEM messages concatenated together', function () {
    const body1 = binaryFromUtf8('first');
    const body2 = binaryFromUtf8('second');
    const pemStr =
      '-----BEGIN ONE-----\r\n' + forge.util.encode64(body1) + '\r\n' +
      '-----END ONE-----\r\n' +
      '-----BEGIN TWO-----\r\n' + forge.util.encode64(body2) + '\r\n' +
      '-----END TWO-----\r\n';
    const msgs = pem.decode(pemStr);
    assert.strictEqual(msgs.length, 2);
    assert.strictEqual(msgs[0].type, 'ONE');
    assert.strictEqual(msgs[0].body, body1);
    assert.strictEqual(msgs[1].type, 'TWO');
    assert.strictEqual(msgs[1].body, body2);
  });

  it('throws when the first encapsulated header is not Proc-Type', function () {
    const pemStr =
      '-----BEGIN BAD-----\r\n' +
      'Content-Domain: RFC822\r\n' +
      '\r\n' +
      forge.util.encode64(binaryFromUtf8('x')) + '\r\n' +
      '-----END BAD-----\r\n';
    assert.throws(() => pem.decode(pemStr), /first encapsulated header must be "Proc-Type"/);
  });

  it('throws when Proc-Type does not contain exactly two sub‑fields', function () {
    const pemStr =
      '-----BEGIN BADPROC-----\r\n' +
      'Proc-Type: 4\r\n' + // only one sub‑field
      '\r\n' +
      forge.util.encode64(binaryFromUtf8('y')) + '\r\n' +
      '-----END BADPROC-----\r\n';
    assert.throws(() => pem.decode(pemStr), /Proc-Type header must have two subfields/);
  });

  it('throws when an ENCRYPTED Proc‑Type lacks a DEK‑Info header', function () {
    const pemStr =
      '-----BEGIN ENCRYPTED-----\r\n' +
      'Proc-Type: 4,ENCRYPTED\r\n' +
      '\r\n' +
      forge.util.encode64(binaryFromUtf8('z')) + '\r\n' +
      '-----END ENCRYPTED-----\r\n';
    assert.throws(() => pem.decode(pemStr), /DEK-Info header must be present/);
  });

  it('throws when DEK-Info header is present but empty', function () {
    const pemStr =
      '-----BEGIN EMPTYDEK-----\r\n' +
      'Proc-Type: 4,ENCRYPTED\r\n' +
      'DEK-Info: \r\n' + // no sub‑fields
      '\r\n' +
      forge.util.encode64(binaryFromUtf8('z')) + '\r\n' +
      '-----END EMPTYDEK-----\r\n';
    assert.throws(() => pem.decode(pemStr), /DEK-Info" header must have at least one subfield/);
  });

  it('throws when the input string contains no PEM messages', function () {
    const pemStr = 'Just some random text without PEM delimiters';
    assert.throws(() => pem.decode(pemStr), /Invalid PEM formatted message\./);
  });
});
