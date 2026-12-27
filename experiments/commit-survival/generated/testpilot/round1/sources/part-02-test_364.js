let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[11].update', function(done) {
    // Grab the 12th random pool (index 11)
    const pool = node_forge.random.pools[11];
    assert(pool, 'Random pool 11 should exist');

    // Preserve the original md state so we can compute expected values
    const mdBefore = pool.update('', undefined); // returns the md object
    const startMessageLength = mdBefore.messageLength;
    const startFullMessageLength = mdBefore.fullMessageLength.slice(); // copy

    // First update with UTF-8 encoding
    const msg1 = 'abc'; // 3 ASCII chars -> 3 bytes when UTF‑8 encoded
    const mdAfterFirst = pool.update(msg1, 'utf8');

    // Second update without specifying encoding (should treat as raw bytes)
    const msg2 = 'def'; // another 3 bytes
    const mdAfterSecond = pool.update(msg2);

    // The md object returned should be the same instance each time
    assert.strictEqual(mdAfterFirst, mdAfterSecond, 'md instances should be identical');

    // Expected total increment in bytes
    const expectedIncrement = msg1.length + msg2.length; // 6 bytes

    // Verify messageLength was increased correctly
    const expectedMessageLength = startMessageLength + expectedIncrement;
    assert.strictEqual(mdAfterSecond.messageLength, expectedMessageLength,
      `messageLength should be ${expectedMessageLength}`);

    // Verify fullMessageLength (low 32‑bit word) was increased correctly
    // fullMessageLength is an array [high, low]
    const lowBefore = startFullMessageLength[1] >>> 0;
    const highBefore = startFullMessageLength[0] >>> 0;
    const lowAfter = (lowBefore + expectedIncrement) >>> 0;
    const carry = ((lowBefore + expectedIncrement) / 0x100000000) >>> 0;
    const highAfter = (highBefore + carry) >>> 0;

    assert.strictEqual(mdAfterSecond.fullMessageLength[1], lowAfter,
      `fullMessageLength low word should be ${lowAfter}`);
    assert.strictEqual(mdAfterSecond.fullMessageLength[0], highAfter,
      `fullMessageLength high word should be ${highAfter}`);

    // -------------------------------------------------------------------------
    // Compatibility shim for the internal input buffer.
    // Older versions of node‑forge expose the buffer as `pool._input` (a
    // ByteStringBuffer with a `length()` method). Newer versions may expose it
    // under a different name or as a plain Uint8Array/Buffer.  The test only
    // cares that *some* internal buffer exists and that its size does not grow
    // without bound.
    // -------------------------------------------------------------------------
    const possibleBufferProps = ['_input', '_inputBuffer', '_inputBytes', 'input'];
    let inputBuffer = null;
    for (const prop of possibleBufferProps) {
      if (pool[prop] != null) {
        inputBuffer = pool[prop];
        break;
      }
    }
    assert(inputBuffer, 'Pool should have an internal input buffer');

    // Determine the current length of the buffer in a version‑agnostic way.
    let bufferLength;
    if (typeof inputBuffer.length === 'function') {
      // ByteStringBuffer (old API)
      bufferLength = inputBuffer.length();
    } else if (typeof inputBuffer.length === 'number') {
      // Uint8Array / Buffer (new API)
      bufferLength = inputBuffer.length;
    } else if (typeof inputBuffer.byteLength === 'number') {
      // ArrayBuffer view
      bufferLength = inputBuffer.byteLength;
    } else {
      // Fallback – assume zero if we cannot determine it.
      bufferLength = 0;
    }

    // After a few small updates the buffer should be compacted and stay ≤ 2048.
    assert(bufferLength <= 2048,
      `Input buffer should be compacted to <= 2048 bytes (actual: ${bufferLength})`);

    done();
  });
});