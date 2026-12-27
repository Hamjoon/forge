const assert = require('assert');
const node_forge = require('node-forge');

describe('pem.encode', function () {
  // a reusable PEM message object
  let baseMsg;

  // -------------------------------------------------------------------------
  // Hook: runs once before the whole suite
  // -------------------------------------------------------------------------
  before(function () {
    // No global initialization needed for node-forge
  });

  // -------------------------------------------------------------------------
  // Hook: runs before each test – we clone a fresh message each time
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // simple binary body (just the ASCII bytes for "Hello World")
    // node-forge expects the body to be a binary *string*, not a Buffer
    const body = Buffer.from('Hello World', 'utf8').toString('binary');

    baseMsg = {
      type: 'TEST MESSAGE',
      // no special headers by default
      procType: null,
      contentDomain: null,
      dekInfo: null,
      headers: [],
      body: body
    };
  });

  // -------------------------------------------------------------------------
  // Hook: runs after each test – clean up references
  // -------------------------------------------------------------------------
  afterEach(function () {
    baseMsg = null;
  });

  // -------------------------------------------------------------------------
  // Hook: runs once after the whole suite
  // -------------------------------------------------------------------------
  after(function () {
    // nothing to clean up
  });

  // -------------------------------------------------------------------------
  // Test 1 – minimal message (type + body only)
  // -------------------------------------------------------------------------
  it('should encode a minimal PEM message correctly', function () {
    const pemStr = node_forge.pem.encode(baseMsg);
    // Expected format:
    // -----BEGIN TEST MESSAGE-----
    // <base64 body>
    // -----END TEST MESSAGE-----
    const lines = pemStr.split(/\r?\n/).filter(l => l.length > 0);
    assert.strictEqual(lines[0], '-----BEGIN TEST MESSAGE-----');
    assert.strictEqual(lines[lines.length - 1], '-----END TEST MESSAGE-----');

    // The body should be base64 of "Hello World"
    const expectedBody = node_forge.util.encode64(baseMsg.body);
    assert.strictEqual(lines[1], expectedBody);
  });

  // -------------------------------------------------------------------------
  // Test 2 – all special headers present
  // -------------------------------------------------------------------------
  it('should encode all special headers in the correct order and format', function () {
    // add special headers
    baseMsg.procType = { version: 4, type: 'ENCRYPTED' };
    baseMsg.contentDomain = 'RFC822';
    baseMsg.dekInfo = { algorithm: 'DES-CBC', parameters: 'A1B2C3D4E5F6' };
    // add a custom header (order matters)
    baseMsg.headers.push({ name: 'X-Custom', values: ['Value1', 'Value2'] });

    const pemStr = node_forge.pem.encode(baseMsg);
    const lines = pemStr.split(/\r?\n/);

    // Header lines (including the blank line after headers)
    const expectedHeaders = [
      'Proc-Type: 4,ENCRYPTED',
      'Content-Domain: RFC822',
      'DEK-Info: DES-CBC,A1B2C3D4E5F6',
      'X-Custom: Value1,Value2',
      '' // blank line separating headers from body
    ];

    // Verify each expected header appears in order (allowing CRLF endings)
    expectedHeaders.forEach((exp, idx) => {
      assert.strictEqual(lines[idx + 1], exp);
    });

    // Verify body line follows the blank line
    const bodyLineIdx = expectedHeaders.length + 1;
    const expectedBody = node_forge.util.encode64(baseMsg.body);
    assert.strictEqual(lines[bodyLineIdx], expectedBody);
  });

  // -------------------------------------------------------------------------
  // Test 3 – maxline option folds the base64 body correctly
  // -------------------------------------------------------------------------
  it('should respect the maxline option when encoding the body', function () {
    // Create a longer body (200 bytes of 'A')
    const longBody = Buffer.alloc(200, 'A').toString('binary');
    baseMsg.body = longBody;

    const maxline = 40; // force short lines
    const pemStr = node_forge.pem.encode(baseMsg, { maxline });

    const lines = pemStr.split(/\r?\n/);
    // Find the index of the first body line (after the blank line if any)
    const firstBodyLine = node_forge.util.encode64(longBody, maxline).split('\r\n')[0];
    const bodyStartIdx = lines.findIndex(l => l === firstBodyLine);

    // Ensure every body line length does not exceed maxline
    for (let i = bodyStartIdx; i < lines.length - 2; ++i) { // exclude END line and final empty line
      if (lines[i] === '') continue; // skip possible blank line before body
      assert.ok(
        lines[i].length <= maxline,
        `Line ${i} exceeds maxline`
      );
    }
  });
});
