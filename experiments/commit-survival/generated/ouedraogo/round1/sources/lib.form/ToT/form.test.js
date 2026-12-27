/**
 * Mocha tests for the `form` module of `node-forge`.
 *
 * The tests cover the public API `form.serialize` which internally
 * exercises the private helpers `_parseName` and `_addField`.
 *
 * The test suite checks:
 *   • Typical usage with simple and nested field names.
 *   • Array handling via [] and explicit indices.
 *   • Dictionary‑based name replacement.
 *   • Multiple values for the same field (conversion to array).
 *   • Custom property separator.
 *   • Edge cases such as empty values and blank name segments.
 *
 * No external libraries are used – only Node built‑ins and `node-forge`.
 */

const assert = require('assert');
const node_forge = require('node-forge');
const form = node_forge.form;

/**
 * Helper to create a mock jQuery‑like form object.
 * The object must expose a `serializeArray` method returning an
 * array of `{ name: string, value: any }` objects.
 *
 * @param {Array<{name:string,value:any}>} fields
 * @returns {{ serializeArray: Function }}
 */
function mockForm(fields) {
  return {
    serializeArray() {
      // Return a shallow copy to prevent accidental mutation by the code under test.
      return fields.map(f => ({ name: f.name, value: f.value }));
    }
  };
}

describe('node-forge form.serialize', function () {

  it('should serialize simple flat fields', function () {
    const fields = [
      { name: 'first', value: 'John' },
      { name: 'last', value: 'Doe' }
    ];
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {
      first: 'John',
      last: 'Doe'
    });
  });

  it('should handle nested objects using the default dot separator', function () {
    const fields = [
      { name: 'user.name', value: 'Alice' },
      { name: 'user.email', value: 'alice@example.com' }
    ];
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {
      user: {
        name: 'Alice',
        email: 'alice@example.com'
      }
    });
  });

  it('should parse bracket notation into arrays (appending)', function () {
    const fields = [
      { name: 'tags[]', value: 'node' },
      { name: 'tags[]', value: 'js' },
      { name: 'tags[]', value: 'testing' }
    ];
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {
      tags: ['node', 'js', 'testing']
    });
  });

  it('should respect explicit numeric indexes inside brackets', function () {
    const fields = [
      { name: 'items[0]', value: 'zero' },
      { name: 'items[2]', value: 'two' }
    ];
    const result = form.serialize(mockForm(fields));
    // Index 1 is left undefined because it was never set.
    assert.deepStrictEqual(result, {
      items: ['zero', undefined, 'two']
    });
  });

  it('should create deep structures mixing dot and bracket syntax', function () {
    const fields = [
      { name: 'order[customer][name]', value: 'Bob' },
      { name: 'order[customer][address][city]', value: 'Paris' },
      { name: 'order[items][]', value: 'book' },
      { name: 'order[items][]', value: 'pen' }
    ];
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {
      order: {
        customer: {
          name: 'Bob',
          address: { city: 'Paris' }
        },
        items: ['book', 'pen']
      }
    });
  });

  it('should replace field names using a dictionary', function () {
    const dict = { fname: 'firstName', lname: 'lastName' };
    const fields = [
      { name: 'fname', value: 'Charlie' },
      { name: 'lname', value: 'Brown' }
    ];
    const result = form.serialize(mockForm(fields), '.', dict);
    assert.deepStrictEqual(result, {
      firstName: 'Charlie',
      lastName: 'Brown'
    });
  });

  it('should convert repeated scalar fields into an array', function () {
    const fields = [
      { name: 'color', value: 'red' },
      { name: 'color', value: 'green' },
      { name: 'color', value: 'blue' }
    ];
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {
      color: ['red', 'green', 'blue']
    });
  });

  it('should honour a custom separator when splitting field names', function () {
    const fields = [
      { name: 'profile_name', value: 'Dana' },
      { name: 'profile_age', value: '30' }
    ];
    const result = form.serialize(mockForm(fields), '_');
    assert.deepStrictEqual(result, {
      profile: {
        name: 'Dana',
        age: '30'
      }
    });
  });

  it('should treat missing value as empty string', function () {
    const fields = [
      { name: 'emptyField', value: undefined },
      { name: 'another', value: null } // null is falsy, becomes ''
    ];
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {
      emptyField: '',
      another: ''
    });
  });

  it('should handle blank name segments (e.g., "list[]") correctly', function () {
    const fields = [
      { name: 'list[]', value: 'first' },
      { name: 'list[]', value: 'second' }
    ];
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {
      list: ['first', 'second']
    });
  });

  it('should not break when serializeArray returns an empty array', function () {
    const fields = []; // no fields at all
    const result = form.serialize(mockForm(fields));
    assert.deepStrictEqual(result, {}); // expect an empty object
  });

  it('should correctly handle deeply nested empty brackets (edge case)', function () {
    const fields = [
      { name: 'matrix[][]', value: 'a' },
      { name: 'matrix[][]', value: 'b' },
      { name: 'matrix[][]', value: 'c' }
    ];
    const result = form.serialize(mockForm(fields));
    // Expected shape: matrix = [ [ 'a' ], [ 'b' ], [ 'c' ] ]
    // The implementation treats each "[]" as an array push at the current level.
    assert.deepStrictEqual(result, {
      matrix: [['a'], ['b'], ['c']]
    });
  });

});
