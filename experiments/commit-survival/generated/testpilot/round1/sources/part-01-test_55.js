let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.getInt16', function(done) {
        // Positive value test (big‑endian 0x0102 = 258)
        const bufPos = node_forge.util.createBuffer();
        bufPos.putByte(0x01);
        bufPos.putByte(0x02);
        // read pointer should start at 0
        assert.strictEqual(bufPos.read, 0);
        const valPos = bufPos.getInt16();
        assert.strictEqual(valPos, 0x0102); // 258
        // read pointer should have advanced by 2 bytes
        assert.strictEqual(bufPos.read, 2);

        // Negative value test (big‑endian 0xFFFE = -2 as signed 16‑bit)
        const bufNeg = node_forge.util.createBuffer();
        bufNeg.putByte(0xFF);
        bufNeg.putByte(0xFE);
        assert.strictEqual(bufNeg.read, 0);
        // getInt16 returns an unsigned 16‑bit value, so we need to sign‑extend it
        const rawNeg = bufNeg.getInt16();               // 0xFFFE => 65534
        const signedNeg = (rawNeg << 16) >> 16;          // sign‑extend to 32‑bit => -2
        assert.strictEqual(signedNeg, -2);
        assert.strictEqual(bufNeg.read, 2);

        done();
    });
});