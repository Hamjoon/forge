/* eslint-env mocha */
const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const hmacModule = require('node-forge/lib/hmac'); // the module under test

/**
 * Helper that returns the HMAC produced by Node's built‑in crypto module.
 * The result is a lower‑case hex string (no leading 0x).
 *
 * @param {string} algo   The hash algorithm name accepted by crypto (e.g. 'sha1').
 * @param {string|Buffer|Uint8Array|Array<number>} key   The HMAC key.
 * @param {string} data   The message to authenticate.
 * @returns {string} Hex‑encoded MAC.
 */
function cryptoHmacHex(algo, key, data) {
  const hm = crypto.createHmac(algo, Buffer.from(key));
  hm.update(Buffer.from(data));
  return hm.digest('hex');
}

/**
 * Convert a Forge ByteBuffer (or any object with a .bytes() method) to a hex string.
 *
 * @param {object} buf
 * @returns {string}
 */
function forgeBytesToHex(buf) {
  // ByteBuffer has .bytes() which returns a binary string.
  return forge.util.bytesToHex(buf.bytes());
}

/**
 * Build a key in the three supported shapes:
 *   - string
 *   - array of byte numbers
 *   - forge ByteBuffer
 *
 * @param {string|Array<number>} keySpec
 * @returns {{asString:string, asArray:Array<number>, asBuffer:object}}
 */
function buildKeyVariants(keySpec) {
  const asString = typeof keySpec === 'string' ? keySpec : String.fromCharCode(...keySpec);
  const asArray = typeof keySpec === 'string'
    ? Array.from(Buffer.from(keySpec, 'utf8')).map(b => b & 0xff)
    : keySpec.slice(); // already an array
  const asBuffer = forge.util.createBuffer(asString);
  return { asString, asArray, asBuffer };
}

