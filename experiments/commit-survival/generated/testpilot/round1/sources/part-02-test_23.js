let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getInt', function(done) {
        // Buffer with a known sequence of bytes
        const buf = node_forge.util.createBuffer('\x01\x02\x03\x04\x05');

        // 8‑bit read – should return the first byte (0x01)
        const int8 = buf.getInt(8);
        assert.strictEqual(int8, 0x01);

        // 16‑bit read – should read the next two bytes (0x02, 0x03)
        const int16 = buf.getInt(16);
        assert.strictEqual(int16, (0```javascript
let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    