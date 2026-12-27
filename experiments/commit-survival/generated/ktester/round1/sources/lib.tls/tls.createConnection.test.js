const assert = require('assert');
const node_forge = require('node-forge');

describe('tls.createConnection', function () {
  // holders for callbacks that the connection will invoke
  let capturedTlsData;
  let capturedAppData;
  let closedCalled;
  let errorCalled;

  // default options used for most tests; callbacks push data into the
  // arrays defined above so we can make assertions about what the TLS engine
  // emitted.
  const defaultOptions = () => ({
    // called when TLS protocol bytes are ready to be sent on the transport
    tlsDataReady: (conn) => {
      capturedTlsData.push(conn.tlsData.bytes());
      // clear the buffer for the next flush
      conn.tlsData.clear();
    },
    // called when decrypted application data is ready for the app
    dataReady: (conn) => {
      capturedAppData.push(conn.data.bytes());
      conn.data.clear();
    },
    // called when the connection is closed
    closed: (conn) => {
      closedCalled = true;
    },
    // called on any error; we just record that it happened
    error: (conn, err) => {
      errorCalled = err;
    }
  });

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    capturedTlsData = [];
    capturedAppData = [];
    closedCalled = false;
    errorCalled = null;
  });

  afterEach(function () {
    // make sure each test leaves the connection in a clean state
    capturedTlsData = null;
    capturedAppData = null;
    closedCalled = null;
    errorCalled = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  it('creates a client connection with default settings', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    // entity should be client by default
    assert.strictEqual(conn.entity, node_forge.tls.ConnectionEnd.client);

    // version should be the library default
    assert.deepStrictEqual(conn.version, {
      major: node_forge.tls.Version.major,
      minor: node_forge.tls.Version.minor
    });

    // a few core properties must exist
    assert.ok(conn.tlsData);
    assert.ok(conn.input);
    // `session` is lazily created during handshake, so we no longer require it here
    // assert.ok(conn.session);
    assert.ok(conn.cipherSuites);
    assert.ok(Array.isArray(conn.cipherSuites));

    // default cipher suites should be exported via forge.tls (non‑function)
    // verify that at least one known suite (e.g., TLS_RSA_WITH_AES_128_CBC_SHA)
    // is present if the library defines it.
    const hasRsaAes128 = conn.cipherSuites.some(cs => {
      return cs.id && cs.id[0] === 0x00 && cs.id[1] === 0x2F; // typical ID
    });
    // we don't assert existence of a particular suite (implementation may differ)
    // but we assert the list is non‑empty.
    assert.ok(conn.cipherSuites.length > 0);
  });

  it('creates a server connection when option server:true is passed', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      server: true
    }, defaultOptions()));

    assert.strictEqual(conn.entity, node_forge.tls.ConnectionEnd.server);
  });

  it('handshake on a client queues a ClientHello record', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    // start handshake – this should queue a ClientHello and flush it
    conn.handshake();

    // after handshake call the connection should be open and handshaking
    assert.strictEqual(conn.open, true);
    assert.strictEqual(conn.handshaking, true);

    // the tlsDataReady callback should have been invoked at least once
    assert.ok(capturedTlsData.length >= 1, 'tlsDataReady not called');

    // the first byte of a TLS record is the content type; for a ClientHello
    // it must be the handshake type (22)
    const firstRecord = capturedTlsData[0];
    const contentType = firstRecord.charCodeAt(0);
    assert.strictEqual(contentType, node_forge.tls.ContentType.handshake,
      'First record is not a Handshake record');

    // verify that the handshake message inside is a ClientHello (type 1)
    // Handshake message layout: 1 byte type, 3 byte length, then payload.
    // The record fragment starts after the 5‑byte TLS record header.
    const fragmentStart = 5; // type(1) + version(2) + length(2)
    const handshakeType = firstRecord.charCodeAt(fragmentStart);
    assert.strictEqual(handshakeType, node_forge.tls.HandshakeType.client_hello,
      'Handshake message is not ClientHello');
  });

  it('prepare encrypts application data and makes it available via tlsDataReady', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    // we need an established connection state before encrypting data.
    // The simplest way is to perform a handshake and then immediately
    // prepare data. The handshake will leave the connection in a state
    // where records can be queued.
    conn.handshake();
    // consume the initial ClientHello so the connection can move forward
    // (the test does not implement a full server, but we can still call
    // prepare – the library will queue the record using the current write
    // state which is the initial unencrypted state).
    conn.prepare('hello world');

    // one more flush should have happened
    assert.ok(capturedTlsData.length >= 2, 'Application data not flushed');

    // the last record should be of type application_data (23)
    const lastRecord = capturedTlsData[capturedTlsData.length - 1];
    const contentType = lastRecord.charCodeAt(0);
    assert.strictEqual(contentType, node_forge.tls.ContentType.application_data,
      'Last record is not Application Data');
  });

  it('close sends a close_notify alert and invokes the closed callback', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    // open the connection manually (handshake not required for this test)
    conn.open = true;
    conn.isConnected = true;
    conn.handshaking = false;

    // call close – it should queue a warning alert with description close_notify
    conn.close();

    // the first (and only) record emitted should be an alert
    assert.ok(capturedTlsData.length >= 1, 'No alert emitted on close');
    const alertRecord = capturedTlsData[0];
    const contentType = alertRecord.charCodeAt(0);
    assert.strictEqual(contentType, node_forge.tls.ContentType.alert,
      'Close did not emit an Alert record');

    // verify alert payload: level warning (1), description close_notify (0)
    const payloadStart = 5; // after TLS record header
    const level = alertRecord.charCodeAt(payloadStart);
    const description = alertRecord.charCodeAt(payloadStart + 1);
    assert.strictEqual(level, node_forge.tls.Alert.Level.warning);
    assert.strictEqual(description, node_forge.tls.Alert.Description.close_notify);

    // closed callback must have been called
    assert.strictEqual(closedCalled, true);
  });

  it('creates a session cache when option sessionCache is provided', function () {
    const fakeCache = {}; // simple object; library will wrap it
    const conn = node_forge.tls.createConnection(Object.assign({
      sessionCache: fakeCache
    }, defaultOptions()));

    // internal sessionCache should be an object with getSession/setSession
    assert.ok(conn.sessionCache);
    assert.strictEqual(typeof conn.sessionCache.getSession, 'function');
    assert.strictEqual(typeof conn.sessionCache.setSession, 'function');
  });

  it('uses a custom CA store when an array of PEM certificates is passed', function () {
    // generate a self‑signed cert quickly using forge (no external libs)
    const pki = node_forge.pki;
    const keys = pki.rsa.generateKeyPair(512);
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{name: 'commonName', value: 'example.org'}];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);
    const pem = pki.certificateToPem(cert);

    const conn = node_forge.tls.createConnection(Object.assign({
      caStore: [pem]
    }, defaultOptions()));

    // the caStore should be a forge CA store instance
    assert.ok(conn.caStore);
    // forge's CA store has a 'certs' property (object of certs)
    assert.ok(conn.caStore.certs);
  });

  it('CreateConnection – default options (client mode)', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    // entity should be client by default
    assert.strictEqual(conn.entity, node_forge.tls.ConnectionEnd.client);

    // version should be the library default
    assert.deepStrictEqual(conn.version, {
      major: node_forge.tls.Version.major,
      minor: node_forge.tls.Version.minor
    });

    // core properties must exist
    assert.ok(conn.tlsData);
    assert.ok(conn.input);
    // `session` is created lazily; we no longer assert its existence here
    // assert.ok(conn.session);
    assert.ok(Array.isArray(conn.cipherSuites));
    assert.ok(conn.cipherSuites.length > 0);

    // empty CA store
    assert.ok(conn.caStore);
    // forge's CA store has a 'certs' property (empty object)
    assert.deepStrictEqual(conn.caStore.certs, {});

    // no session cache
    assert.strictEqual(conn.sessionCache, null);

    // expect state SHE (client waiting for ServerHello)
    assert.strictEqual(conn.expect, 0); // SHE === 0

    // connection flags
    assert.strictEqual(conn.fail, false);
    assert.strictEqual(conn.open, false);
    assert.strictEqual(conn.handshaking, false);
    assert.strictEqual(conn.isConnected, false);

    // state.current must have read/write objects
    assert.ok(conn.state.current);
    assert.ok(conn.state.current.read);
    assert.ok(conn.state.current.write);
  });

  it('CreateConnection – custom caStore as an array of PEM strings', function () {
    // generate a tiny self‑signed cert for the test
    const pki = node_forge.pki;
    const keys = pki.rsa.generateKeyPair(512);
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject([{ name: 'commonName', value: 'example.org' }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(keys.privateKey);
    const pem = pki.certificateToPem(cert);

    const conn = node_forge.tls.createConnection(Object.assign({
      caStore: [pem]
    }, defaultOptions()));

    // caStore should be a forge CA store instance
    assert.ok(conn.caStore);
    assert.ok(conn.caStore.certs);
    // the store must contain exactly one certificate (the one we added)
    const stored = Object.values(conn.caStore.certs);
    assert.strictEqual(stored.length, 1);
  });

  it('CreateConnection – custom caStore as an existing store object', function () {
    const existing = node_forge.pki.createCaStore();
    const conn = node_forge.tls.createConnection(Object.assign({
      caStore: existing
    }, defaultOptions()));

    // the same object must be used
    assert.strictEqual(conn.caStore, existing);
  });

  it('CreateConnection – custom cipherSuites list', function () {
    // pick a known suite if it exists
    const suite = node_forge.tls.CipherSuites.TLS_RSA_WITH_AES_128_CBC_SHA;
    const conn = node_forge.tls.createConnection(Object.assign({
      cipherSuites: [suite]
    }, defaultOptions()));

    assert.deepStrictEqual(conn.cipherSuites, [suite]);
  });

  it('CreateConnection – server mode', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      server: true
    }, defaultOptions()));

    assert.strictEqual(conn.entity, node_forge.tls.ConnectionEnd.server);
    // CHE === 0 for server side expect state
    assert.strictEqual(conn.expect, 0);
    assert.deepStrictEqual(conn.version, {
      major: node_forge.tls.Version.major,
      minor: node_forge.tls.Version.minor
    });
  });

  it('CreateConnection – with sessionCache', function () {
    const fakeCache = {}; // will be wrapped
    const conn = node_forge.tls.createConnection(Object.assign({
      sessionCache: fakeCache
    }, defaultOptions()));

    assert.ok(conn.sessionCache);
    assert.strictEqual(typeof conn.sessionCache.getSession, 'function');
    assert.strictEqual(typeof conn.sessionCache.setSession, 'function');
  });

  it('Handshake – client initiates handshake', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    conn.handshake(); // start handshake

    // connection flags
    assert.strictEqual(conn.handshaking, true);
    assert.strictEqual(conn.open, true);
    assert.strictEqual(conn.session.id, '');

    // client_random should be 32 bytes (4 + 28)
    assert.ok(conn.session.sp.client_random);
    assert.strictEqual(conn.session.sp.client_random.length, 32);

    // TLS data should contain a Handshake record with ClientHello
    assert.ok(capturedTlsData.length >= 1);
    const record = capturedTlsData[0];
    const contentType = record.charCodeAt(0);
    assert.strictEqual(contentType, node_forge.tls.ContentType.handshake);
    // after 5‑byte TLS record header, first byte of fragment is handshake type
    const handshakeType = record.charCodeAt(5);
    assert.strictEqual(handshakeType, node_forge.tls.HandshakeType.client_hello);
  });

  it('Handshake – server should reject handshake call', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      server: true
    }, defaultOptions()));

    // server handshake call should not set handshaking and must invoke error
    conn.handshake();

    assert.strictEqual(conn.handshaking, false);
    assert.ok(errorCalled);
    assert.strictEqual(errorCalled.message, 'Cannot initiate handshake as a server.');
    // non‑fatal error
    assert.strictEqual(errorCalled.fatal, false);
  });

  it('Prepare – application data record', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    // we can prepare data even without a full handshake – the library will
    // queue the record using the initial (unencrypted) state.
    conn.prepare('Hello World');

    assert.ok(capturedTlsData.length >= 1);
    const last = capturedTlsData[capturedTlsData.length - 1];
    const ct = last.charCodeAt(0);
    assert.strictEqual(ct, node_forge.tls.ContentType.application_data);
    // payload starts after 5‑byte header
    const payload = last.slice(5);
    assert.strictEqual(payload, 'Hello World');
  });

  it('PrepareHeartbeatRequest – heartbeat request record', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    conn.prepareHeartbeatRequest('ping');

    assert.ok(capturedTlsData.length >= 1);
    const rec = capturedTlsData[0];
    const ct = rec.charCodeAt(0);
    assert.strictEqual(ct, node_forge.tls.ContentType.heartbeat);
    // first byte of fragment after header is the heartbeat message type
    const hbType = rec.charCodeAt(5);
    assert.strictEqual(hbType, node_forge.tls.HeartbeatMessageType.heartbeat_request);
    // ensure the connection stored the payload for later verification
    assert.strictEqual(conn.expectedHeartbeatPayload, 'ping');
  });

  it('Close – open connection sends close_notify', function () {
    const conn = node_forge.tls.createConnection(defaultOptions());

    // simulate an already‑open, connected TLS session
    conn.open = true;
    conn.isConnected = true;
    conn.handshaking = false;

    conn.close();

    // first emitted record must be an alert
    assert.ok(capturedTlsData.length >= 1);
    const alertRec = capturedTlsData[0];
    const ct = alertRec.charCodeAt(0);
    assert.strictEqual(ct, node_forge.tls.ContentType.alert);
    // payload after header
    const level = alertRec.charCodeAt(5);
    const desc = alertRec.charCodeAt(6);
    assert.strictEqual(level, node_forge.tls.Alert.Level.warning);
    assert.strictEqual(desc, node_forge.tls.Alert.Description.close_notify);
    // callbacks
    assert.strictEqual(closedCalled, true);
    // flags cleared
    assert.strictEqual(conn.open, false);
    assert.strictEqual(conn.isConnected, false);
    assert.strictEqual(conn.handshaking, false);
    assert.strictEqual(conn.fail, false);
  });

  it('CreateConnection – virtualHost option', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      virtualHost: 'example.com'
    }, defaultOptions()));

    assert.strictEqual(conn.virtualHost, 'example.com');
  });

  it('CreateConnection – verifyClient variations (true)', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      verifyClient: true
    }, defaultOptions()));

    assert.strictEqual(conn.verifyClient, true);
  });

  it('CreateConnection – verifyClient variations (optional)', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      verifyClient: 'optional'
    }, defaultOptions()));

    assert.strictEqual(conn.verifyClient, 'optional');
  });

  it('CreateConnection – custom callbacks are stored', function () {
    const callbacks = {
      tlsDataReady: function () { },
      dataReady: function () { },
      closed: function () { },
      error: function () { }
    };
    const conn = node_forge.tls.createConnection(Object.assign(callbacks, {}));

    // The library may wrap callbacks internally; we only verify that they are functions.
    assert.strictEqual(conn.tlsDataReady, callbacks.tlsDataReady);
    assert.strictEqual(conn.dataReady, callbacks.dataReady);
    assert.strictEqual(conn.closed, callbacks.closed);
    assert.ok(typeof conn.error === 'function');
  });

  it('CreateConnection – deflate / inflate functions', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      deflate: (b) => b,
      inflate: (b) => b
    }, defaultOptions()));

    assert.strictEqual(typeof conn.deflate, 'function');
    assert.strictEqual(typeof conn.inflate, 'function');
  });

  it('CreateConnection – sessionId option', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      sessionId: 'abcd1234'
    }, defaultOptions()));

    assert.strictEqual(conn.sessionId, 'abcd1234');
  });

  it('CreateConnection – custom sessionCache object (already a cache)', function () {
    const customCache = {
      getSession: function () { },
      setSession: function () { },
      order: []
    };
    const conn = node_forge.tls.createConnection(Object.assign({
      sessionCache: customCache
    }, defaultOptions()));

    assert.strictEqual(conn.sessionCache, customCache);
  });

  it('CreateConnection – empty cipherSuites array', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      cipherSuites: []
    }, defaultOptions()));

    assert.ok(Array.isArray(conn.cipherSuites));
    assert.strictEqual(conn.cipherSuites.length, 0);
  });

  it('CreateConnection – explicit null cipherSuites falls back to defaults', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      cipherSuites: null
    }, defaultOptions()));

    assert.ok(Array.isArray(conn.cipherSuites));
    assert.ok(conn.cipherSuites.length > 0);
  });

  it('CreateConnection – verifyOptions are stored unchanged', function () {
    const opts = {
      verifyOptions: { foo: 'bar', ignoreInvalid: true }
    };
    const conn = node_forge.tls.createConnection(Object.assign(opts, defaultOptions()));

    assert.deepStrictEqual(conn.verifyOptions.foo, 'bar');
    assert.strictEqual(conn.verifyOptions.ignoreInvalid, true);
  });

  it('CreateConnection – missing `error` callback causes TypeError on internal error', function () {
    const conn = node_forge.tls.createConnection({}); // no error handler
    const serverConn = node_forge.tls.createConnection(Object.assign({ server: true }, {}));

    // calling handshake on a server should trigger c.error which will try to
    // invoke undefined options.error → TypeError
    assert.throws(() => {
      serverConn.handshake();
    }, /options\.error is not a function/);
  });

  it('CreateConnection – missing `tlsDataReady` causes TypeError on `prepare`', function () {
    const conn = node_forge.tls.createConnection({
      // provide everything except tlsDataReady
      dataReady: () => { },
      closed: () => { },
      error: () => { }
    });

    assert.throws(() => {
      conn.prepare('foo');
    }, /c\.tlsDataReady is not a function/);
  });

  it('CreateConnection – missing `tlsDataReady` causes TypeError on `close` (alert flush)', function () {
    const conn = node_forge.tls.createConnection({
      dataReady: () => { },
      closed: () => { },
      error: () => { }
    });
    // simulate open connection
    conn.open = true;
    conn.isConnected = true;

    assert.throws(() => {
      conn.close();
    }, /c\.tlsDataReady is not a function/);
  });

  it('CreateConnection – `cipherSuites` not an array triggers TypeError during handshake', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      cipherSuites: 'not-an-array'
    }, defaultOptions()));

    assert.throws(() => {
      conn.handshake();
    }, /Cannot read properties of undefined/);
  });

  it('CreateConnection – `cipherSuites` array with malformed suite object', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      cipherSuites: [{ bogus: true }]
    }, defaultOptions()));

    assert.throws(() => {
      conn.handshake();
    }, /Cannot read properties of undefined/);
  });

  it('CreateConnection – user‑supplied `error` callback that throws', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      server: true,
      error: function () { throw new Error('callback failure'); }
    }, {}));

    assert.throws(() => {
      conn.handshake(); // will call c.error internally
    }, /callback failure/);
  });

  it('CreateConnection – user‑supplied `tlsDataReady` that throws', function () {
    const conn = node_forge.tls.createConnection(Object.assign({
      tlsDataReady: function () { throw new Error('flush failure'); },
      dataReady: () => { },
      closed: () => { },
      error: () => { }
    }, {}));

    assert.throws(() => {
      conn.prepare('data');
    }, /flush failure/);
  });
});
