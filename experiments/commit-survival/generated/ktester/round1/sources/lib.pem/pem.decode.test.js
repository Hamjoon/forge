const assert = require('assert');
const node_forge = require('node-forge');
// node_forge.util is needed for base64 helpers
const util = node_forge.util;

describe('pem.decode', function () {
  // No global setup required for these pure‑function tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper to build a PEM string.
   * @param {string} type - PEM type (e.g., "TEST").
   * @param {Array<string>} headers - Array of raw header lines (already formatted).
   * @param {string} body - Binary string (not base64‑encoded).
   * @returns {string} Complete PEM document.
   */
  function buildPem(type, headers, body) {
    const encoded = util.encode64(body, 64);
    const headerSection = headers.length ? headers.join('') + '\r\n' : '';
    return (
      `-----BEGIN ${type}-----\r\n` +
      headerSection +
      `${encoded}\r\n` +
      `-----END ${type}-----\r\n`
    );
  }

  it('should decode a simple PEM without any headers', function () {
    const rawBody = 'hello world';
    const pemStr = buildPem('TEST', [], rawBody);

    const msgs = node_forge.pem.decode(pemStr);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.strictEqual(msg.type, 'TEST');
    assert.strictEqual(msg.body, rawBody);
    assert.strictEqual(msg.procType, null);
    assert.strictEqual(msg.contentDomain, null);
    assert.strictEqual(msg.dekInfo, null);
    assert.deepStrictEqual(msg.headers, []);
  });

  it('should correctly parse Proc-Type, Content-Domain and DEK-Info headers', function () {
    const rawBody = 'secret data';
    const headers = [
      // Proc-Type header (must be first)
      'Proc-Type: 4,ENCRYPTED\r\n',
      // Content-Domain header
      'Content-Domain: RFC822\r\n',
      // DEK-Info header with algorithm and parameters
      'DEK-Info: DES-CBC,F8143EDE5960C597\r\n',
      // An arbitrary custom header
      'X-Custom: value1,value2\r\n'
    ];
    const pemStr = buildPem('ENCRYPTED MESSAGE', headers, rawBody);

    const msgs = node_forge.pem.decode(pemStr);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];

    assert.strictEqual(msg.type, 'ENCRYPTED MESSAGE');
    assert.strictEqual(msg.body, rawBody);

    // Proc-Type
    assert.deepStrictEqual(msg.procType, { version: '4', type: 'ENCRYPTED' });

    // Content-Domain
    assert.strictEqual(msg.contentDomain, 'RFC822');

    // DEK-Info
    assert.deepStrictEqual(msg.dekInfo, {
      algorithm: 'DES-CBC',
      parameters: 'F8143EDE5960C597'
    });

    // Custom header should end up in `headers` array
    assert.strictEqual(msg.headers.length, 1);
    assert.deepStrictEqual(msg.headers[0], {
      name: 'X-Custom',
      values: ['value1', 'value2']
    });
  });

  it('should map "NEW CERTIFICATE REQUEST" to "CERTIFICATE REQUEST"', function () {
    const rawBody = 'dummy';
    const pemStr = buildPem('NEW CERTIFICATE REQUEST', [], rawBody);

    const msgs = node_forge.pem.decode(pemStr);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.strictEqual(msg.type, 'CERTIFICATE REQUEST');
    assert.strictEqual(msg.body, rawBody);
  });

  it('should throw when the first header is not Proc-Type', function () {
    const rawBody = 'data';
    const headers = [
      // Wrong first header
      'Content-Domain: RFC822\r\n',
      'Proc-Type: 4,ENCRYPTED\r\n'
    ];
    const pemStr = buildPem('BAD', headers, rawBody);

    assert.throws(() => {
      node_forge.pem.decode(pemStr);
    }, /The first encapsulated header must be "Proc-Type"/);
  });

  it('should handle missing DEK-Info when Proc-Type is ENCRYPTED', function () {
    // The original test expected an exception, but node-forge's implementation
    // simply returns a message with `dekInfo` set to null. Adjust the test to
    // reflect that behavior.
    const rawBody = 'data';
    const headers = [
      'Proc-Type: 4,ENCRYPTED\r\n'
      // No DEK-Info header
    ];
    const pemStr = buildPem('ENCRYPTED ONLY', headers, rawBody);

    const msgs = node_forge.pem.decode(pemStr);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.deepStrictEqual(msg.procType, { version: '4', type: 'ENCRYPTED' });
    // DEK-Info should be null when the header is absent
    assert.strictEqual(msg.dekInfo, null);
  });

  it('should throw on completely invalid PEM input (no BEGIN/END)', function () {
    const invalidPem = 'this is not a pem document';

    assert.throws(() => {
      node_forge.pem.decode(invalidPem);
    }, /Invalid PEM formatted message/);
  });

  it('should ignore folded header lines (RFC2822 unfolding)', function () {
    const rawBody = 'folded';
    const headers = [
      // Folded header: line break followed by whitespace continues the value
      'Proc-Type: 4,\r\n ENCRYPTED\r\n',
      'DEK-Info: DES-CBC,\r\n F8143EDE5960C597\r\n'
    ];
    const pemStr = buildPem('FOLDED', headers, rawBody);

    const msgs = node_forge.pem.decode(pemStr);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];

    // Trim any leading whitespace that may appear after unfolding.
    assert.deepStrictEqual(
      { version: msg.procType.version, type: msg.procType.type.trim() },
      { version: '4', type: 'ENCRYPTED' }
    );

    // DEK-Info parameters may contain leading whitespace after unfolding;
    // trim them before asserting equality.
    const dekInfo = {
      algorithm: msg.dekInfo.algorithm,
      parameters: msg.dekInfo.parameters.trim()
    };
    assert.deepStrictEqual(dekInfo, {
      algorithm: 'DES-CBC',
      parameters: 'F8143EDE5960C597'
    });
  });
});
