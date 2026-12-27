let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.cipher.modes.gcm.prototype.decrypt', function(done) {
    // Grab the decrypt function
    const decrypt = node_forge.cipher.modes.gcm.prototype.decrypt;

    // ---------- Helper constructors ----------
    // Simple byte buffer that mimics forge.util.ByteBuffer for our test
    function TestBuffer(ints) {
      this._ints = ints.slice(); // copy
      this._pos = 0;
    }
    TestBuffer.prototype.length = function() {
      return this._ints.length * 4;
    };
    TestBuffer.prototype.getInt32 = function() {
      if (this._pos >= this._ints.length) throw new Error('read past end');
      return this._ints[this._pos++];
    };
    TestBuffer.prototype.putInt32 = function(v) {
      // store written ints for later verification
      if (!this._written) this._written = [];
      this._written.push(v);
    };
    TestBuffer.prototype.getWritten = function() {
      return this._written || [];
    };

    // ---------- Test 1: early‑return when not enough input ----------
    (function() {
      const ctx = {
        blockSize: 16, // 4 ints * 4 bytes
        // dummy properties (won't be used because we early‑return)
        _inBlock: [],
        _outBlock: [],
        _hashBlock: [],
        _hashSubkey: null,
        _s: null,
        _ints: 4,
        _cipherLength: 0,
        // stub methods (should not be called)
        cipher: { encrypt: function(){ assert.fail('encrypt should not be called'); } },
        inc32: function(){ assert.fail('inc32 should not be called'); },
        ghash: function(){ assert.fail('ghash should not be called'); }
      };
      const input = new TestBuffer([]); // length 0 < blockSize
      const output = new TestBuffer([]);
      const ret = decrypt.call(ctx, input, output, false);
      assert.strictEqual(ret, true, 'decrypt should return true for insufficient input');
      // Ensure no state was changed
      assert.strictEqual(ctx._cipherLength, 0, 'cipherLength should stay 0');
    })();

    // ---------- Test 2: normal decryption path ----------
    (function() {
      // Prepare a context with spies to verify calls
      const ctx = {
        blockSize: 16,
        _ints: 4,
        _inBlock: [0, 0, 0, 0],
        _outBlock: [0, 0, 0, 0],
        _hashBlock: [0, 0, 0, 0],
        _hashSubkey: [0xdeadbeef, 0xdeadbeef, 0xdeadbeef, 0xdeadbeef],
        _s: [0, 0, 0, 0],
        _cipherLength: 0,
        // encrypt will fill _outBlock with known values
        cipher: {
          encrypt: function(inBlock, outBlock) {
            // simple deterministic "encryption": copy inBlock and add 0x11111111 to each word
            for (let i = 0; i < outBlock.length; ++i) {
              outBlock[i] = (inBlock[i] + 0x11111111) >>> 0;
            }
          }
        },
        // inc32 will set a flag we can check
        inc32Called: false,
        inc32: function(block) {
          this.inc32Called = true;
          // simple increment of the last 32‑bit word
          block[block.length - 1] = (block[block.length - 1] + 1) >>> 0;
        },
        // ghash will return a predictable new S value
        ghashCalled: false,
        ghash: function(subkey, s, hashBlock) {
          this.ghashCalled = true;
          // return XOR of s and hashBlock for testability
          const newS = [];
          for (let i = 0; i < s.length; ++i) {
            newS[i] = (s[i] ^ hashBlock[i]) >>> 0;
          }
          return newS;
        }
      };

      // Input buffer: one full block (4 ints)
      const inputInts = [
        0xaaaaaaaa, // int0
        0xbbbbbbbb, // int1
        0xcccccccc, // int2
        0xdddddddd  // int3
      ];
      const input = new TestBuffer(inputInts);
      const output = new TestBuffer([]);

      // Call decrypt (finish = true to allow processing a full block)
      decrypt.call(ctx, input, output, true);

      // Verify encrypt was effectively called (by checking outBlock values)
      const expectedOutBlock = ctx._inBlock.map(v => (v + 0x11111111) >>> 0);
      assert.deepStrictEqual(ctx._outBlock, expectedOutBlock, '_outBlock should be filled by encrypt');

      // Verify inc32 was called
      assert.strictEqual(ctx.inc32Called, true, 'inc32 should have been called');

      // Verify ghash was called and _s updated correctly
      const expectedS = [];
      for (let i = 0; i < ctx._s.length; ++i) {
        expectedS[i] = (0 ^ inputInts[i]) >>> 0; // initial s was all zeros
      }
      assert.deepStrictEqual(ctx._s, expectedS, '_s should be updated by ghash');
      assert.strictEqual(ctx.ghashCalled, true, 'ghash should have been called');

      // Verify output buffer contains XOR of outBlock and hashBlock (hashBlock == inputInts)
      const written = output.getWritten();
      const expectedWritten = [];
      for (let i = 0; i < ctx._ints; ++i) {
        expectedWritten[i] = (ctx._outBlock[i] ^ ctx._hashBlock[i]) >>> 0;
      }
      assert.deepStrictEqual(written, expectedWritten, 'output should contain XOR of outBlock and hashBlock');

      // Verify cipherLength incremented by blockSize (16)
      assert.strictEqual(ctx._cipherLength, ctx.blockSize, 'cipherLength should increase by blockSize');
    })();

    done();
  });
});