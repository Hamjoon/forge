const assert = require('assert');
const node_forge = require('node-forge');

describe('pem.encode', function () {
  let baseMsg;

  before(function () {
    // No global setup required for these tests.
  });

  beforeEach(function () {
    // Reset a minimal PEM message before each test.
    baseMsg = {
      type: 'TEST MESSAGE',
      // forge expects a binary‑encoded string for the body.
      body: Buffer.from('Hello World!').toString('binary')
    };
  });

  afterEach(function () {
    // Nothing to clean up after each test.
  });

  after(function () {
    // No global teardown needed.
  });

  it('should encode a minimal PEM message', function () {
    const pemStr = node_forge.pem.encode(baseMsg);
    const expectedHeader = '-----BEGIN TEST MESSAGE-----\r\n';
    const expectedFooter = '-----END TEST MESSAGE-----\r\n';

    assert.ok(pemStr.startsWith(expectedHeader), 'Missing BEGIN line');
    assert.ok(pemStr.endsWith(expectedFooter), 'Missing END line');

    // Verify body is correctly base64‑encoded.
    const bodyBase64 = node_forge.util.encode64(baseMsg.body, 64);
    assert.ok(pemStr.includes(bodyBase64), 'Body not correctly encoded');
  });

  it('should include Proc‑Type header when provided', function () {
    baseMsg.procType = { version: 4, type: 'ENCRYPTED' };
    const pemStr = node_forge.pem.encode(baseMsg);
    assert.ok(
      pemStr.includes('Proc-Type: 4,ENCRYPTED\r\n'),
      'Proc‑Type header missing or malformed'
    );
  });

  it('should include Content‑Domain header when provided', function () {
    baseMsg.contentDomain = 'RFC822';
    const pemStr = node_forge.pem.encode(baseMsg);
    assert.ok(
      pemStr.includes('Content-Domain: RFC822\r\n'),
      'Content‑Domain header missing'
    );
  });

  it('should include DEK‑Info header with parameters', function () {
    baseMsg.dekInfo = { algorithm: 'DES-CBC', parameters: 'A1B2C3D4E5F6' };
    const pemStr = node_forge.pem.encode(baseMsg);
    assert.ok(
      pemStr.includes('DEK-Info: DES-CBC,A1B2C3D4E5F6\r\n'),
      'DEK‑Info header missing or malformed'
    );
  });

  it('should encode custom headers preserving order', function () {
    baseMsg.headers = [
      { name: 'X-Custom-1', values: ['value1'] },
      { name: 'X-Custom-2', values: ['value2', 'value3'] }
    ];
    const pemStr = node_forge.pem.encode(baseMsg);
    const idx1 = pemStr.indexOf('X-Custom-1: value1\r\n');
    const idx2 = pemStr.indexOf('X-Custom-2: value2,value3\r\n');
    assert.ok(
      idx1 !== -1 && idx2 !== -1 && idx1 < idx2,
      'Custom headers order not preserved'
    );
  });

  it('should respect maxline option for body wrapping', function () {
    // Create a longer body (200 bytes of "A").
    const longData = Buffer.alloc(200, 'A').toString('binary');
    baseMsg.body = longData;

    const pemStr = node_forge.pem.encode(baseMsg, { maxline: 40 });

    // Split into lines; the first line is BEGIN, the last is END.
    const lines = pemStr.split('\r\n');

    // Identify body lines: after the BEGIN line and any header lines,
    // up to but not including the END line.
    // Since this test uses only the minimal header, body starts at index 1.
    const bodyLines = lines.slice(1, lines.length - 1);

    bodyLines.forEach(line => {
      if (line.length > 0) {
        assert.ok(
          line.length <= 40,
          `Body line exceeds maxline (length ${line.length})`
        );
      }
    });
  });
});
