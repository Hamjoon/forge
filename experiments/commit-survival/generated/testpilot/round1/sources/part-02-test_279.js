let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.asn1.fromDer', function(done) {
        const forge = node_forge;

        // 1. Simple DER-encoded INTEGER (value = 5)
        const derInt = String.fromCharCode(0x02, 0x01, 0x05); // Tag=INTEGER, Length=1, Value=0x05
        const asn1Int = forge.asn1.fromDer(derInt);
        assert.strictEqual(asn1Int.type, forge.asn1.Type.INTEGER);
        assert.strictEqual(asn1Int.value, String.fromCharCode(0x05));

        // 2. DER with extra trailing bytes, but parseAllBytes disabled → should NOT throw
        const derWithExtra = String.fromCharCode(0x02, 0x01, 0x05, 0x00, 0x01); // extra 0x00 0x01
        const asn1IntExtra = forge.asn1.fromDer(derWithExtra, { parseAllBytes: false });
        assert.strictEqual(asn1IntExtra.type, forge.asn1.Type.INTEGER);
        assert.strictEqual(asn1IntExtra.value, String.fromCharCode(0x05));

        // 3. Same DER with extra bytes, default options (parseAllBytes true) → should throw
        try {
            forge.asn1.fromDer(derWithExtra);
            // If we get here, the test should fail
            assert.fail('Expected an error due to unparsed DER bytes, but none was thrown.');
        } catch (e) {
            // Verify that the thrown error has the expected properties
            assert(e instanceof Error, 'Thrown object should be an Error');
            // Updated expected message to match the actual error text from node-forge
            assert.strictEqual(e.message, 'Unparsed DER bytes remain after ASN.1 parsing.');
            // byteCount should be the original length of the input
            assert.strictEqual(e.byteCount, derWithExtra.length);
            // remaining should be the number of bytes left after parsing (2 in this case)
            assert.strictEqual(e.remaining, 2);
        }

        done();
    });
});