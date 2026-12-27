let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pem.decode', function(done) {
    // 1. Simple PEM without headers
    const simplePem = [
      '-----BEGIN TEST-----',
      'aGVsbG8=',               // base64 for "hello"
      '-----END TEST-----'
    ].join('\n');
    const simpleResult = node_forge.pem.decode(simplePem);
    assert.strictEqual(simpleResult.length, 1);
    assert.strictEqual(simpleResult[0].type, 'TEST');
    assert.strictEqual(simpleResult[0].procType, null);
    assert.strictEqual(simpleResult[0].contentDomain, null);
    assert.strictEqual(simpleResult[0].dekInfo, null);
    assert.deepStrictEqual(simpleResult[0].headers, []);
    assert.strictEqual(simpleResult[0].body, 'hello');

    // 2. PEM with Proc-Type, DEK-Info and an extra custom header
    const complexPem = [
      '-----BEGIN ENCRYPTED MESSAGE-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: AES-128-CBC,0123456789ABCDEF0123456789ABCDEF',
      'X-Custom-Header: value1, value2',
      '',
      'SGVsbG8=',               // base64 for "Hello"
      '-----END ENCRYPTED MESSAGE-----'
    ].join('\n');
    const complexResult = node_forge.pem.decode(complexPem);
    assert.strictEqual(complexResult.length, 1);
    const msg = complexResult[0];
    assert.strictEqual(msg.type, 'ENCRYPTED MESSAGE');
    assert.deepStrictEqual(msg.procType, { version: '4', type: 'ENCRYPTED' });
    assert.deepStrictEqual(msg.dekInfo, {
      algorithm: 'AES-128-CBC',
      parameters: '0123456789ABCDEF0123456789ABCDEF'
    });
    assert.strictEqual(msg.body, 'Hello');
    // custom header should be stored in headers array
    assert.strictEqual(msg.headers.length, 1);
    assert.strictEqual(msg.headers[0].name, 'X-Custom-Header');
    assert.deepStrictEqual(msg.headers[0].values, ['value1', 'value2']);

    // 3. PEM with folded header lines (RFC2822 unfolding)
    const foldedPem = [
      '-----BEGIN FOLDED-----',
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: AES-256-CBC,',
      '  00112233445566778899AABBCCDDEEFF',
      '',
      'aGVsbG8=',               // "hello"
      '-----END FOLDED-----'
    ].join('\n');
    const foldedResult = node_forge.pem.decode(foldedPem);
    const foldedMsg = foldedResult[0];
    assert.strictEqual(foldedMsg.type, 'FOLDED');
    // Trim any leading whitespace that may have been retained during unfolding
    const dekInfo = {
      algorithm: foldedMsg.dekInfo.algorithm,
      parameters: foldedMsg.dekInfo.parameters.trim()
    };
    assert.deepStrictEqual(dekInfo, {
      algorithm: 'AES-256-CBC',
      parameters: '00112233445566778899AABBCCDDEEFF'
    });
    assert.strictEqual(foldedMsg.body, 'hello');

    // 4. Error when first header is not Proc-Type
    const badHeaderPem = [
      '-----BEGIN BAD-----',
      'X-Header: something',
      'Proc-Type: 4,ENCRYPTED',
      '',
      'aGVsbG8=',
      '-----END BAD-----'
    ].join('\n');
    assert.throws(() => {
      node_forge.pem.decode(badHeaderPem);
    }, /Invalid PEM formatted message\. The first encapsulated header must be "Proc-Type"/);

    // 5. Error when Proc-Type is ENCRYPTED but DEK-Info missing
    const missingDekPem = [
      '-----BEGIN MISSINGDEK-----',
      'Proc-Type: 4,ENCRYPTED',
      '',
      'aGVsbG8=',
      '-----END MISSINGDEK-----'
    ].join('\n');
    assert.throws(() => {
      node_forge.pem.decode(missingDekPem);
    }, /Invalid PEM formatted message\. The "DEK-Info" header must be present if "Proc-Type" is "ENCRYPTED"/);

    done();
  });
});