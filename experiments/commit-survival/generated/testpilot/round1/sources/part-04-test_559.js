let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it(), -1);

        // Helper to create a BigInteger from a decimal string
        function bi(val) {
            return new node_forge.jsbn.BigInteger(val.toString());
        }

        // Test a few known values
        assert.strictEqual(bi(1).getLowestSetB