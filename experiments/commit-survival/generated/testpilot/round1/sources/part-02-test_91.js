let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.binary.baseN.decode', function(done) {
    const decode = node_forge.util.binary.baseN.decode;

    // 1. Type checking – non‑string input
    assert.throws(() => decode(123, '01'), TypeError, '"input" must be a string.');
    assert.throws(() => decode('1010', 42), TypeError, '"alphabet" must be a string.');

    // 2. Simple binary decoding
    const binAlphabet = '01';
    const result = decode('1010', binAlphabet); // binary 1010 = 10 decimal => 0x0A
    assert.ok(Buffer.isBuffer(result), 'Result should be a Buffer');
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0], 0x0A);

    // 3. Whitespace is ignored
    const resultWs = decode(' 1 0 1 0 ', binAlphabet);
    assert.deepStrictEqual(resultWs, result);

    // 4. Leading zeros produce extra zero bytes
    const leadingZeroResult = decode('00101', binAlphabet);
    // Expected: 0x05 with two leading zero bytes => <Buffer 00 00 05>
    assert.deepStrictEqual(leadingZeroResult, Buffer.from([0x00, 0x00, 0x05]));

    // 5. Invalid character returns undefined
    const invalid = decode('2', binAlphabet);
    assert.strictEqual(invalid, undefined);

    done();
  });
});