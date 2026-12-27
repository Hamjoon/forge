let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.encodeUtf8', function(done) {
        const testStrings = [
            '',
            'hello',
            'こんにちは',          // Japanese Hiragana
            '😀',                // Emoji (surrogate pair)
            '𐍈',                // Character outside BMP
            'a\u0300',           // Latin letter with combining diacritic
            'Café',              // Accented Latin character
            '𝔘𝔫𝔦𝔠𝔬𝔡𝔢'           // Gothic letters (supplementary plane)
        ];

        testStrings.forEach(str => {
            // Expected UTF‑8 binary string using Node's Buffer
            const expected = Buffer.from(str, 'utf8').toString('binary');
            const actual = node_forge.util.encodeUtf8(str);
            assert.strictEqual(actual, expected, `encodeUtf8 failed for "${str}"`);
        });

        done();
    });
});