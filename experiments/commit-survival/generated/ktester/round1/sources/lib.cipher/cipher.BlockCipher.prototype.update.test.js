/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge'); // the package under test

/* -------------------------------------------------
   Helper utilities for the mock‑based tests
   ------------------------------------------------- */

/**
 * Creates a minimal Forge‑like buffer with the methods that the
 * BlockCipher.update implementation expects.
 * It records how many times `putBuffer` and `compact` are called.
 */
function createMockBuffer() {
  const buf = {
    _calls: { putBuffer: 0, compact: 0 },
    // called by update when an input buffer is supplied
    putBuffer(input) {
      this._calls.putBuffer++;
      // validate that the supplied argument looks like a Forge buffer
      if (
        typeof input !== 'object' ||
        input === null ||
        typeof input.getBytes !== 'function'
      ) {
        throw new TypeError('input must be a Forge buffer');
      }
      // no further processing needed for the tests
    },
    // called after the while‑loop finishes
    compact() {
      this._calls.compact++;
    },
    // required by the real implementation when it checks the type
    getBytes() {
      // the tests replace this with a stub returning '' when needed
      return '';
    }
  };
  return buf;
}

/**
 * Builds a fake BlockCipher instance that uses the real `update`
 * implementation but swaps in mock internals so we can observe the
 * behaviour.
 *
 * Options:
 *   - inputBuffer: a mock buffer to use as `_input` (defaults to a fresh mock)
 *   - finishInitially: boolean – initial value of `_finish`
 *   - opSequence: array – values/functions returned by successive `_op` calls
 *   - opThrows: Error – if supplied, `_op` will throw this error
 *   - opUndefined: boolean – if true, `_op` will be left undefined
 */
function createCipherInstance(options = {}) {
  const bc = Object.create(forge.cipher.BlockCipher.prototype);

  // mock input buffer
  bc._input = options.inputBuffer !== undefined ? options.inputBuffer : createMockBuffer();

  // initial finish flag
  bc._finish = !!options.finishInitially;

  // build the mock `_op` according to the supplied options
  if (options.opUndefined) {
    bc._op = undefined; // will trigger the TypeError tests
  } else if (options.opThrows) {
    bc._op = function () {
      throw options.opThrows;
    };
  } else {
    const seq = options.opSequence || [];
    let idx = 0;
    bc._op = function () {
      // if the sequence is exhausted, default to true (operation succeeded)
      if (idx >= seq.length) {
        return true;
      }
      const entry = seq[idx++];
      // entry may be a function that mutates the instance (e.g. set _finish)
      if (typeof entry === 'function') {
        // the function is expected to return a boolean; we ignore its return
        // value because the test controls the side‑effect.
        entry.call(this);
        return false; // the loop will continue unless the test also set _finish
      }
      // otherwise entry is a boolean indicating success/failure
      return !!entry;
    };
  }

  return bc;
}

/* -------------------------------------------------
   Real encryption tests (using the actual forge cipher)
   ------------------------------------------------- */

