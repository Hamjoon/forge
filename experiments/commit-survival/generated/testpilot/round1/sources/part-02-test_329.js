const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[3] add', function () {
    // Grab the fourth entropy pool (index 3)
    const pool = forge.random.pools[3];

    // Helper to obtain the current byte length of the pool
    const getLength = () => {
      if (typeof pool.length === 'function') {
        return pool.length();
      }
      if (typeof pool.getBytes === 'function') {
        return pool.getBytes().length;
      }
      // Fallback: try to access an internal buffer if present
      if (pool.data && typeof pool.data.length === 'number') {
        return pool.data.length;
      }
      return 0;
    };

    const before = getLength();

    // Add known data to the pool (the second argument is an entropy estimate)
    pool.add('hello world', 0);

    const after = getLength();

    // The pool should have grown after the add
    assert(after > before, 'Pool length should increase after add');
  });
});