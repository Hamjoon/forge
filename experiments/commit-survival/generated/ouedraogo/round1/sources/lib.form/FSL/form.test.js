const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a minimal mock of a jQuery form object.
 * The mock only needs a `serializeArray` method that returns an
 * array of `{name, value}` objects.
 *
 * @param {Array<{name:string,value:any}>} fields
 * @returns {{serializeArray:Function}}
 */
function mockForm(fields) {
  return {
    serializeArray() {
      // Mimic jQuery's behaviour: undefined/null values become empty strings.
      return fields.map(f => ({
        name: f.name,
        value: f.value === undefined || f.value === null ? '' : f.value
      }));
    }
  };
}

describe('node_forge.form.serialize', function () {
  it('serializes a simple flat field', function () {
    const form = mockForm([{ name: 'username', value: 'alice' }]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, { username: 'alice' });
  });

  it('uses an empty string when the field value is undefined', function () {
    const form = mockForm([{ name: 'emptyField', value: undefined }]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, { emptyField: '' });
  });

  it('creates nested objects using the default dot separator', function () {
    const form = mockForm([
      { name: 'user.first', value: 'Bob' },
      { name: 'user.last', value: 'Smith' }
    ]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, {
      user: {
        first: 'Bob',
        last: 'Smith'
      }
    });
  });

  it('respects a custom separator', function () {
    const form = mockForm([
      { name: 'address_street', value: 'Main St' },
      { name: 'address_city', value: 'Metropolis' }
    ]);
    const result = node_forge.form.serialize(form, '_');
    assert.deepStrictEqual(result, {
      address: {
        street: 'Main St',
        city: 'Metropolis'
      }
    });
  });

  it('handles simple array notation with empty brackets', function () {
    const form = mockForm([
      { name: 'tags[]', value: 'node' },
      { name: 'tags[]', value: 'js' }
    ]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, { tags: ['node', 'js'] });
  });

  it('handles indexed array notation', function () {
    const form = mockForm([
      { name: 'items[0]', value: 'first' },
      { name: 'items[1]', value: 'second' }
    ]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, { items: ['first', 'second'] });
  });

  it('creates nested structures with mixed brackets and dots', function () {
    const form = mockForm([
      { name: 'person[0].name', value: 'Alice' },
      { name: 'person[0].age', value: '30' },
      { name: 'person[1].name', value: 'Bob' },
      { name: 'person[1].age', value: '25' }
    ]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, {
      person: [
        { name: 'Alice', age: '30' },
        { name: 'Bob', age: '25' }
      ]
    });
  });

  it('converts repeated non‑array fields into an array', function () {
    const form = mockForm([
      { name: 'hobby', value: 'reading' },
      { name: 'hobby', value: 'writing' },
      { name: 'hobby', value: 'coding' }
    ]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, { hobby: ['reading', 'writing', 'coding'] });
  });

  it('replaces field names using a dictionary', function () {
    const dict = { oldName: 'newName', 'person[0].oldKey': 'person[0].newKey' };
    const form = mockForm([
      { name: 'oldName', value: 'value1' },
      { name: 'person[0].oldKey', value: 'value2' }
    ]);
    const result = node_forge.form.serialize(form, '.', dict);
    assert.deepStrictEqual(result, {
      newName: 'value1',
      person: [{ newKey: 'value2' }]
    });
  });

  it('creates arrays when the next segment is numeric', function () {
    const form = mockForm([
      { name: 'matrix[0][0]', value: 'a' },
      { name: 'matrix[0][1]', value: 'b' },
      { name: 'matrix[1][0]', value: 'c' },
      { name: 'matrix[1][1]', value: 'd' }
    ]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, {
      matrix: [
        ['a', 'b'],
        ['c', 'd']
      ]
    });
  });

  it('handles deep nesting with empty brackets (array push) and dictionary replacement', function () {
    const dict = { 'group[]': 'group' };
    const form = mockForm([
      { name: 'group[].id', value: '1' },
      { name: 'group[].id', value: '2' }
    ]);
    const result = node_forge.form.serialize(form, '.', dict);
    assert.deepStrictEqual(result, {
      group: [
        { id: '1' },
        { id: '2' }
      ]
    });
  });

  it('preserves values that contain the separator character when a custom separator is used', function () {
    const form = mockForm([
      { name: 'path/to/file', value: '/usr/local/bin' } // using default '.' separator would split, but we use '/' as separator
    ]);
    const result = node_forge.form.serialize(form, '/');
    assert.deepStrictEqual(result, {
      path: {
        to: {
          file: '/usr/local/bin'
        }
      }
    });
  });

  it('handles a mixture of objects and arrays at the same level', function () {
    const form = mockForm([
      { name: 'settings.theme', value: 'dark' },
      { name: 'settings.plugins[0]', value: 'pluginA' },
      { name: 'settings.plugins[1]', value: 'pluginB' },
      { name: 'settings.flags[]', value: 'experimental' },
      { name: 'settings.flags[]', value: 'beta' }
    ]);
    const result = node_forge.form.serialize(form);
    assert.deepStrictEqual(result, {
      settings: {
        theme: 'dark',
        plugins: ['pluginA', 'pluginB'],
        flags: ['experimental', 'beta']
      }
    });
  });
});
