/**
 * Mocha tests for the `form` module of `node-forge`.
 *
 * The tests cover:
 *   1. Exported API discovery.
 *   2. Basic functionality of `form.serialize`.
 *   3. Edge‑cases and error handling (array syntax, nested brackets,
 *      custom separators, dictionary replacement, duplicate fields, etc.).
 *
 * Only Node built‑in modules and `node-forge` are used.
 */

const assert = require('assert');

// ---------------------------------------------------------------
// 1️⃣  Minimal jQuery stub ------------------------------------------------
// ---------------------------------------------------------------
// The `node-forge` form implementation expects a global `jQuery`
// object with the methods `each` and `isArray`.  We provide a tiny
// stub that mimics the required behaviour.
global.jQuery = {
  /**
   * Mimic jQuery.each( collection, iterator )
   * iterator receives (index, value) – exactly what the module uses.
   */
  each: function (collection, iterator) {
    if (Array.isArray(collection)) {
      for (let i = 0; i < collection.length; ++i) {
        iterator(i, collection[i]);
      }
    } else {
      // treat plain objects like jQuery.each does
      let i = 0;
      for (const key in collection) {
        if (Object.prototype.hasOwnProperty.call(collection, key)) {
          iterator(key, collection[key]);
          ++i;
        }
      }
    }
  },

  // jQuery.isArray is just a wrapper around Array.isArray
  isArray: Array.isArray
};

// ---------------------------------------------------------------
// 2️⃣  Load the module (after the stub is in place) --------------------
// ---------------------------------------------------------------
const node_forge = require('node-forge');
const form = node_forge.form;   // exported object

// ---------------------------------------------------------------
// 3️⃣  Exported functions list (as requested) -----------------------
// ---------------------------------------------------------------
/**
 * Currently exported:
 *   - form.serialize(input, sep, dict)
 *
 *   input : a jQuery‑like form object exposing `serializeArray()`
 *   sep   : optional separator string (default = '.')
 *   dict  : optional map of original field‑name → replacement name
 *
 * Signature:
 *   function serialize(input: Object, sep?: string, dict?: Object) => Object
 */
describe('Exported API', function () {
  it('should expose a serialize function', function () {
    assert.strictEqual(typeof form.serialize, 'function');
  });
});

// ---------------------------------------------------------------
// 4️⃣  Helper – mock form object ------------------------------------
// ---------------------------------------------------------------
/**
 * Returns a mock “jQuery form” whose `serializeArray()` method yields the
 * supplied array of `{name, value}` objects.
 *
 * @param {Array} fields – array of {name:string, value:string}
 * @returns {{serializeArray:Function}}
 */
function mockForm(fields) {
  return {
    serializeArray: () => fields
  };
}

// ---------------------------------------------------------------
// 5️⃣  Basic functionality tests -----------------------------------
// ---------------------------------------------------------------
describe('form.serialize – basic behaviour', function () {

  it('should serialize simple flat fields', function () {
    const input = mockForm([
      { name: 'firstName', value: 'Alice' },
      { name: 'lastName',  value: 'Smith' }
    ]);

    const result = form.serialize(input);
    assert.deepStrictEqual(result, {
      firstName: 'Alice',
      lastName:  'Smith'
    });
  });

  it('should use a custom separator when splitting names', function () {
    const input = mockForm([
      { name: 'user_name', value: 'bob' },
      { name: 'user_age',  value: '42' }
    ]);

    const result = form.serialize(input, '_');   // separator = '_'
    assert.deepStrictEqual(result, {
      user: { name: 'bob', age: '42' }
    });
  });

  it('should replace field names using a dictionary', function () {
    const input = mockForm([
      { name: 'email', value: 'joe@example.com' },
      { name: 'pwd',   value: 'secret' }
    ]);

    const dict = { email: 'username', pwd: 'password' };
    const result = form.serialize(input, '.', dict);
    assert.deepStrictEqual(result, {
      username: 'joe@example.com',
      password: 'secret'
    });
  });
});

