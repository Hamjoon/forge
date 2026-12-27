let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.modPowInt', function(done) {
        // Shortcut to the BigInteger class
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // Helper to create a BigInteger from a number
        const bi = (n) => new BigInteger(n.toString());

        // Test cases: each entry is [exponent e, modulus m (as number), expected result (as number)]
        const cases = [
           ```javascript
let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    