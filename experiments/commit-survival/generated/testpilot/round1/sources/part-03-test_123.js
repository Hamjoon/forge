let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.BlockCipher.prototype.finish', function(done) {
        const forge = node_forge;

        // ---- Helper: custom PKCS#7‑like pad/unpad function ----
        function customPad(blockSize, buffer, isUnpad) {
            if (isUnpad) {
                // remove PKCS#7 padding
                const lastByte = buffer.at(buffer.length() - 1).charCodeAt(0);
                if (lastByte <= 0 || lastByte > blockSize) {
                    return false;
                }
                buffer.truncate(lastByte);
                return true;
            } else {
                // add PKCS#7 padding
                const overflow = buffer.length() % blockSize;
                let padding = blockSize - overflow;
                if (padding === 0) padding = blockSize;
                for (let i = 0; i < padding; ++i) {
                    buffer.putByte(padding);
                }
                return true;
            }
        }

        // ---- Test 1: encrypt & decrypt with custom pad/unpad ----
        // Forge expects the key as a raw binary string, not a ByteStringBuffer.
        const key = '0123456789abcdef';               // 16‑byte key for AES‑128
        const plaintext = 'HELLO';                     // 5 bytes, not a multiple of 16

        // Encrypt
        const cipher = forge.cipher.createCipher('AES-ECB', key);
        cipher.start(); // ECB has no IV
        cipher.update(forge.util.createBuffer(plaintext));
        const encOk = cipher.finish(customPad);
        assert.ok(encOk, 'Encryption should succeed with custom pad');
        const encryptedBytes = cipher.output.getBytes();

        // Decrypt
        const decipher = forge.cipher.createDecipher('AES-ECB', key);
        decipher.start();
        decipher.update(forge.util.createBuffer(encryptedBytes));
        const decOk = decipher.finish(customPad);
        assert.ok(decOk, 'Decryption should succeed with custom unpad');
        const decrypted = decipher.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Round‑trip with custom pad/unpad must match original');

        // ---- Test 2: afterFinish hook is invoked ----
        let afterFinishCalled = false;
        const cipher2 = forge.cipher.createCipher('AES-ECB', key);
        // inject afterFinish into the mode object
        cipher2.mode.afterFinish = function (output, options) {
            afterFinishCalled = true;
            // simply return true to allow finish to succeed
            return true;
        };
        cipher2.start();
        cipher2.update(forge.util.createBuffer(plaintext));
        const ok2 = cipher2.finish(); // no custom pad, default padding used
        assert.ok(ok2, 'Finish should succeed with afterFinish hook');
        assert.ok(afterFinishCalled, 'afterFinish hook must have been called');

        done();
    });
});