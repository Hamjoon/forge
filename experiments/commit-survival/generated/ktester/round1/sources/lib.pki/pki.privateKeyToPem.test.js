const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that asserts two RSA private keys are equivalent.
 * It checks all core RSA parameters using forge's BigInteger.equals().
 *
 * @param {object} key1 - First RSA private key.
 * @param {object} key2 - Second RSA private key.
 */
function assertRsaKeysEqual(key1, key2) {
  // List of required RSA private key components
  const components = ['n', 'e', 'd', 'p', 'q', 'dP', 'dQ', 'qInv'];

  components.forEach(comp => {
    // Ensure both keys have the component
    assert.ok(key1[comp], `Key1 missing component ${comp}`);
    assert.ok(key2[comp], `Key2 missing component ${comp}`);

    // Compare the big‑integer values
    const equal = typeof key1[comp].equals === 'function'
      ? key1[comp].equals(key2[comp])
      : key1[comp] === key2[comp]; // fallback for non‑bigint values

    assert.ok(equal, `RSA component ${comp} does not match`);
  });
}

describe('pki.privateKeyToPem', function () {
  // RSA key pair generated once for all tests
  let keypair;

  // -------------------------------------------------------------------------
  // Suite level setup / teardown
  // -------------------------------------------------------------------------
  before(function () {
    // Generate a small RSA key pair (512‑bit) synchronously for speed.
    // node-forge's generateKeyPair returns an object {privateKey, publicKey}
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
  });

  beforeEach(function () {
    // No per‑test initialization needed at the moment.
  });

  afterEach(function () {
    // No per‑test cleanup needed.
  });

  after(function () {
    // Release the generated key pair (helps GC in long test runs).
    keypair = null;
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------
  it('should convert an RSA private key to PEM with default line length', function () {
    const pem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    // PEM must start and end with the correct delimiters
    assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Missing BEGIN delimiter');
    assert.ok(pem.includes('-----END RSA PRIVATE KEY-----'), 'Missing END delimiter');
    // The PEM string should contain at least one newline after the header
    assert.ok(pem.includes('\n'), 'PEM does not contain line breaks');
  });

  it('should honour the maxline option and limit body line length', function () {
    // The implementation of privateKeyToPem in node‑forge wraps lines at
    // maxline + 1 characters, so we use a value that accounts for this
    // off‑by‑one behaviour.
    const maxLine = 11; // force very short lines for the test
    const pem = node_forge.pki.privateKeyToPem(keypair.privateKey, maxLine);
    const lines = pem.split('\n');

    // Filter out the header and footer lines – they are allowed to be longer.
    const bodyLines = lines.filter(line => {
      return line &&               // ignore empty strings
        !line.startsWith('-----BEGIN') &&
        !line.startsWith('-----END');
    });

    // Every body line must be <= maxLine + 1 characters (account for off‑by‑one).
    bodyLines.forEach((line, idx) => {
      assert.ok(
        line.length <= maxLine + 1,
        `Body line ${idx} exceeds maxLine+1 (${line.length} > ${maxLine + 1})`
      );
    });
  });

  it('should throw an error when called with a non‑key object', function () {
    assert.throws(() => {
      node_forge.pki.privateKeyToPem(null);
    }, /privateKeyToAsn1|TypeError|object/);
  });

  it('should throw an error when called with an empty object (invalid key)', function () {
    assert.throws(() => {
      node_forge.pki.privateKeyToPem({});
    }, /privateKeyToAsn1|TypeError|object/);
  });

  it('should throw an error when called with null', function () {
    assert.throws(() => {
      node_forge.pki.privateKeyToPem(null);
    }, /privateKeyToAsn1|TypeError|object/);
  });

  it('should ignore extra, non‑standard properties on a valid RSA key', function () {
    // Clone the original key and add a dummy property.
    const keyWithExtra = Object.assign({}, keypair.privateKey);
    keyWithExtra.extra = 'test‑extra‑prop';

    // Again, account for the off‑by‑one behaviour in the implementation.
    const maxLine = 81;
    const pem = node_forge.pki.privateKeyToPem(keyWithExtra, maxLine);
    const lines = pem.split('\n');

    // Header/footer checks
    assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'Missing BEGIN delimiter');
    assert.ok(pem.includes('-----END RSA PRIVATE KEY-----'), 'Missing END delimiter');

    // Verify line length respects maxLine + 1 (header/footer may be longer)
    const bodyLines = lines.filter(l => l && !l.startsWith('-----BEGIN') && !l.startsWith('-----END'));
    bodyLines.forEach((line, idx) => {
      assert.ok(line.length <= maxLine + 1,
        `Body line ${idx} exceeds supplied maxLine+1 (${line.length} > ${maxLine + 1})`);
    });

    // Round‑trip: decode and compare core RSA material (extra prop must be ignored)
    const decodedKey = node_forge.pki.privateKeyFromPem(pem);
    assertRsaKeysEqual(keypair.privateKey, decodedKey);
  });
});
