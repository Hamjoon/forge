let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getInt24', function(done) {
        // Create a ByteBuffer containing three known bytes: 0x01, 0x02, 0x03
        const data = '\x01\x02\x03';
        const buffer = new node_forge.util.ByteBuffer(data);

        // Ensure the read pointer starts at 0
        assert.strictEqual(buffer.read, 0, 'Initial read position should be 0');

        // Call getInt24 and verify the returned value
        const result = buffer.getInt24();
        const expected = (0```javascript
let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    