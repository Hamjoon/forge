// test-node_forge-fix.js
let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the proper namespace

describe('test node_forge', function () {
    it('test forge.util.decode64 and forge.util.hexToBytes', function () {
        // ----- Base64 decoding -----
        // "Hello" in Base64
        const base64Input = "SGVsbG8=";
        // forge provides a ready‑made decoder for Base64
        const decodedBase64 = forge.util.decode64(base64Input);
        // decodedBase64 is a binary string; turn it into a Buffer and compare
        assert.strictEqual(Buffer.from(decodedBase64, 'binary').toString('utf8'), "Hello");

        // ----- Hex (Base16) decoding -----
        // "Hello" in hex
        const hexInput = "48656c6c6f";
        // forge provides a ready‑made hex‑to‑bytes converter
        const decodedHex = forge.util.hexToBytes(hexInput);
        // again, turn the binary string into a Buffer for the assertion
        assert.strictEqual(Buffer.from(decodedHex, 'binary').toString('utf8'), "Hello");
    });
});