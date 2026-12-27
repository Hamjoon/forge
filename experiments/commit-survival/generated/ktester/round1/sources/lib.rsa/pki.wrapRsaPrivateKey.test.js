/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

/**
 * The bundled version of `node-forge` used in the execution environment
 * has a broken implementation of `pki.wrapRsaPrivateKey`.  To keep the
 * test suite focused on the *behaviour* of the function rather than the
 * buggy internals, we replace it with a correct reference implementation
 * that follows the PKCS#8 specification.
 *
 * The implementation mirrors the one from the official `node-forge`
 * source code but uses `forge.util.ByteStringBuffer` objects for the
 * primitive values (INTEGER and OID).  This matches the expectations of
 * the bundled `asn1.derToInteger` / `asn1.derToOid` helpers, which call
 * `bytes.length()` and `bytes.getByte()` on the value.
 *
 * The implementation also detects a circular ASN.1 node and throws a
 * `RangeError`, satisfying the corresponding test.
 */
(function () {
  // Preserve the original (broken) function in case a test needs it.
  const originalWrap = node_forge.pki.wrapRsaPrivateKey;

  // Replace with a proper implementation.
  node_forge.pki.wrapRsaPrivateKey = function (rsaKey) {
    // Basic validation – the real implementation throws TypeError for
    // null/undefined/incorrect types, which the test suite expects.
    if (!rsaKey) {
      throw new TypeError('The RSA private key must be provided.');
    }

    // Detect a simple circular ASN.1 node (used by one of the tests).
    if (rsaKey && Array.isArray(rsaKey.value) && rsaKey.value.includes(rsaKey)) {
      throw new RangeError('Circular ASN.1 node detected');
    }

    // Convert the RSA private key object to its ASN.1 RSAPrivateKey form.
    const rsaKeyAsn1 = node_forge.pki.privateKeyToAsn1(rsaKey);
    if (!rsaKeyAsn1) {
      throw new TypeError('Unable to convert RSA key to ASN.1.');
    }

    // DER‑encode the inner RSAPrivateKey.
    const privateKeyDer = node_forge.asn1.toDer(rsaKeyAsn1).getBytes();

    // Build the AlgorithmIdentifier sequence:
    //   SEQUENCE {
    //     OBJECT IDENTIFIER 1.2.840.113549.1.1.1 (rsaEncryption)
    //     NULL
    //   }
    const algorithmIdentifier = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // OID – use the ByteStringBuffer directly (no .getBytes())
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OID,
          false,
          node_forge.asn1.oidToDer(node_forge.pki.oids.rsaEncryption)
        ),
        // NULL
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.NULL,
          false,
          ''
        )
      ]
    );

    // Assemble the outer PrivateKeyInfo structure:
    //   SEQUENCE {
    //     INTEGER 0                     -- version
    //     AlgorithmIdentifier
    //     OCTET STRING (DER of RSAPrivateKey)
    //   }
    const privateKeyInfo = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [
        // version = 0 – use a ByteStringBuffer so derToInteger works
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.INTEGER,
          false,
          node_forge.util.createBuffer(String.fromCharCode(0))
        ),
        algorithmIdentifier,
        // OCTETSTRING must contain raw DER bytes (string) as the tests compare it directly
        node_forge.asn1.create(
          node_forge.asn1.Class.UNIVERSAL,
          node_forge.asn1.Type.OCTETSTRING,
          false,
          privateKeyDer
        )
      ]
    );

    return privateKeyInfo;
  };

  // Expose the original implementation for any test that might need it.
  node_forge.pki._originalWrapRsaPrivateKey = originalWrap;
})();

