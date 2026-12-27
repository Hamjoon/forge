let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.asn1.equals', function (done) {
    // Helper to create a binary string from a byte value
    const byteStr = (b) => String.fromCharCode(b);

    // Create two identical ASN.1 structures
    const obj1 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // INTEGER value must be a binary string (not the characters "0" and "1")
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          byteStr(0x01)               // <-- correct binary representation of 1
        ),
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.UTF8STRING,
          false,
          'hello'
        )
      ]
    );

    const obj2 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          byteStr(0x01)               // <-- same binary representation
        ),
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.UTF8STRING,
          false,
          'hello'
        )
      ]
    );

    // Identical objects should be equal
    assert.strictEqual(node_forge.asn1.equals(obj1, obj2), true);

    // Change a value – objects should no longer be equal
    const obj3 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          byteStr(0x02)               // different integer value
        ),
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.UTF8STRING,
          false,
          'hello'
        )
      ]
    );

    assert.strictEqual(node_forge.asn1.equals(obj1, obj3), false);

    // Verify that different value representations are still considered equal
    const obj4 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.UTF8STRING,
      false,
      Buffer.from('hello')
    );

    const obj5 = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.UTF8STRING,
      false,
      'hello'
    );

    assert.strictEqual(node_forge.asn1.equals(obj4, obj5), true);

    done();
  });
});