/**
 * Mocha tests for the `form.serialize` API from the `node-forge` package.
 *
 * The tests cover:
 *   • Basic serialization of simple fields.
 *   • Custom separator handling.
 *   • Bracket‑notation parsing for nested objects and arrays.
 *   • Blank‑bracket (append) handling.
 *   • Dictionary name replacement.
 *   • Multiple values for the same field (auto‑array conversion).
 *   • Edge‑case handling such as empty forms and missing values.
 *
 * No external libraries are used – only Node’s built‑in `assert`
 * and the `node-forge` package.
 */

const assert = require('assert');
const node_forge = require('node-forge');
const { form } = node_forge; // form.serialize is the function under test

/**
 * Helper to create a minimal “jQuery‑like” form object.
 * The object only needs a `serializeArray` method that returns an
 * array of `{name, value}` objects – exactly what `form.serialize`
 * expects.
 *
 * @param {Array<{name:string, value:any}>} fields
 * @returns {{ serializeArray: function():Array }}
 */
function mockForm(fields) {
  return {
    serializeArray() {
      // Ensure we always return a shallow copy so the implementation
      // cannot accidentally mutate the original test data.
      return fields.map(f => ({
        name: f.name,
        // The implementation uses `this.value || ''`, therefore
        // `undefined` and `null` become the empty string.
        value: f.value
      }));
    }
  };
}

/**
 * Convenience wrapper around `form.serialize` that allows us to
 * specify a separator and a dictionary in a single call.
 *
 * @param {Array} fields
 * @param {string} [sep='.'
 * @param {Object} [dict]
 * @returns {Object}
 */
function serialize(fields, sep, dict) {
  return form.serialize(mockForm(fields), sep, dict);
}

/* ------------------------------------------------------------------ */
/*                       Test Suite Begins                            */
/* ------------------------------------------------------------------ */
describe('node-forge form.serialize', function () {

  /* -------------------------------------------------------------- */
  it('should serialize a simple flat form', function () {
    const result = serialize([
      { name: 'firstName', value: 'Alice' },
      { name: 'lastName',  value: 'Smith' }
    ]);
    assert.deepStrictEqual(result, {
      firstName: 'Alice',
      lastName:  'Smith'
    });
  });

  /* -------------------------------------------------------------- */
  it('should use a custom separator when splitting names', function () {
    const result = serialize([
      { name: 'user_firstName', value: 'Bob' },
      { name: 'user_lastName',  value: 'Jones' }
    ], '_'); // custom separator
    assert.deepStrictEqual(result, {
      user: {
        firstName: 'Bob',
        lastName:  'Jones'
      }
    });
  });

  /* -------------------------------------------------------------- */
  it('should parse bracket notation into nested objects', function () {
    const result = serialize([
      { name: 'address[street]', value: '123 Main St' },
      { name: 'address[city]',   value: 'Metropolis' },
      { name: 'address[zip]',    value: '12345' }
    ]);
    assert.deepStrictEqual(result, {
      address: {
        street: '123 Main St',
        city:   'Metropolis',
        zip:    '12345'
      }
    });
  });

  /* -------------------------------------------------------------- */
  it('should create arrays when using empty brackets []', function () {
    const result = serialize([
      { name: 'tags[]', value: 'node' },
      { name: 'tags[]', value: 'js' },
      { name: 'tags[]', value: 'testing' }
    ]);
    assert.deepStrictEqual(result, {
      tags: ['node', 'js', 'testing']
    });
  });

  /* -------------------------------------------------------------- */
  it('should correctly handle mixed indexed and append brackets', function () {
    const result = serialize([
      { name: 'items[0][name]', value: 'ItemA' },
      { name: 'items[0][price]', value: '10' },
      { name: 'items[][name]', value: 'ItemB' }, // append a new element
      { name: 'items[][price]', value: '20' }
    ]);
    assert.deepStrictEqual(result, {
      items: [
        { name: 'ItemA', price: '10' },
        { name: 'ItemB', price: '20' }
      ]
    });
  });

  /* -------------------------------------------------------------- */
  it('should replace field names using a dictionary', function () {
    const dict = { usr: 'user', fn: 'firstName', ln: 'lastName' };
    const result = serialize([
      { name: 'usr[fn]', value: 'Charlie' },
      { name: 'usr[ln]', value: 'Brown' }
    ], '.', dict);
    assert.deepStrictEqual(result, {
      user: {
        firstName: 'Charlie',
        lastName:  'Brown'
      }
    });
  });

  /* -------------------------------------------------------------- */
  it('should coerce multiple identical fields into an array', function () {
    const result = serialize([
      { name: 'color', value: 'red' },
      { name: 'color', value: 'green' },
      { name: 'color', value: 'blue' }
    ]);
    assert.deepStrictEqual(result, {
      color: ['red', 'green', 'blue']
    });
  });

  /* -------------------------------------------------------------- */
  it('should treat missing or undefined values as empty strings', function () {
    const result = serialize([
      { name: 'empty1', value: undefined },
      { name: 'empty2', value: null },
      { name: 'empty3' } // value property omitted
    ]);
    assert.deepStrictEqual(result, {
      empty1: '',
      empty2: '',
      empty3: ''
    });
  });

  /* -------------------------------------------------------------- */
  it('should return an empty object for an empty form', function () {
    const result = serialize([]);
    assert.deepStrictEqual(result, {});
  });

  /* -------------------------------------------------------------- */
  it('should throw a TypeError when the input does not implement serializeArray', function () {
    const badInput = {}; // no serializeArray method
    assert.throws(() => {
      form.serialize(badInput);
    }, TypeError);
  });

  /* -------------------------------------------------------------- */
  it('should correctly handle names that contain multiple dot‑separated parts', function () {
    const result = serialize([
      { name: 'order.item[0].name', value: 'Widget' },
      { name: 'order.item[0].qty',  value: '5' },
      { name: 'order.item[1].name', value: 'Gadget' },
      { name: 'order.item[1].qty',  value: '2' },
      { name: 'order.total',        value: '100' }
    ]);
    assert.deepStrictEqual(result, {
      order: {
        item: [
          { name: 'Widget', qty: '5' },
          { name: 'Gadget', qty: '2' }
        ],
        total: '100'
      }
    });
  });

  /* -------------------------------------------------------------- */
  it('should create an array when a numeric name appears without brackets', function () {
    const result = serialize([
      { name: 'list[0]', value: 'zero' },
      { name: 'list[1]', value: 'one' },
      { name: 'list[2]', value: 'two' }
    ]);
    assert.deepStrictEqual(result, {
      list: ['zero', 'one', 'two']
    });
  });

});