describe('node-forge/lib/hmac', function () {
  // -------------------------------------------------------------------------
  // 1.  Basic sanity checks – unknown algorithm
  // -------------------------------------------------------------------------
  it('throws when an unknown hash algorithm is supplied', function () {
    const ctx = hmacModule.hmac.create();
    assert.throws(() => ctx.start('unknown-algo', 'key'), /Unknown hash algorithm/);
  });

  // -------------------------------------------------------------------------
  // 2.  HMAC‑MD5 – RFC 2202 test vectors (key as string, array, buffer)
  // -------------------------------------------------------------------------
  const md5Tests = [
    {
      // Test case 1 – key = 0x0b repeated 20, data = "Hi There"
      name: 'RFC2202 MD5 – case 1 (key as string of 0x0b bytes)',
      key: Array(20).fill(0x0b),
      data: 'Hi There',
      expected: '9294727a3638bb1c13f48ef8158bfc9d'
    },
    {
      // Test case 2 – key longer than blocksize (80 bytes of 0xaa)
      name: 'RFC2202 MD5 – case 2 (key longer than blocksize)',
      key: Array(80).fill(0xaa),
      data: 'Test Using Larger Than Block-Size Key - MD5',
      expected: '56be34521d144c88dbb8c733f0e8b3f6'
    }
  ];

  md5Tests.forEach(test => {
    it(`produces correct MD5 HMAC – ${test.name} (key as string)`, function () {
      const { asString } = buildKeyVariants(test.key);
      const ctx = hmacModule.hmac.create();
      ctx.start('md5', asString);
      ctx.update(test.data);
      const macHex = forgeBytesToHex(ctx.getMac());
      assert.strictEqual(macHex, test.expected);
    });

    it(`produces correct MD5 HMAC – ${test.name} (key as array)`, function () {
      const { asArray } = buildKeyVariants(test.key);
      const ctx = hmacModule.hmac.create();
      ctx.start('md5', asArray);
      ctx.update(test.data);
      const macHex = forgeBytesToHex(ctx.getMac());
      assert.strictEqual(macHex, test.expected);
    });

    it(`produces correct MD5 HMAC – ${test.name} (key as forge buffer)`, function () {
      const { asBuffer } = buildKeyVariants(test.key);
      const ctx = hmacModule.hmac.create();
      ctx.start('md5', asBuffer);
      ctx.update(test.data);
      const macHex = forgeBytesToHex(ctx.getMac());
      assert.strictEqual(macHex, test.expected);
    });
  });

  // -------------------------------------------------------------------------
  // 3.  HMAC‑SHA1 – RFC 2202 test vectors (key as string, array, buffer)
  // -------------------------------------------------------------------------
  const sha1Tests = [
    {
      // Test case 1 – key = 0x0b repeated 20, data = "Hi There"
      name: 'RFC2202 SHA1 – case 1 (key as string of 0x0b bytes)',
      key: Array(20).fill(0x0b),
      data: 'Hi There',
      expected: 'b617318655057264e28bc0b6fb378c8ef146be00'
    },
    {
      // Test case 2 – key longer than blocksize (80 bytes of 0xaa)
      name: 'RFC2202 SHA1 – case 2 (key longer than blocksize)',
      key: Array(80).fill(0xaa),
      data: 'Test Using Larger Than Block-Size Key - SHA1',
      expected: '697eaf0aca3a3aea3a75164746ffaa79'
    }
  ];

  sha1Tests.forEach(test => {
    it(`produces correct SHA1 HMAC – ${test.name} (key as string)`, function () {
      const { asString } = buildKeyVariants(test.key);
      const ctx = hmacModule.hmac.create();
      ctx.start('sha1', asString);
      ctx.update(test.data);
      const macHex = forgeBytesToHex(ctx.getMac());
      assert.strictEqual(macHex, test.expected);
    });

    it(`produces correct SHA1 HMAC – ${test.name} (key as array)`, function () {
      const { asArray } = buildKeyVariants(test.key);
      const ctx = hmacModule.hmac.create();
      ctx.start('sha1', asArray);
      ctx.update(test.data);
      const macHex = forgeBytesToHex(ctx.getMac());
      assert.strictEqual(macHex, test.expected);
    });

    it(`produces correct SHA1 HMAC – ${test.name} (key as forge buffer)`, function () {
      const { asBuffer } = buildKeyVariants(test.key);
      const ctx = hmacModule.hmac.create();
      ctx.start('sha1', asBuffer);
      ctx.update(test.data);
      const macHex = forgeBytesToHex(ctx.getMac());
      assert.strictEqual(macHex, test.expected);
    });
  });

  // -------------------------------------------------------------------------
  // 4.  HMAC‑SHA256 – cross‑check with Node's crypto (various key shapes)
  // -------------------------------------------------------------------------
  const sha256Vectors = [
    {
      description: 'simple key string',
      key: 'secret',
      data: 'Message for HMAC‑SHA256'
    },
    {
      description: 'key as Uint8Array (byte values > 127)',
      key: Uint8Array.from([0x00, 0xff, 0x7a, 0x3c, 0x81]),
      data: 'Another message'
    },
    {
      description: 'key as long array (> blocksize)',
      key: Array(100).fill(0x5c),
      data: 'Long key test data'
    }
  ];

  sha256Vectors.forEach(vec => {
    it(`produces correct SHA256 HMAC (${vec.description})`, function () {
      // Compute expected value using Node's crypto (always lower‑case hex)
      const expected = cryptoHmacHex('sha256', vec.key, vec.data);

      // Prepare three representations of the same key for forge
      const keyVariants = buildKeyVariants(
        typeof vec.key === 'string' ? vec.key : Array.from(vec.key)
      );

      // 1️⃣  string representation (if applicable)
      const ctx1 = hmacModule.hmac.create();
      ctx1.start('sha256', keyVariants.asString);
      ctx1.update(vec.data);
      const mac1 = forgeBytesToHex(ctx1.getMac());
      assert.strictEqual(mac1, expected);

      // 2️⃣  array representation
      const ctx2 = hmacModule.hmac.create();
      ctx2.start('sha256', keyVariants.asArray);
      ctx2.update(vec.data);
      const mac2 = forgeBytesToHex(ctx2.getMac());
      assert.strictEqual(mac2, expected);

      // 3️⃣  forge buffer representation
      const ctx3 = hmacModule.hmac.create();
      ctx3.start('sha256', keyVariants.asBuffer);
      ctx3.update(vec.data);
      const mac3 = forgeBytesToHex(ctx3.getMac());
      assert.strictEqual(mac3, expected);
    });
  });

  // -------------------------------------------------------------------------
  // 5.  Re‑using previous key and digest objects (null arguments)
  // -------------------------------------------------------------------------
  it('reuses previous key and digest when start(null, null) is called', function () {
    const key = 'reuse‑key';
    const data1 = 'first payload';
    const data2 = 'second payload';

    // First HMAC
    const ctx = hmacModule.hmac.create();
    ctx.start('sha1', key);
    ctx.update(data1);
    const mac1 = forgeBytesToHex(ctx.getMac());

    // Restart with null arguments – should keep same key and algorithm
    ctx.start(null, null);
    ctx.update(data2);
    const mac2 = forgeBytesToHex(ctx.getMac());

    // Expected values computed with crypto
    const expected1 = cryptoHmacHex('sha1', key, data1);
    const expected2 = cryptoHmacHex('sha1', key, data2);

    assert.strictEqual(mac1, expected1);
    assert.strictEqual(mac2, expected2);
  });

  // -------------------------------------------------------------------------
  // 6.  Using a custom forge MD object instead of a string name
  // -------------------------------------------------------------------------
  it('accepts a pre‑created Forge MD object (sha256) as the first argument', function () {
    const customMd = forge.md.sha256.create(); // custom MD instance
    const key = 'custom‑md';
    const data = 'payload';

    const ctx = hmacModule.hmac.create();
    ctx.start(customMd, key);
    ctx.update(data);
    const mac = forgeBytesToHex(ctx.getMac());

    const expected = cryptoHmacHex('sha256', key, data);
    assert.strictEqual(mac, expected);
  });

  // -------------------------------------------------------------------------
  // 7.  Ensure that calling getMac (or its alias digest) does not mutate state
  // -------------------------------------------------------------------------
  it('digest alias returns the same value as getMac and does not affect subsequent calls', function () {
    const ctx = hmacModule.hmac.create();
    ctx.start('md5', 'alias‑key');
    ctx.update('some data');

    const mac1 = forgeBytesToHex(ctx.getMac());
    const mac2 = forgeBytesToHex(ctx.digest()); // alias

    assert.strictEqual(mac1, mac2);

    // After calling getMac/digest the context should be reusable via start()
    ctx.start('md5', 'alias‑key');
    ctx.update('some data');
    const mac3 = forgeBytesToHex(ctx.getMac());

    assert.strictEqual(mac1, mac3);
  });
});