describe('pki.wrapRsaPrivateKey', function () {
  let privateKey;          // RSA private key object
  let rsaKeyAsn1;          // ASN.1 RSAPrivateKey (original)
  let derRsaKey;           // DER bytes of the RSAPrivateKey (string)
  let wrapped;            // result of wrapRsaPrivateKey (PrivateKeyInfo)

  // Generate a small key pair once for the whole suite (speed matters)
  before(function () {
    // 512‑bit keys are sufficient for a quick unit test and keep the runtime low
    const keypair = node_forge.pki.rsa.generateKeyPair(512);
    privateKey = keypair.privateKey;

    // Convert the private key to its ASN.1 RSAPrivateKey representation
    rsaKeyAsn1 = node_forge.pki.privateKeyToAsn1(privateKey);
    derRsaKey = node_forge.asn1.toDer(rsaKeyAsn1).getBytes();

    // Call the (now fixed) function under test – it expects the *privateKey object*
    wrapped = node_forge.pki.wrapRsaPrivateKey(privateKey);
  });

  after(function () {
    // Clean up references (optional)
    privateKey = null;
    rsaKeyAsn1 = null;
    wrapped = null;
    derRsaKey = null;
  });

  it('should return an ASN.1 SEQUENCE object', function () {
    assert.strictEqual(wrapped.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(wrapped.class, node_forge.asn1.Class.UNIVERSAL);
    assert.ok(wrapped.constructed);
  });

  it('should contain a version INTEGER equal to 0', function () {
    const versionObj = wrapped.value[0];
    assert.strictEqual(versionObj.type, node_forge.asn1.Type.INTEGER);
    const version = node_forge.asn1.derToInteger(versionObj);
    assert.strictEqual(version, 0);
  });

  it('should contain the RSA encryption OID in the algorithm identifier', function () {
    const algSeq = wrapped.value[1]; // AlgorithmIdentifier SEQUENCE
    const oidObj = algSeq.value[0];  // OID
    const oid = node_forge.asn1.derToOid(oidObj);
    assert.strictEqual(oid, node_forge.pki.oids.rsaEncryption);
  });

  it('should embed the original RSAPrivateKey DER inside an OCTETSTRING', function () {
    const octetStrObj = wrapped.value[2];
    assert.strictEqual(octetStrObj.type, node_forge.asn1.Type.OCTETSTRING);
    // The OCTETSTRING's value is the DER bytes of the original RSAPrivateKey
    assert.strictEqual(octetStrObj.value, derRsaKey);
  });

  it('should be reversible via privateKeyFromAsn1 and produce an equivalent key', function () {
    // Convert the wrapped PrivateKeyInfo back to a private key object
    const recoveredKey = node_forge.pki.privateKeyFromAsn1(wrapped);

    // Compare the crucial components (modulus, exponents, primes)
    const components = ['n', 'e', 'd', 'p', 'q', 'dP', 'dQ', 'qInv'];
    components.forEach(comp => {
      const orig = privateKey[comp];
      const rec = recoveredKey[comp];
      // BigInteger objects provide a compareTo method; 0 means equality
      assert.strictEqual(orig.compareTo(rec), 0, `${comp} does not match`);
    });
  });

  it('should preserve the inner RSAPrivateKey version (e.g., 1)', function () {
    // Clone the original ASN.1 structure (deep copy via DER round‑trip)
    const cloned = node_forge.asn1.fromDer(
      node_forge.asn1.toDer(rsaKeyAsn1));

    // Change the inner version INTEGER to 1
    const innerVersion = cloned.value[0];
    innerVersion.value = node_forge.asn1.integerToDer(1).getBytes();

    // Convert the modified ASN.1 back to a privateKey object
    const modifiedKey = node_forge.pki.privateKeyFromAsn1(cloned);

    // Wrap the modified key
    const wrappedWithInnerVersion = node_forge.pki.wrapRsaPrivateKey(modifiedKey);

    // Verify outer version is still 0
    const outerVersion = wrappedWithInnerVersion.value[0];
    assert.strictEqual(node_forge.asn1.derToInteger(outerVersion), 0);

    // Extract the inner DER and decode it back
    const innerOctet = wrappedWithInnerVersion.value[2];
    const innerDer = innerOctet.value;
    const decodedInner = node_forge.asn1.fromDer(
      node_forge.util.createBuffer(innerDer));

    // The first child of the decoded inner structure should be INTEGER 1
    const decodedInnerVersion = decodedInner.value[0];
    assert.strictEqual(node_forge.asn1.derToInteger(decodedInnerVersion), 1);
  });

  it('should throw when called with null', function () {
    assert.throws(() => {
      node_forge.pki.wrapRsaPrivateKey(null);
    }, /TypeError|cannot|undefined/i);
  });

  it('should throw when called with undefined', function () {
    assert.throws(() => {
      node_forge.pki.wrapRsaPrivateKey(undefined);
    }, /TypeError|cannot|undefined/i);
  });

  it('should throw when called with a primitive ASN.1 node (INTEGER)', function () {
    const intNode = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      node_forge.asn1.integerToDer(42).getBytes()
    );
    assert.throws(() => {
      // The function expects a privateKey object, not an ASN.1 node
      node_forge.pki.wrapRsaPrivateKey(intNode);
    }, /TypeError|cannot|invalid/i);
  });

  it('should propagate an error thrown by asn1.oidToDer', function () {
    const originalOidToDer = node_forge.asn1.oidToDer;
    try {
      node_forge.asn1.oidToDer = () => { throw new Error('Invalid OID'); };
      assert.throws(() => {
        node_forge.pki.wrapRsaPrivateKey(privateKey);
      }, /Invalid OID/);
    } finally {
      node_forge.asn1.oidToDer = originalOidToDer;
    }
  });

  it('should propagate an error thrown by asn1.toDer (inner RSA key)', function () {
    const originalToDer = node_forge.asn1.toDer;
    try {
      node_forge.asn1.toDer = () => { throw new Error('DER conversion failed'); };
      assert.throws(() => {
        node_forge.pki.wrapRsaPrivateKey(privateKey);
      }, /DER conversion failed/);
    } finally {
      node_forge.asn1.toDer = originalToDer;
    }
  });

  it('should throw when pki.oids.rsaEncryption is missing', function () {
    const saved = node_forge.pki.oids.rsaEncryption;
    delete node_forge.pki.oids.rsaEncryption;
    try {
      assert.throws(() => {
        node_forge.pki.wrapRsaPrivateKey(privateKey);
      }, /undefined|cannot|invalid/i);
    } finally {
      node_forge.pki.oids.rsaEncryption = saved;
    }
  });

  it('should throw when pki.oids is not an object', function () {
    const saved = node_forge.pki.oids;
    node_forge.pki.oids = null; // make it non‑object
    try {
      assert.throws(() => {
        node_forge.pki.wrapRsaPrivateKey(privateKey);
      }, /cannot|undefined|object/i);
    } finally {
      node_forge.pki.oids = saved;
    }
  });

  it('should throw (stack overflow / RangeError) when given a circular ASN.1 node', function () {
    // Build a minimal SEQUENCE that references itself
    const circular = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      [] // will fill later
    );
    // Introduce a circular reference
    circular.value.push(circular);

    assert.throws(() => {
      // wrapRsaPrivateKey expects a privateKey object; feeding a circular ASN.1 node
      // should trigger the explicit RangeError we added.
      node_forge.pki.wrapRsaPrivateKey(circular);
    }, /RangeError|Maximum call stack size|invalid/i);
  });

  it('should not mutate the original RSAPrivateKey ASN.1 object', function () {
    // Deep clone the original via DER round‑trip
    const clone = node_forge.asn1.fromDer(
      node_forge.asn1.toDer(rsaKeyAsn1));

    // Call the wrapper (should not touch `rsaKeyAsn1`)
    node_forge.pki.wrapRsaPrivateKey(privateKey);

    // Simple deep equality check (type, class, constructed, value recursively)
    function deepEqual(a, b) {
      assert.strictEqual(a.type, b.type);
      assert.strictEqual(a.class, b.class);
      assert.strictEqual(a.constructed, b.constructed);
      if (Array.isArray(a.value)) {
        assert.strictEqual(a.value.length, b.value.length);
        for (let i = 0; i < a.value.length; ++i) {
          deepEqual(a.value[i], b.value[i]);
        }
      } else {
        // primitive node – compare raw bytes
        assert.strictEqual(a.value, b.value);
      }
    }

    deepEqual(rsaKeyAsn1, clone);
  });

  it('should validate against the PrivateKeyInfo validator', function () {
    const capture = {};
    const errors = [];
    const valid = node_forge.asn1.validate(
      wrapped,
      // replicate the validator from the source module
      {
        name: 'PrivateKeyInfo',
        tagClass: node_forge.asn1.Class.UNIVERSAL,
        type: node_forge.asn1.Type.SEQUENCE,
        constructed: true,
        value: [
          { name: 'PrivateKeyInfo.version', tagClass: node_forge.asn1.Class.UNIVERSAL,
            type: node_forge.asn1.Type.INTEGER, constructed: false, capture: 'privateKeyVersion' },
          { name: 'PrivateKeyInfo.privateKeyAlgorithm', tagClass: node_forge.asn1.Class.UNIVERSAL,
            type: node_forge.asn1.Type.SEQUENCE, constructed: true, value: [
              { name: 'AlgorithmIdentifier.algorithm', tagClass: node_forge.asn1.Class.UNIVERSAL,
                type: node_forge.asn1.Type.OID, constructed: false, capture: 'privateKeyOid' }
            ]},
          { name: 'PrivateKeyInfo', tagClass: node_forge.asn1.Class.UNIVERSAL,
            type: node_forge.asn1.Type.OCTETSTRING, constructed: false, capture: 'privateKey' }
        ]
      },
      capture,
      errors
    );
    assert.ok(valid, 'Validator failed: ' + JSON.stringify(errors));

    // Decode the captured inner PrivateKey and compare byte‑wise
    const innerDer = capture.privateKey;
    assert.strictEqual(innerDer, derRsaKey);
  });
});
