/**
 * form.test.js
 *
 * Comprehensive tests for the `form` module of `node-forge`.
 *
 * The tests cover:
 *   - Simple flat fields
 *   - Repeated field names (array aggregation)
 *   - Nested objects via dot separator
 *   - Bracket notation (arrays, nested objects, numeric indices)
 *   - Dictionary name replacement
 *   - Custom separator handling
 *
 * The `node-forge` package expects a global jQuery-like object.
 * We provide a minimal stub that implements the required $.each and $.isArray
 * methods.
 */

const assert = require('assert');
const node_forge = require('node-forge');

// ---------------------------------------------------------------------------
// Minimal jQuery stub (only the parts used by forge.form)
// ---------------------------------------------------------------------------
global.jQuery = {
  /**
   * Simple implementation of $.each that works for arrays and plain objects.
   *
   * @param {Array|Object} obj - The collection to iterate.
   * @param {Function} fn - Callback with signature (key, value).
   */
  each(obj, fn) {
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; ++i) {
        fn(i, obj[i]);
      }
    } else {
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          fn(key, obj[key]);
        }
      }
    }
  },

  /**
   * $.isArray wrapper.
   */
  isArray: Array.isArray
};

// Re‑require the forge module now that the jQuery stub is in place.
const forge = require('node-forge');
const form = forge.form;

// ---------------------------------------------------------------------------
// Helper to create a mock form object with a serializeArray method.
// ---------------------------------------------------------------------------
function mockForm(fields) {
  return {
    serializeArray() {
      // Return a shallow copy to avoid accidental mutation by the code under test.
      return fields.map(f => ({ name: f.name, value: f.value }));
    }
  };
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node-forge form.serialize', function () {
  /** 1. Simple flat field */
  it('should serialize a single flat field', function () {
    const f = mockForm([{ name: 'a', value: '1' }]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { a: '1' });
  });

  /** 2. Repeated field names become an array */
  it('should aggregate repeated field names into an array', function () {
    const f = mockForm([
      { name: 'b', value: 'x' },
      { name: 'b', value: 'y' }
    ]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { b: ['x', 'y'] });
  });

  /** 3. Nested object using dot separator */
  it('should create nested objects using the default dot separator', function () {
    const f = mockForm([{ name: 'user.name', value: 'John' }]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { user: { name: 'John' } });
  });

  /** 4. Bracket notation for simple arrays */
  it('should handle bracket notation for arrays (empty brackets)', function () {
    const f = mockForm([
      { name: 'arr[]', value: 'val1' },
      { name: 'arr[]', value: 'val2' }
    ]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { arr: ['val1', 'val2'] });
  });

  /** 5. Mixed bracket + dot notation */
  it('should parse mixed bracket and dot notation correctly', function () {
    const f = mockForm([{ name: 'obj[inner].prop', value: 'v' }]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { obj: { inner: { prop: 'v' } } });
  });

  /** 6. Empty brackets should push onto an array */
  it('should push values onto an array when using empty brackets', function () {
    const f = mockForm([
      { name: 'list[]', value: 'a' },
      { name: 'list[]', value: 'b' }
    ]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { list: ['a', 'b'] });
  });

  /** 7. Dictionary name replacement */
  it('should replace field names according to a provided dictionary', function () {
    const dict = { old: 'new' };
    const f = mockForm([{ name: 'old.field', value: 'v' }]);
    const result = form.serialize(f, '.', dict);
    assert.deepStrictEqual(result, { new: { field: 'v' } });
  });

  /** 8. Custom separator */
  it('should respect a custom separator when splitting field names', function () {
    const f = mockForm([{ name: 'a_b_c', value: 'z' }]);
    const result = form.serialize(f, '_');
    assert.deepStrictEqual(result, { a: { b: { c: 'z' } } });
  });

  /** 9. Numeric indices create arrays */
  it('should create arrays when bracket contains numeric indices', function () {
    const f = mockForm([
      { name: 'num[0]', value: 'zero' },
      { name: 'num[1]', value: 'one' }
    ]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { num: ['zero', 'one'] });
  });

  /** 10. Complex nested arrays with objects */
  it('should build an array of objects using double brackets', function () {
    const f = mockForm([
      { name: 'items[][id]', value: '1' },
      { name: 'items[][name]', value: 'First' },
      { name: 'items[][id]', value: '2' },
      { name: 'items[][name]', value: 'Second' }
    ]);
    const result = form.serialize(f);
    // Expected structure:
    // items: [
    //   { id: '1', name: 'First' },
    //   { id: '2', name: 'Second' }
    // ]
    assert.deepStrictEqual(result, {
      items: [
        { id: '1', name: 'First' },
        { id: '2', name: 'Second' }
      ]
    });
  });

  /** 11. Empty value should default to empty string */
  it('should default missing value to empty string', function () {
    const f = mockForm([{ name: 'empty', value: undefined }]);
    const result = form.serialize(f);
    assert.deepStrictEqual(result, { empty: '' });
  });
});
