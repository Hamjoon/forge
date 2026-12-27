/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

const blockSize = 16; // 128‑bit block

// Helper: XOR two forge buffers
function xorBuffers(buf1, buf2) {
  const result = forge.util.createBuffer();
  const len = Math.min(buf1.length(), buf2.length());
  for (let i = 0; i < len; ++i) {
    result.putByte(buf1.at(i) ^ buf2.at(i));
  }
  return result;
}

// Helper: create a forge buffer from a hex string
function hexBuf(hex) {
  return forge.util.createBuffer(forge.util.hexToBytes(hex));
}

// Identity cipher – returns the block unchanged (as a binary string)
function identityCipher() {
  return {
    encrypt: block => (typeof block === 'string' ? block : block.getBytes()),
    decrypt: block => (typeof block === 'string' ? block : block.getBytes())
  };
}

// “+1” cipher – each byte is incremented (mod 256) on encrypt,
// decremented on decrypt. Accepts either a binary string or a ByteBuffer.
function plusOneCipher() {
  const transform = (block, delta) => {
    const bytes = typeof block === 'string' ? block : block.getBytes();
    let out = '';
    for (let i = 0; i < bytes.length; ++i) {
      out += String.fromCharCode((bytes.charCodeAt(i) + delta) & 0xff);
    }
    return out;
  };
  return {
    encrypt: block => transform(block, 1),   // +1
    decrypt: block => transform(block, -1)   // -1
  };
}

// Fixed IV (16 zero bytes) – factory to get a fresh buffer each time
function zeroIv() {
  const buf = forge.util.createBuffer();
  for (let i = 0; i < blockSize; ++i) {
    buf.putByte(0x00);
  }
  return buf; // fresh ByteBuffer
}