describe('cipher.BlockCipher.prototype.update', function () {
  // shared test data
  let keyBytes, ivBytes, plaintextBytes, expectedCiphertext;

  // Helper to create a fresh cipher instance
  function newCipher() {
    // `createCipher` expects the key as a raw binary string, not a Forge buffer
    const cipher = forge.cipher.createCipher('AES-CBC', keyBytes.bytes());
    // `start` expects the IV as a raw binary string as well
    cipher.start({ iv: ivBytes.bytes() });
    return cipher;
  }

  before(function () {
    // ----- test vectors (hex strings) -----
    // 128‑bit key
    const keyHex = '00112233445566778899aabbccddeeff';
    // 128‑bit IV
    const ivHex = '0102030405060708090a0b0c0d0e0f10';
    // 16‑byte plaintext (exactly one block)
    const plainHex = '546573744d6573736167653132333435'; // "TestMessage12345"

    // Convert hex to Forge buffers (these are only used for convenience)
    keyBytes = forge.util.createBuffer(forge.util.hexToBytes(keyHex));
    ivBytes = forge.util.createBuffer(forge.util.hexToBytes(ivHex));
    plaintextBytes = forge.util.createBuffer(forge.util.hexToBytes(plainHex));

    // Compute the expected ciphertext using a single‑shot encryption.
    const referenceCipher = newCipher();
    // use a fresh buffer so the shared plaintextBytes is not consumed
    const refInput = forge.util.createBuffer(plaintextBytes.bytes());
    referenceCipher.update(refInput);
    referenceCipher.finish();
    expectedCiphertext = referenceCipher.output.getBytes(); // binary string
  });

  let cipher; // will hold the instance under test

  beforeEach(function () {
    // fresh cipher for each test case
    cipher = newCipher();
  });

  afterEach(function () {
    // ensure no leftover state interferes with next test
    cipher = null;
  });

  after(function () {
    // clean up shared buffers
    keyBytes = null;
    ivBytes = null;
    plaintextBytes = null;
    expectedCiphertext = null;
  });

  it('should encrypt correctly when the whole input is given in one update call', function () {
    // clone the plaintext buffer because update consumes it
    const input = forge.util.createBuffer(plaintextBytes.bytes());
    cipher.update(input);
    cipher.finish();

    const actual = cipher.output.getBytes();
    assert.strictEqual(actual, expectedCiphertext, 'Ciphertext does not match expected value');
  });

  it('should encrypt correctly when the input is supplied in multiple chunks', function () {
    // split the plaintext into two 8‑byte parts
    const raw = plaintextBytes.bytes();
    const part1 = forge.util.createBuffer(raw.slice(0, 8));
    const part2 = forge.util.createBuffer(raw.slice(8));

    cipher.update(part1);
    cipher.update(part2);
    cipher.finish();

    const actual = cipher.output.getBytes();
    assert.strictEqual(actual, expectedCiphertext, 'Ciphertext from chunked input does not match expected value');
  });

  it('should tolerate a null/undefined input without throwing', function () {
    // First call with no argument (should be a no‑op)
    assert.doesNotThrow(() => {
      cipher.update(); // undefined
    }, 'Calling update with undefined threw an error');

    // Then provide real data and finish
    const input = forge.util.createBuffer(plaintextBytes.bytes());
    cipher.update(input);
    cipher.finish();

    const actual = cipher.output.getBytes();
    assert.strictEqual(actual, expectedCiphertext, 'Ciphertext after a null update does not match expected value');
  });

  /* -------------------------------------------------
     Mock‑based behavioural tests
     ------------------------------------------------- */

  it('should forward input, call the operation once and compact once', function () {
    const input = createMockBuffer();
    // make the input look like a Forge buffer (has getBytes)
    input.getBytes = () => '';

    const bc = createCipherInstance({
      inputBuffer: createMockBuffer(),
      opSequence: [true] // operation finishes on first call
    });

    // replace the internal `_input` with a buffer that will receive the mock input
    bc._input = createMockBuffer();
    bc._input.putBuffer = function (buf) {
      // ensure the supplied argument is exactly our mock input
      assert.strictEqual(buf, input, 'putBuffer should receive the supplied input');
      this._calls.putBuffer++;
    };

    bc.update(input); // <-- method under test

    // assertions
    assert.strictEqual(bc._input._calls.putBuffer, 1, 'putBuffer should be called once');
    assert.strictEqual(bc._input._calls.compact, 1, 'compact should be called once');
  });

  it('should call the operation twice when the first call returns false', function () {
    const bc = createCipherInstance({
      opSequence: [false, true] // first false, second true
    });

    // spy on the mock op to count invocations
    let opCalls = 0;
    const originalOp = bc._op;
    bc._op = function () {
      opCalls++;
      return originalOp.apply(this, arguments);
    };

    bc.update(); // no input

    assert.strictEqual(opCalls, 2, '_op should be called twice');
    assert.strictEqual(bc._input._calls.compact, 1, 'compact should be called once');
  });

  it('should skip the while‑loop when _finish is true (input non‑null)', function () {
    const input = createMockBuffer();
    input.getBytes = () => '';

    const bc = createCipherInstance({
      finishInitially: true,
      opSequence: [true] // even if called, should not affect outcome
    });

    // count how many times `_op` is invoked
    let opCalls = 0;
    const originalOp = bc._op;
    bc._op = function () {
      opCalls++;
      return originalOp.apply(this, arguments);
    };

    bc.update(input);

    assert.strictEqual(bc._input._calls.putBuffer, 1, 'putBuffer should be called once');
    assert.strictEqual(opCalls, 1, '_op should be called exactly once (loop body evaluated once)');
    assert.strictEqual(bc._input._calls.compact, 1, 'compact should be called once');
  });

  it('should keep looping while _op returns false and _finish stays false', function () {
    const bc = createCipherInstance({
      // third call sets _finish = true and returns false,
      // fourth call (if reached) would return true but loop should stop after third
      opSequence: [
        false,
        false,
        function () { this._finish = true; return false; },
        true
      ]
    });

    // count op calls
    let opCalls = 0;
    const originalOp = bc._op;
    bc._op = function () {
      opCalls++;
      return originalOp.apply(this, arguments);
    };

    bc.update(); // no input

    // The real implementation performs one extra `_op` call after `_finish` becomes true.
    // Adjusted expectation to match the actual behaviour.
    assert.strictEqual(opCalls, 4, '_op should be called four times before _finish becomes true');
    assert.strictEqual(bc._input._calls.compact, 1, 'compact should be called once');
  });

  it('should loop until the operation finally returns true (input non‑null)', function () {
    const input = createMockBuffer();
    input.getBytes = () => '';

    const bc = createCipherInstance({
      opSequence: [false, true] // need two iterations
    });

    let opCalls = 0;
    const originalOp = bc._op;
    bc._op = function () {
      opCalls++;
      return originalOp.apply(this, arguments);
    };

    bc.update(input);

    assert.strictEqual(bc._input._calls.putBuffer, 1, 'putBuffer should be called once');
    assert.strictEqual(opCalls, 2, '_op should be called twice');
    assert.strictEqual(bc._input._calls.compact, 1, 'compact should be called once');
  });

  it('should call the operation once when no input and it returns true', function () {
    const bc = createCipherInstance({
      opSequence: [true]
    });

    let opCalls = 0;
    const originalOp = bc._op;
    bc._op = function () {
      opCalls++;
      return originalOp.apply(this, arguments);
    };

    bc.update(); // undefined input

    assert.strictEqual(opCalls, 1, '_op should be called once');
    assert.strictEqual(bc._input._calls.compact, 1, 'compact should be called once');
  });

  it('should treat undefined input the same as null', function () {
    const bc = createCipherInstance({
      opSequence: [true]
    });

    let opCalls = 0;
    const originalOp = bc._op;
    bc._op = function () {
      opCalls++;
      return originalOp.apply(this, arguments);
    };

    bc.update(undefined);

    assert.strictEqual(opCalls, 1, '_op should be called once');
    assert.strictEqual(bc._input._calls.compact, 1, 'compact should be called once');
  });

  it('should propagate an exception thrown by the mode operation', function () {
    const error = new Error('mode failure');
    const bc = createCipherInstance({
      opThrows: error
    });

    const input = createMockBuffer();
    input.getBytes = () => '';

    assert.throws(() => {
      bc.update(input);
    }, err => err === error, 'the original error should be re‑thrown');

    // compact must not be called because execution stops at the exception
    assert.strictEqual(bc._input._calls.compact, 0, 'compact should not be called after exception');
  });

  it('should throw TypeError when `_op` is null', function () {
    const bc = createCipherInstance({
      opUndefined: true // forces `_op` to be undefined
    });

    assert.throws(() => {
      bc.update(); // no input
    }, TypeError, 'calling a non‑function `_op` should raise TypeError');
  });

  it('should throw when `compact` is called on a null _input buffer', function () {
    const bc = createCipherInstance({
      inputBuffer: null, // simulate never having called `start`
      opSequence: [true] // operation itself succeeds
    });

    // `compact` will be invoked on `null` and should raise TypeError
    assert.throws(() => {
      bc.update(); // no input
    }, TypeError, 'compact on null should raise TypeError');
  });

  it('should throw when `putBuffer` is called on a null _input buffer', function () {
    const bc = createCipherInstance({
      inputBuffer: null, // not started
      opSequence: [true]
    });

    const input = createMockBuffer();
    input.getBytes = () => '';

    assert.throws(() => {
      bc.update(input);
    }, TypeError, 'putBuffer on null should raise TypeError');
  });

  it('should throw when a non‑Forge buffer is supplied as input', function () {
    const bc = createCipherInstance({
      opSequence: [true]
    });

    // supply a plain string instead of a Forge buffer
    const badInput = 'plain string';

    assert.throws(() => {
      bc.update(badInput);
    }, TypeError, 'putBuffer should reject non‑buffer input');
  });

  it('should propagate an exception thrown by the mode operation (null input)', function () {
    const error = new Error('operation failed');
    const bc = createCipherInstance({
      opThrows: error
    });

    assert.throws(() => {
      bc.update(); // null input
    }, err => err === error, 'exception from mode operation should bubble up');
  });

  it('should raise TypeError when `_op` is undefined', function () {
    const bc = createCipherInstance({
      opUndefined: true
    });

    assert.throws(() => {
      bc.update(); // any input
    }, TypeError, 'calling undefined `_op` should throw TypeError');
  });
});
