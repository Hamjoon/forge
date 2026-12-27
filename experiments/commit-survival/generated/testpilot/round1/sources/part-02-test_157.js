let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.modes.ofb.prototype.encrypt', function(done) {
    // Fixed key, IV and plaintext (hex strings)
    const keyHex = '2b7e151628aed2a6abf7158809cf4f3c';
    const ivHex  = '000102030405060708090a0b0c0d0e0f';
    const ptHex  = '6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e51'; // 32 bytes (2 blocks)

    const key = node_forge.util.createBuffer(node_forge.util.hexToBytes(keyHex));
    const iv  = node_forge.util.createBuffer(node_forge.util.hexToBytes(ivHex));
    const plaintext = node_forge.util.createBuffer(node_forge.util.hexToBytes(ptHex));

    // ---------- Full‑buffer encryption ----------
    const cipherFull = node_forge.cipher.createCipher('AES-OFB', key);
    cipherFull.start({iv: iv});
    cipherFull.update(plaintext.clone());
    cipherFull.finish();
    const outFull = cipherFull.output.getBytes();

    // ---------- Chunked encryption (testing partial handling) ----------
    const cipherChunk = node_forge.cipher.createCipher('AES-OFB', key);
    cipherChunk.start({iv: iv});

    // first chunk: 5 bytes (partial block)
    const firstChunk = node_forge.util.createBuffer(plaintext.getBytes(5));
    cipherChunk.update(firstChunk);

    // second chunk: remaining bytes
    const secondChunk = node_forge.util.createBuffer(plaintext.getBytes());
    cipherChunk.update(secondChunk);

    cipherChunk.finish();
    const outChunk = cipherChunk.output.getBytes();

    // The two ciphertexts must be identical
    assert.strictEqual(outFull, outChunk, 'Chunked encryption must match full‑buffer encryption');

    // ---------- Direct test of encrypt() with empty input ----------
    // Access the internal OFB mode object
    const mode = cipherFull.mode; // same mode implementation for both ciphers
    const emptyIn = node_forge.util.createBuffer('');
    const emptyOut = node_forge.util.createBuffer('');
    // encrypt should return true and not modify output
    const ret = mode.encrypt(emptyIn, emptyOut, false);
    assert.strictEqual(ret, true, 'encrypt should return true for empty input');
    assert.strictEqual(emptyOut.length(), 0, 'output buffer must stay empty for empty input');

    done();
  });
});