describe('cipher.modes.cbc', function () {
  let plainBuffer;
  let cipherBuffer;
  let outputBuffer;

  before(function () {
    // example plaintext (two blocks = 32 bytes)
    const sample = Buffer.from(
      '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff',
      'hex'
    );
    // Convert Node Buffer to a forge ByteBuffer (binary string)
    plainBuffer = forge.util.createBuffer(sample.toString('binary'), 'binary');
  });

  beforeEach(function () {
    cipherBuffer = forge.util.createBuffer();
    outputBuffer = forge.util.createBuffer();
  });

  it('should encrypt data using CBC mode (identity cipher)', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize: blockSize
    });

    cbc.start({ iv: zeroIv() });

    // Preserve a copy of the plaintext for expectation before it is consumed
    const expected = xorBuffers(forge.util.createBuffer(plainBuffer.bytes()), zeroIv());

    // encrypt whole plaintext in one go
    cbc.encrypt(plainBuffer, cipherBuffer, true);

    assert.strictEqual(
      cipherBuffer.bytes(),
      expected.bytes(),
      'Ciphertext does not match expected CBC output'
    );
  });

  it('should decrypt data using CBC mode (identity cipher)', function () {
    // First encrypt to obtain a ciphertext we can later decrypt
    const encryptor = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize: blockSize
    });
    encryptor.start({ iv: zeroIv() });
    encryptor.encrypt(plainBuffer, cipherBuffer, true); // cipherBuffer now holds ciphertext

    // Now decrypt
    const decryptor = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize: blockSize
    });
    decryptor.start({ iv: zeroIv() });
    decryptor.decrypt(cipherBuffer, outputBuffer, true);

    // Expected plaintext = ciphertext XOR IV (IV is zero → plaintext == ciphertext)
    const expectedPlain = xorBuffers(forge.util.createBuffer(cipherBuffer.bytes()), zeroIv());
    assert.strictEqual(
      outputBuffer.bytes(),
      expectedPlain.bytes(),
      'Decrypted plaintext does not match original plaintext'
    );
  });

  it('should throw when IV is null on first start', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize: blockSize
    });
    assert.throws(() => {
      cbc.start({ iv: null });
    }, /Invalid IV parameter/);
  });

  it('should reuse previous block when IV is null after a successful start', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize: blockSize
    });

    // First start with a real IV
    cbc.start({ iv: zeroIv() });

    // Encrypt one block to set the internal _prev value
    const oneBlock = forge.util.createBuffer();
    oneBlock.putBytes('00112233445566778899aabbccddeeff', 'binary');
    cbc.encrypt(oneBlock, cipherBuffer, true);

    // Capture the previous block (as binary string)
    const prevPrev = cbc._prev.slice(0);

    // Start again with iv: null – it should reuse the previous block
    cbc.start({ iv: null });

    // Encrypt another block; the XOR will be performed with the saved previous block
    const secondBlock = forge.util.createBuffer();
    secondBlock.putBytes('ffeeddccbbaa99887766554433221100', 'binary');
    cipherBuffer.clear();
    cbc.encrypt(secondBlock, cipherBuffer, true);

    // Expected ciphertext = secondBlock XOR prevPrev (identity cipher copies XORed block)
    const expected = xorBuffers(
      secondBlock,
      forge.util.createBuffer(prevPrev)
    );
    assert.strictEqual(
      cipherBuffer.bytes(),
      expected.bytes(),
      'Ciphertext with reused IV does not match expected value'
    );
  });

  it('should initialise with a valid 16‑byte IV supplied as an integer array', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    // integer array → 4 ints = 16 bytes (big‑endian)
    const ivArray = [0, 0, 0, 0];
    // Convert the integer array to a 16‑byte buffer (big‑endian)
    const ivBuf = forge.util.createBuffer();
    ivArray.forEach(v => {
      // write each 32‑bit int as 4 bytes big‑endian
      ivBuf.putByte((v >>> 24) & 0xff);
      ivBuf.putByte((v >>> 16) & 0xff);
      ivBuf.putByte((v >>> 8) & 0xff);
      ivBuf.putByte(v & 0xff);
    });
    assert.doesNotThrow(() => cbc.start({ iv: ivBuf }));
  });

  it('should throw when iv === null and no previous block exists', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    assert.throws(() => cbc.start({ iv: null }), /Invalid IV parameter/);
  });

  it('should reuse previous ciphertext block when iv === null after encrypt', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    cbc.start({ iv: zeroIv() });

    // encrypt one block to set internal _prev
    const oneBlock = hexBuf('00112233445566778899aabbccddeeff');
    const out1 = forge.util.createBuffer();
    cbc.encrypt(oneBlock, out1, true);

    // capture the previous ciphertext block
    const prev = cbc._prev.slice(0);

    // start again with iv: null – should reuse `prev`
    cbc.start({ iv: null });

    const secondPlain = hexBuf('ffeeddccbbaa99887766554433221100');
    const out2 = forge.util.createBuffer();
    cbc.encrypt(secondPlain, out2, true);

    // Expected ciphertext = secondPlain XOR prev (identity cipher copies)
    const expected = xorBuffers(
      secondPlain,
      forge.util.createBuffer(prev)
    );
    assert.strictEqual(
      out2.bytes(),
      expected.bytes(),
      'Ciphertext when re‑using previous block does not match expected'
    );
  });

  it('should throw when the iv property is missing', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    assert.throws(() => cbc.start({}), /Invalid IV parameter/);
  });

  it('should throw when IV length is shorter than blockSize', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    // three ints → 12 bytes (short)
    const shortIv = forge.util.createBuffer();
    [0, 0, 0].forEach(v => {
      shortIv.putByte((v >>> 24) & 0xff);
      shortIv.putByte((v >>> 16) & 0xff);
      shortIv.putByte((v >>> 8) & 0xff);
      shortIv.putByte(v & 0xff);
    });
    assert.throws(() => cbc.start({ iv: shortIv }), /Invalid IV length/);
  });

  it('single‑block encrypt with +1 cipher and zero IV', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: plusOneCipher(),
      blockSize
    });
    cbc.start({ iv: zeroIv() });

    const input = hexBuf('000102030405060708090a0b0c0d0e0f');
    const output = forge.util.createBuffer();
    cbc.encrypt(input, output, true);

    // Expected: each byte +1 (no XOR effect because IV is zero)
    const expected = hexBuf('0102030405060708090a0b0c0d0e0f10');
    assert.strictEqual(
      output.bytes(),
      expected.bytes(),
      'Ciphertext for single block does not match expected'
    );
  });

  it('two‑block encrypt with +1 cipher and zero IV', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: plusOneCipher(),
      blockSize
    });
    cbc.start({ iv: zeroIv() });

    const input = hexBuf(
      '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'
    );
    const output = forge.util.createBuffer();
    cbc.encrypt(input, output, true);

    const expected = hexBuf(
      '0102030405060708090a0b0c0d0e0f1011121415161718191a1b1c1d1e1f20'
    );
    assert.strictEqual(
      output.bytes(),
      expected.bytes(),
      'Ciphertext for two blocks does not match expected'
    );
  });

  it('encrypt with custom non‑zero IV and identity cipher (no change)', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    // IV supplied as a hex string – convert to ByteBuffer
    const ivStr = '00112233445566778899aabbccddeeff';
    const ivBuf = forge.util.createBuffer(forge.util.hexToBytes(ivStr));
    cbc.start({ iv: ivBuf });

    const input = hexBuf('00112233445566778899aabbccddeeff');
    const output = forge.util.createBuffer();
    cbc.encrypt(input, output, true);

    // XOR with identical IV yields the same bytes; identity cipher copies them.
    const expected = hexBuf('00112233445566778899aabbccddeeff');
    assert.strictEqual(
      output.bytes(),
      expected.bytes(),
      'Ciphertext with custom IV should equal plaintext for identity cipher'
    );
  });

  it('single‑block decrypt with +1 cipher (inverse of encrypt test)', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: plusOneCipher(),
      blockSize
    });
    cbc.start({ iv: zeroIv() });

    const ciphertext = hexBuf('0102030405060708090a0b0c0d0e0f10');
    const output = forge.util.createBuffer();
    cbc.decrypt(ciphertext, output, true);

    const expected = hexBuf('000102030405060708090a0b0c0d0e0f');
    assert.strictEqual(
      output.bytes(),
      expected.bytes(),
      'Decrypted plaintext does not match original'
    );
  });

  it('two‑block decrypt with +1 cipher', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: plusOneCipher(),
      blockSize
    });
    cbc.start({ iv: zeroIv() });

    const ciphertext = hexBuf(
      '0102030405060708090a0b0c0d0e0f1011121415161718191a1b1c1d1e1f20'
    );
    const output = forge.util.createBuffer();
    cbc.decrypt(ciphertext, output, true);

    const expected = hexBuf(
      '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'
    );
    assert.strictEqual(
      output.bytes(),
      expected.bytes(),
      'Decrypted two‑block plaintext does not match original'
    );
  });

  it('should throw TypeError when decrypt is called before start', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: plusOneCipher(),
      blockSize
    });
    const ciphertext = hexBuf('0102030405060708090a0b0c0d0e0f10');
    const out = forge.util.createBuffer();
    assert.throws(() => cbc.decrypt(ciphertext, out, true), TypeError);
  });

  it('pads a 10‑byte buffer with 0x06 bytes (PKCS#7)', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    const input = hexBuf('0102030405060708090a'); // 10 bytes
    cbc.pad(input, {}); // options not used
    const expected = hexBuf('0102030405060708090a060606060606');
    assert.strictEqual(
      input.bytes(),
      expected.bytes(),
      'Padding result does not match expected PKCS#7 padding'
    );
  });

  it('adds a full padding block when input length equals blockSize', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    const input = hexBuf('00112233445566778899aabbccddeeff'); // 16 bytes
    cbc.pad(input, {});
    const expected = hexBuf(
      '00112233445566778899aabbccddeeff10101010101010101010101010101010'
    );
    assert.strictEqual(
      input.bytes(),
      expected.bytes(),
      'Full‑block padding does not match expected'
    );
  });

  it('removes valid PKCS#7 padding and returns true', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    // Data ends with 0x07, padding is 0x06 repeated 6 times
    const output = hexBuf('01020304050507060606060606'); // 6 data bytes + 6 padding bytes
    const ret = cbc.unpad(output, { overflow: 0 });
    const expected = hexBuf('01020304050507');
    assert.strictEqual(ret, true, 'unpad should return true for valid padding');
    assert.strictEqual(
      output.bytes(),
      expected.bytes(),
      'Output buffer not correctly truncated after unpad'
    );
  });

  it('returns false when overflow option is > 0', function () {
    const cbc = new forge.cipher.modes.cbc({
      cipher: identityCipher(),
      blockSize
    });
    const output = hexBuf('0102030405060708');
    const ret = cbc.unpad(output, { overflow: 2 });
    assert.strictEqual(ret, false, 'unpad should reject data with overflow');
  });
});