// ---------------------------------------------------------------
// 6️⃣  Array handling & bracket syntax --------------------------------
// ---------------------------------------------------------------
describe('form.serialize – array & bracket handling', function () {

  it('should create an array when the same field name appears multiple times', function () {
    const input = mockForm([
      { name: 'tags', value: 'node' },
      { name: 'tags', value: 'javascript' },
      { name: 'tags', value: 'testing' }
    ]);

    const result = form.serialize(input);
    assert.deepStrictEqual(result, {
      tags: ['node', 'javascript', 'testing']
    });
  });

  it('should treat empty brackets [] as an append‑to‑array operation', function () {
    const input = mockForm([
      { name: 'colors[]', value: 'red' },
      { name: 'colors[]', value: 'green' },
      { name: 'colors[]', value: 'blue' }
    ]);

    const result = form.serialize(input);
    assert.deepStrictEqual(result, {
      colors: ['red', 'green', 'blue']
    });
  });

  it('should build nested objects from bracket notation', function () {
    const input = mockForm([
      { name: 'user[name]',          value: 'Carol' },
      { name: 'user[address][city]', value: 'Paris' },
      { name: 'user[address][zip]',  value: '75001' }
    ]);

    const result = form.serialize(input);
    assert.deepStrictEqual(result, {
      user: {
        name: 'Carol',
        address: {
          city: 'Paris',
          zip:  '75001'
        }
      }
    });
  });

  it('should handle mixed empty brackets and explicit indexes', function () {
    const input = mockForm([
      { name: 'matrix[][0]', value: 'a' },
      { name: 'matrix[][1]', value: 'b' },
      { name: 'matrix[][0]', value: 'c' }   // second row, first column
    ]);

    const result = form.serialize(input);
    assert.deepStrictEqual(result, {
      matrix: [
        ['a', 'b'],
        ['c']
      ]
    });
  });

  it('should interpret numeric keys as array positions', function () {
    const input = mockForm([
      { name: 'list[0]', value: 'first' },
      { name: 'list[2]', value: 'third' },
      { name: 'list[1]', value: 'second' }
    ]);

    const result = form.serialize(input);
    // Sparse arrays are allowed – missing indices stay `undefined`
    assert.deepStrictEqual(result, {
      list: ['first', 'second', 'third']
    });
  });
});

// ---------------------------------------------------------------
// 7️⃣  Edge‑case & error handling tests ----------------------------
// ---------------------------------------------------------------
describe('form.serialize – edge cases & error handling', function () {

  it('should default missing field values to empty string', function () {
    const input = mockForm([
      { name: 'emptyField', value: '' },
      { name: 'noValue' }   // value undefined → treated as ''
    ]);

    const result = form.serialize(input);
    assert.deepStrictEqual(result, {
      emptyField: '',
      noValue:    ''
    });
  });

  it('should correctly handle a field name that resolves to an empty string after split', function () {
    // name "arr[][]" -> after parsing: ["arr", "", ""]
    const input = mockForm([
      { name: 'arr[][]', value: 'x' },
      { name: 'arr[][]', value: 'y' }
    ]);

    const result = form.serialize(input);
    assert.deepStrictEqual(result, {
      arr: [['x', 'y']]
    });
  });

  it('should throw a TypeError when the input does not implement serializeArray', function () {
    const badInput = {};   // no serializeArray method
    assert.throws(() => {
      form.serialize(badInput);
    }, TypeError);
  });

  it('should throw a TypeError when input is null or undefined', function () {
    assert.throws(() => form.serialize(null), TypeError);
    assert.throws(() => form.serialize(undefined), TypeError);
  });

  it('should not mutate the original input array objects', function () {
    const fields = [
      { name: 'a', value: '1' },
      { name: 'b', value: '2' }
    ];
    const input = mockForm(fields);
    const copy = JSON.parse(JSON.stringify(fields));

    const result = form.serialize(input);
    // Ensure the original `fields` array is unchanged
    assert.deepStrictEqual(fields, copy);
    // Result is as expected (sanity)
    assert.deepStrictEqual(result, { a: '1', b: '2' });
  });
});

// ---------------------------------------------------------------
// 8️⃣  Summary ------------------------------------------------------
// ---------------------------------------------------------------
/**
 * All tests are wrapped in Mocha `describe/it` blocks and use Node's
 * built‑in `assert` module.  Running `mocha form.test.js` (or the
 * equivalent npm script) will execute the suite.
 */
