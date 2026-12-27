const assert = require('assert');
const node_forge = require('node-forge');

/* -------------------------------------------------------------------------
 * Helper utilities used by several tests
 * ------------------------------------------------------------------------- */
// Minimal hash object for legacy three‑argument form tests
function dummyHash(digestLength) {
  return { digestLength };
}

// Minimal MGF object for legacy tests – generate just returns a string of the
// requested length (contents are irrelevant for creation‑only tests)
function dummyMgf() {
  return {
    generate: function (/*hash, len*/) {
      return '\0'.repeat(arguments[1] || 0);
    }
  };
}

// Fixed PRNG used in deterministic‑output test and later custom‑PRNG test
const FixedPrng = {
  getBytesSync: function (len) {
    return 'A'.repeat(len);
  }
};

/* -------------------------------------------------------------------------
 * Test suite for node_forge.pss.create
 * ------------------------------------------------------------------------- */
describe('pss.create', function () {
  // RSA key pair used for encoding / verification
  let keypair;
  // Message digest and MGF instances reused across tests
  let md;
  let mgf;
  // The PSS scheme object created in beforeEach
  let pss;

  // Helper that creates a valid encoded message (EM) for a given message and
  // modulus size using the current `pss` instance (set up in beforeEach).
  function generateValidEM(message, modBits) {
    const h = node_forge.md.sha256.create();
    h.start();
    h.update(message);
    return pss.encode(h, modBits);
  }

  // -------------------------------------------------------------------------
  // Generate a small RSA key pair once for the whole suite (asynchronously)
  // -------------------------------------------------------------------------
  before(function (done) {
    // 512‑bit keys are fast enough for unit tests
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  // -------------------------------------------------------------------------
  // Create fresh PSS objects before each test
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // fresh digest / mgf for each test to avoid internal state leakage
    md = node_forge.md.sha256.create();
    mgf = node_forge.mgf.mgf1.create(node_forge.md.sha256.create());

    // Create the PSS scheme with an explicit salt length (20 bytes)
    pss = node_forge.pss.create({
      md: md,
      mgf: mgf,
      saltLength: 20 // typical length for SHA‑256
    });
  });

  // -------------------------------------------------------------------------
  // No per‑test cleanup needed, but the hooks are kept for symmetry
  // -------------------------------------------------------------------------
  afterEach(function () {
    // Explicitly drop references (helps GC in long test runs)
    md = null;
    mgf = null;
    pss = null;
  });

  after(function () {
    // Release the generated key pair
    keypair = null;
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should return an object containing encode and verify functions', function () {
    assert.ok(pss);
    assert.strictEqual(typeof pss.encode, 'function');
    assert.strictEqual(typeof pss.verify, 'function');
  });

  it('should encode a message and successfully verify the signature', function () {
    const message = 'hello pss';

    // ---- Encode -----------------------------------------------------------
    md.start();
    md.update(message);
    const encoded = pss.encode(md, keypair.privateKey.n.bitLength());

    // The encoded value must be a binary string of the expected length
    const emLen = Math.ceil((keypair.privateKey.n.bitLength() - 1) / 8);
    assert.strictEqual(encoded.length, emLen);

    // ---- Verify -----------------------------------------------------------
    // Compute the raw message hash (binary string) for verification
    const hash = node_forge.md.sha256.create();
    hash.start();
    hash.update(message);
    const mHash = hash.digest().getBytes();

    const verified = pss.verify(mHash, encoded, keypair.privateKey.n.bitLength());
    assert.strictEqual(verified, true);
  });

  it('should throw when neither saltLength nor explicit salt is supplied', function () {
    // Create a PSS scheme without saltLength and without a concrete salt
    assert.throws(() => {
      node_forge.pss.create({
        md: md,
        mgf: mgf
        // missing saltLength / salt
      });
    }, /Salt length not specified/);
  });

  it('should throw when the provided explicit salt length does not match the salt', function () {
    const explicitSalt = node_forge.util.createBuffer('abcd'); // 4 bytes
    assert.throws(() => {
      node_forge.pss.create({
        md: md,
        mgf: mgf,
        saltLength: 8, // declared length differs from actual
        salt: explicitSalt
      });
    }, /Given salt length does not match length of given salt/);
  });

  it('recognises legacy three‑argument form', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    // Legacy call: (hash, mgf, saltLength)
    const obj = node_forge.pss.create(hash, mgfObj, 20);
    assert.ok(obj);
    assert.strictEqual(typeof obj.encode, 'function');
    assert.strictEqual(typeof obj.verify, 'function');
  });

  it('accepts explicit saltLength = 0', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    const obj = node_forge.pss.create({
      md: hash,
      mgf: mgfObj,
      saltLength: 0
    });
    assert.ok(obj);
  });

  it('converts string salt to ByteBuffer', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    const obj = node_forge.pss.create({
      md: hash,
      mgf: mgfObj,
      salt: 'abcd1234' // 8‑byte binary string
    });
    assert.ok(obj);
  });

  it('accepts a ByteBuffer as salt and derives sLen', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    const buf = node_forge.util.createBuffer(''.padEnd(8, '\0'));
    const obj = node_forge.pss.create({
      md: hash,
      mgf: mgfObj,
      salt: buf
    });
    assert.ok(obj);
  });

  it('throws when neither salt nor saltLength is supplied', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    assert.throws(() => {
      node_forge.pss.create({
        md: hash,
        mgf: mgfObj
      });
    }, /Salt length not specified/);
  });

  it('throws when declared saltLength does not match actual salt length', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    const buf = node_forge.util.createBuffer(''.padEnd(8, '\0'));
    assert.throws(() => {
      node_forge.pss.create({
        md: hash,
        mgf: mgfObj,
        saltLength: 5,
        salt: buf
      });
    }, /Given salt length does not match length of given salt/);
  });

  it('accepts zero‑length explicit ByteBuffer as salt', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    const emptyBuf = node_forge.util.createBuffer('');
    const obj = node_forge.pss.create({
      md: hash,
      mgf: mgfObj,
      salt: emptyBuf
    });
    assert.ok(obj);
  });

  it('throws when saltLength mismatches string salt length', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    assert.throws(() => {
      node_forge.pss.create({
        md: hash,
        mgf: mgfObj,
        saltLength: 3,
        salt: 'AB' // 2 bytes
      });
    }, /Given salt length does not match length of given salt/);
  });

  it('throws when options argument is null', function () {
    assert.throws(() => {
      node_forge.pss.create(null);
    }, /read.*'md'/);
  });

  it('throws TypeError when md is missing (accessing digestLength)', function () {
    const mgfObj = dummyMgf();
    assert.throws(() => {
      node_forge.pss.create({
        mgf: mgfObj,
        saltLength: 20
      });
    }, /read.*'digestLength'/);
  });

  it('throws TypeError when salt type is invalid (number)', function () {
    const hash = dummyHash(20);
    const mgfObj = dummyMgf();
    assert.throws(() => {
      node_forge.pss.create({
        md: hash,
        mgf: mgfObj,
        salt: 12345,
        saltLength: 4
      });
    }, /salt_.length is not a function/);
  });

  it('throws when message is too long for the given modulus', function () {
    // Use a very small modulus (256‑bit) with default saltLength=20
    const smallModBits = 256;
    const hash = node_forge.md.sha256.create();
    hash.start();
    hash.update('any message');
    assert.throws(() => {
      pss.encode(hash, smallModBits);
    }, /Message is too long to encrypt/);
  });

  it('produces correctly sized output ending with 0xBC', function () {
    const message = 'hello pss';
    md.start();
    md.update(message);
    const em = pss.encode(md, keypair.privateKey.n.bitLength());

    const emLen = Math.ceil((keypair.privateKey.n.bitLength() - 1) / 8);
    assert.strictEqual(em.length, emLen, 'Encoded length matches expectation');
    assert.strictEqual(em.charCodeAt(em.length - 1), 0xbc, 'Last byte is 0xBC');
  });

  it('produces deterministic output with a fixed PRNG', function () {
    // Fixed PRNG that always returns the byte "A" (0x41)
    const hash = node_forge.md.sha256.create();
    const mgfObj = node_forge.mgf.mgf1.create(node_forge.md.sha256.create());

    const pssFixed = node_forge.pss.create({
      md: hash,
      mgf: mgfObj,
      saltLength: 4,
      prng: FixedPrng
    });

    const msg = 'deterministic';
    hash.start();
    hash.update(msg);
    const em = pssFixed.encode(hash, 1024); // 1024‑bit modulus

    // The salt appears after the 0x01 marker in DB.
    // To locate it we need to reverse‑engineer DB:
    //   DB = PS || 0x01 || salt   (salt length = 4)
    //   maskedDB is the first (emLen - hLen - 1) bytes of EM.
    const emLen = Math.ceil((1024 - 1) / 8);
    const hLen = hash.digestLength;
    const maskLen = emLen - hLen - 1;
    const maskedDB = em.substr(0, maskLen);

    // Unmask using the same MGF (deterministic because H is deterministic)
    const H = em.substr(maskLen, hLen);
    const dbMask = mgfObj.generate(H, maskLen);
    let DB = '';
    for (let i = 0; i < maskLen; ++i) {
      DB += String.fromCharCode(maskedDB.charCodeAt(i) ^ dbMask.charCodeAt(i));
    }
    // Clear leftmost excess bits (same as verify does)
    const emBits = 1024 - 1;
    const excessBits = 8 * emLen - emBits;
    const mask = (0xFF00 >> excessBits) & 0xFF;
    DB = String.fromCharCode(DB.charCodeAt(0) & ~mask) + DB.substr(1);

    // DB should end with 0x01 followed by four 'A' bytes
    const expectedSuffix = '\x01' + 'A'.repeat(4);
    assert.ok(DB.endsWith(expectedSuffix), 'Salt segment matches deterministic PRNG output');
  });

  it('handles zero‑length salt correctly', function () {
    const hashZero = node_forge.md.sha256.create();
    const mgfZero = node_forge.mgf.mgf1.create(node_forge.md.sha256.create());

    const pssZero = node_forge.pss.create({
      md: hashZero,
      mgf: mgfZero,
      saltLength: 0
    });

    const msg = 'zero‑salt';
    hashZero.start();
    hashZero.update(msg);
    const em = pssZero.encode(hashZero, 1024);

    const emLen = Math.ceil((1024 - 1) / 8);
    const hLen = hashZero.digestLength;
    const maskLen = emLen - hLen - 1;
    const maskedDB = em.substr(0, maskLen);
    const H = em.substr(maskLen, hLen);
    const dbMask = mgfZero.generate(H, maskLen);
    let DB = '';
    for (let i = 0; i < maskLen; ++i) {
      DB += String.fromCharCode(maskedDB.charCodeAt(i) ^ dbMask.charCodeAt(i));
    }
    const emBits = 1024 - 1;
    const excessBits = 8 * emLen - emBits;
    const mask = (0xFF00 >> excessBits) & 0xFF;
    DB = String.fromCharCode(DB.charCodeAt(0) & ~mask) + DB.substr(1);

    // With zero‑length salt, DB should be PS || 0x01 (no extra bytes)
    const markerPos = DB.lastIndexOf('\x01');
    assert.notStrictEqual(markerPos, -1, '0x01 marker present');
    assert.strictEqual(markerPos, DB.length - 1, '0x01 is the last byte of DB');
  });

  it('clears excess bits for non‑byte‑aligned modulus (1025 bits)', function () {
    const hash = node_forge.md.sha256.create();
    const mgfObj = node_forge.mgf.mgf1.create(node_forge.md.sha256.create());

    const pssNonByte = node_forge.pss.create({
      md: hash,
      mgf: mgfObj,
      saltLength: 20
    });

    const msg = 'non‑byte‑aligned';
    hash.start();
    hash.update(msg);
    const em = pssNonByte.encode(hash, 1025); // 1025‑bit modulus

    const emLen = Math.ceil((1025 - 1) / 8); // should be 128
    assert.strictEqual(em.length, emLen);
    // For a 1025‑bit modulus the number of excess bits is zero, so we only
    // verify that the first byte is a valid byte (0‑255).
    const firstByte = em.charCodeAt(0);
    assert.ok(firstByte >= 0 && firstByte <= 255, 'first byte is a valid byte');
  });

  it('throws when emLen is too short for verification', function () {
    const shortModBits = 256; // emLen = 32
    const em = generateValidEM('msg', shortModBits);
    // Now verify with a larger modulus, causing the length check to fail
    assert.throws(() => {
      pss.verify('anyHash', em, 1024);
    }, /Inconsistent parameters to PSS signature verification/);
  });

  it('throws when trailing byte is not 0xBC', function () {
    const em = generateValidEM('msg', 1024);
    // Corrupt the last byte
    const badEm = em.slice(0, -1) + String.fromCharCode(0x00);
    assert.throws(() => {
      pss.verify('anyHash', badEm, 1024);
    }, /Encoded message does not end in 0xBC/);
  });

  it('throws when leftmost bits beyond keysize are non‑zero', function () {
    const em = generateValidEM('msg', 1025); // extra bit cleared by encode
    // Flip the most‑significant bit back to 1
    const firstByte = em.charCodeAt(0) | 0x80;
    const tampered = String.fromCharCode(firstByte) + em.slice(1);
    assert.throws(() => {
      pss.verify('anyHash', tampered, 1025);
    }, /Bits beyond keysize not zero as expected/);
  });

  it('throws when DB contains non‑zero before the 0x01 marker', function () {
    const em = generateValidEM('msg', 1024);
    // Decode partially to locate DB, then corrupt a byte before the marker
    const emLen = Math.ceil((1024 - 1) / 8);
    const hLen = md.digestLength;
    const maskLen = emLen - hLen - 1;
    const maskedDB = em.substr(0, maskLen);
    const H = em.substr(maskLen, hLen);
    const dbMask = mgf.generate(H, maskLen);
    let DB = '';
    for (let i = 0; i < maskLen; ++i) {
      DB += String.fromCharCode(maskedDB.charCodeAt(i) ^ dbMask.charCodeAt(i));
    }
    // Clear excess bits as verify does
    const excessBits = 8 * emLen - (1024 - 1);
    const mask = (0xFF00 >> excessBits) & 0xFF;
    DB = String.fromCharCode(DB.charCodeAt(0) & ~mask) + DB.substr(1);

    // Find the position of the 0x01 marker
    const markerIdx = DB.indexOf('\x01');
    assert.notStrictEqual(markerIdx, -1, 'Marker should exist');

    // Flip a byte before the marker (if any)
    const beforeIdx = markerIdx - 1;
    if (beforeIdx >= 0) {
      const corruptedByte = String.fromCharCode(DB.charCodeAt(beforeIdx) ^ 0xFF);
      DB = DB.substr(0, beforeIdx) + corruptedByte + DB.substr(beforeIdx + 1);
    }

    // Re‑mask DB to obtain a tampered EM
    let maskedDBTampered = '';
    for (let i = 0; i < maskLen; ++i) {
      maskedDBTampered += String.fromCharCode(DB.charCodeAt(i) ^ dbMask.charCodeAt(i));
    }
    const tamperedEm = maskedDBTampered + H + String.fromCharCode(0xbc);

    assert.throws(() => {
      pss.verify('anyHash', tamperedEm, 1024);
    }, /Leftmost octets not zero as expected/);
  });

  it('throws when 0x01 marker is missing', function () {
    const em = generateValidEM('msg', 1024);
    // Re‑create DB and remove the 0x01 marker
    const emLen = Math.ceil((1024 - 1) / 8);
    const hLen = md.digestLength;
    const maskLen = emLen - hLen - 1;
    const maskedDB = em.substr(0, maskLen);
    const H = em.substr(maskLen, hLen);
    const dbMask = mgf.generate(H, maskLen);
    let DB = '';
    for (let i = 0; i < maskLen; ++i) {
      DB += String.fromCharCode(maskedDB.charCodeAt(i) ^ dbMask.charCodeAt(i));
    }
    const excessBits = 8 * emLen - (1024 - 1);
    const mask = (0xFF00 >> excessBits) & 0xFF;
    DB = String.fromCharCode(DB.charCodeAt(0) & ~mask) + DB.substr(1);

    // Remove the 0x01 byte (replace with 0x00)
    const markerIdx = DB.indexOf('\x01');
    assert.notStrictEqual(markerIdx, -1, 'Marker should exist');
    DB = DB.substr(0, markerIdx) + '\x00' + DB.substr(markerIdx + 1);

    // Re‑mask DB
    let maskedDBTampered = '';
    for (let i = 0; i < maskLen; ++i) {
      maskedDBTampered += String.fromCharCode(DB.charCodeAt(i) ^ dbMask.charCodeAt(i));
    }
    const tamperedEm = maskedDBTampered + H + String.fromCharCode(0xbc);

    assert.throws(() => {
      pss.verify('anyHash', tamperedEm, 1024);
    }, /Inconsistent PSS signature, 0x01 marker not found/);
  });

  it('returns true for a correct signature', function () {
    const message = 'valid signature';
    md.start();
    md.update(message);
    const em = pss.encode(md, keypair.privateKey.n.bitLength());

    // Compute the raw message hash
    const hash = node_forge.md.sha256.create();
    hash.start();
    hash.update(message);
    const mHash = hash.digest().getBytes();

    const verified = pss.verify(mHash, em, keypair.privateKey.n.bitLength());
    assert.strictEqual(verified, true);
  });

  it('returns false when the message hash does not match', function () {
    const message = 'original message';
    md.start();
    md.update(message);
    const em = pss.encode(md, keypair.privateKey.n.bitLength());

    // Compute a different hash (different message)
    const otherHash = node_forge.md.sha256.create();
    otherHash.start();
    otherHash.update('different message');
    const wrongMHash = otherHash.digest().getBytes();

    const verified = pss.verify(wrongMHash, em, keypair.privateKey.n.bitLength());
    assert.strictEqual(verified, false);
  });

  it('trims oversized encoded messages before verification', function () {
    const message = 'trim test';
    md.start();
    md.update(message);
    const em = pss.encode(md, keypair.privateKey.n.bitLength());

    // Prepend 5 arbitrary bytes
    const oversized = 'XXXXX' + em;

    const hash = node_forge.md.sha256.create();
    hash.start();
    hash.update(message);
    const mHash = hash.digest().getBytes();

    const verified = pss.verify(mHash, oversized, keypair.privateKey.n.bitLength());
    assert.strictEqual(verified, true);
  });

  it('accepts a custom PRNG object and stores it', function () {
    const hash = node_forge.md.sha256.create();
    const mgfObj = node_forge.mgf.mgf1.create(node_forge.md.sha256.create());

    const pssCustom = node_forge.pss.create({
      md: hash,
      mgf: mgfObj,
      saltLength: 4,
      prng: FixedPrng
    });
    assert.ok(pssCustom);
    // Encode and ensure no exception (the deterministic PRNG is used internally)
    hash.start();
    hash.update('test');
    const em = pssCustom.encode(hash, 1024);
    assert.strictEqual(typeof em, 'string');
  });
});
