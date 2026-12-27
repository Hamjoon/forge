# Table 1. Survival by event

Cells show methods passing at the index. Rows are t, the last index and every index where a count changed.

| Index | Date | Subject | Dev | Ouédraogo | KTester | TestPilot |
|---:|---|---|---:|---:|---:|---:|
| 0 | 2025-11-25 | t = 235ad3e70e4fdfdca4fdeb662dfba6588e2c38bd | 815 (100.0%) | 1277 (38.2%) | 3332 (87.9%) | 847 (37.8%) |
| 1 | 2025-11-25 | Start 1.3.3-0. | 815 (100.0%) | 1277 (38.2%) | 3333 (87.9%) | 846 (37.7%) |
| 3 | 2025-12-02 | Make digestAlgorithm parameters optional | 815 (100.0%) | 1278 (38.3%) | 3333 (87.9%) | 846 (37.7%) |
| 7 | 2025-12-02 | Release 1.3.3. | 815 (100.0%) | 1278 (38.3%) | 3332 (87.9%) | 845 (37.7%) |
| 8 | 2025-12-02 | Start 1.3.4-0. | 815 (100.0%) | 1278 (38.3%) | 3333 (87.9%) | 847 (37.8%) |
| 17 | 2026-03-24 | Update to `jsbn` 1.4. | 815 (100.0%) | 1277 (38.2%) | 3334 (87.9%) | 847 (37.8%) |
| 18 | 2026-03-24 | fix(jsbn): prevent modInverse hang for zero input | 815 (100.0%) | 1277 (38.2%) | 3333 (87.9%) | 847 (37.8%) |
| 19 | 2026-03-24 | Improve jsbn fix. | 815 (100.0%) | 1277 (38.2%) | 3334 (87.9%) | 848 (37.8%) |
| 20 | 2026-03-24 | Add RSA padding and DigestInfo length checks. | 810 (99.4%) | 1277 (38.2%) | 3331 (87.9%) | 849 (37.9%) |
| 21 | 2026-03-24 | Add canonical signature scaler check for S < L. | 810 (99.4%) | 1278 (38.3%) | 3331 (87.9%) | 848 (37.8%) |
| 22 | 2026-03-24 | Add x509 `basicConstraints` check. | 810 (99.4%) | 1277 (38.2%) | 3334 (87.9%) | 848 (37.8%) |
| 24 | 2026-03-24 | Add pseudonym OID | 810 (99.4%) | 1276 (38.2%) | 3331 (87.9%) | 847 (37.8%) |
| 28 | 2026-03-24 | Release 1.4.0. | 810 (99.4%) | 1278 (38.3%) | 3332 (87.9%) | 847 (37.8%) |
| 29 | 2026-03-24 | Start 1.4.1-0. | 810 (99.4%) | 1277 (38.2%) | 3332 (87.9%) | 846 (37.7%) |
| 32 | 2026-10-27 | Require canonical DigestInfo in RSA PKCS#1 v1.5 verify. | 810 (99.4%) | 1277 (38.2%) | 3334 (87.9%) | 849 (37.9%) |
| 33 | 2026-10-27 | Apply ASN.1 max depth to decoded BIT STRINGs. | 810 (99.4%) | 1277 (38.2%) | 3334 (87.9%) | 848 (37.8%) |
| 34 | 2026-10-27 | Only decode one level of ASN.1 BIT STRINGs. | 810 (99.4%) | 1277 (38.2%) | 3332 (87.9%) | 848 (37.8%) |
| 35 | 2026-10-27 | Find PEM messages and headers in linear time. | 810 (99.4%) | 1277 (38.2%) | 3332 (87.9%) | 849 (37.9%) |
| 36 | 2026-10-27 | Check and encode the first two OID arcs correctly. | 810 (99.4%) | 1280 (38.3%) | 3328 (87.8%) | 847 (37.8%) |
| 37 | 2026-10-27 | Process TLS records in a loop instead of recursively. | 810 (99.4%) | 1279 (38.3%) | 3329 (87.8%) | 847 (37.8%) |
| 38 | 2026-10-27 | Fix TLS crash on records interleaved with handshake fragments. | 810 (99.4%) | 1279 (38.3%) | 3325 (87.7%) | 849 (37.9%) |
| 39 | 2026-10-27 | Fail TLS client handshake without a server certificate. | 810 (99.4%) | 1277 (38.2%) | 3332 (87.9%) | 848 (37.8%) |
| 40 | 2026-10-27 | Add PKCS#12 iteration count checks. | 810 (99.4%) | 1278 (38.3%) | 3328 (87.8%) | 849 (37.9%) |
| 41 | 2026-10-27 | Use only OID 2.5.29.19 for x509 `basicConstraints` checks. | 810 (99.4%) | 1278 (38.3%) | 3328 (87.8%) | 847 (37.8%) |
| 42 | 2026-10-27 | Enforce x509 `pathLenConstraint` without `keyUsage`. | 810 (99.4%) | 1278 (38.3%) | 3327 (87.8%) | 847 (37.8%) |
| 43 | 2026-10-27 | Verify certificate signatures with the child's scheme. | 810 (99.4%) | 1278 (38.3%) | 3328 (87.8%) | 847 (37.8%) |
| 44 | 2026-10-27 | Add AES-GCM tag length checks. | 810 (99.4%) | 1278 (38.3%) | 3327 (87.8%) | 846 (37.7%) |
| 45 | 2026-10-27 | Require valid PKCS#7 padding in CBC and ECB decryption. | 810 (99.4%) | 1280 (38.3%) | 3327 (87.8%) | 847 (37.8%) |
| 46 | 2026-10-27 | Prevent prototype pollution from cookies in forge.http. | 810 (99.4%) | 1278 (38.3%) | 3325 (87.7%) | 847 (37.8%) |
| 47 | 2026-10-27 | Fix x509 CA store modification in chain verification. | 810 (99.4%) | 1277 (38.2%) | 3323 (87.7%) | 847 (37.8%) |
| 48 | 2026-10-27 | Fix jsbn `modInverse` hang with negative inputs. | 810 (99.4%) | 1278 (38.3%) | 3324 (87.7%) | 848 (37.8%) |
| 49 | 2026-10-27 | Ignore TLS heartbeat requests before the handshake. | 810 (99.4%) | 1280 (38.3%) | 3323 (87.7%) | 847 (37.8%) |
| 52 | 2026-10-27 | Release 1.4.1. | 810 (99.4%) | 1278 (38.3%) | 3323 (87.7%) | 847 (37.8%) |
| 53 | 2026-10-27 | Start 1.4.2-0. | 810 (99.4%) | 1277 (38.2%) | 3323 (87.7%) | 848 (37.8%) |
| 55 | 2026-10-27 | Convert non-string input in `pem.decode()`. | 810 (99.4%) | 1279 (38.3%) | 3326 (87.7%) | 848 (37.8%) |
| 57 | 2026-10-27 | Release 1.4.2. | 810 (99.4%) | 1279 (38.3%) | 3323 (87.7%) | 847 (37.8%) |
| 58 | 2026-10-27 | Start 1.4.3-0. | 810 (99.4%) | 1279 (38.3%) | 3328 (87.8%) | 847 (37.8%) |
| 63 | 2026-11-03 | Reject small-order Ed25519 public keys in verify. | 810 (99.4%) | 1278 (38.3%) | 3325 (87.7%) | 848 (37.8%) |
| 65 | 2026-11-03 | Enforce nameConstraints in `verifyCertificateChain()`. | 810 (99.4%) | 1278 (38.3%) | 3326 (87.7%) | 847 (37.8%) |
| 66 | 2026-11-03 | Complete nameConstraints enforcement. | 810 (99.4%) | 1278 (38.3%) | 3326 (87.7%) | 848 (37.8%) |
| 67 | 2026-11-03 | Ignore handshake messages on a TLS client without a session. | 810 (99.4%) | 1277 (38.2%) | 3327 (87.8%) | 847 (37.8%) |
| 68 | 2026-11-03 | Trim forge.http header values in linear time. | 810 (99.4%) | 1277 (38.2%) | 3326 (87.7%) | 847 (37.8%) |
| 69 | 2026-11-03 | Check the ServerHello compression method. | 810 (99.4%) | 1278 (38.3%) | 3326 (87.7%) | 847 (37.8%) |
| 71 | 2026-11-03 | Release 1.4.3. | 810 (99.4%) | 1278 (38.3%) | 3323 (87.7%) | 847 (37.8%) |
| 72 | 2026-11-03 | Start 1.4.4-0. | 810 (99.4%) | 1278 (38.3%) | 3324 (87.7%) | 847 (37.8%) |
| 74 | 2026-11-22 | Reject multi-prime and non-zero version RSA private keys. | 810 (99.4%) | 1278 (38.3%) | 3324 (87.7%) | 848 (37.8%) |
| 75 | 2026-11-22 | Fix RC2 effective-key-length mask per RFC 2268 | 810 (99.4%) | 1278 (38.3%) | 3326 (87.7%) | 848 (37.8%) |
| 76 | 2026-11-22 | Update RC2 mask fix and tests. | 810 (99.4%) | 1279 (38.3%) | 3326 (87.7%) | 848 (37.8%) |
| 77 | 2026-11-22 | Encode the low byte of wide characters in `encode64()`. | 810 (99.4%) | 1278 (38.3%) | 3324 (87.7%) | 848 (37.8%) |
| 78 | 2026-11-22 | bug fix privateKeyToPutty function | 810 (99.4%) | 1279 (38.3%) | 3323 (87.7%) | 847 (37.8%) |
| 80 | 2026-11-22 | fix: jsbn use util.isNodejs to determine node runtime | 810 (99.4%) | 1276 (38.2%) | 3321 (87.6%) | 848 (37.8%) |
| 83 | 2026-11-22 | Fix log setup crash in environments without URL or location.href | 810 (99.4%) | 1279 (38.3%) | 3322 (87.6%) | 848 (37.8%) |
| 86 | 2026-11-22 | Use Node.js seed data as raw bytes in the PRNG. | 810 (99.4%) | 1280 (38.3%) | 3324 (87.7%) | 848 (37.8%) |
| 88 | 2026-11-22 | Release 1.4.4. | 810 (99.4%) | 1279 (38.3%) | 3326 (87.7%) | 848 (37.8%) |
| 89 | 2026-11-23 | Start 1.4.5-0. | 810 (99.4%) | 1279 (38.3%) | 3325 (87.7%) | 848 (37.8%) |
| 91 | 2026-12-13 | Reject certificates with duplicate extensions. | 810 (99.4%) | 1278 (38.3%) | 3325 (87.7%) | 848 (37.8%) |
| 92 | 2026-12-13 | Apply trust anchor name constraints to self-issued certificates. | 810 (99.4%) | 1280 (38.3%) | 3325 (87.7%) | 848 (37.8%) |
| 93 | 2026-12-13 | Check deprecated subjectAltName names against name constraints. | 810 (99.4%) | 1280 (38.3%) | 3324 (87.7%) | 848 (37.8%) |
| 95 | 2026-12-13 | Reject empty and unsupported GCM IVs. | 810 (99.4%) | 1280 (38.3%) | 3325 (87.7%) | 848 (37.8%) |
| 97 | 2026-12-13 | Only cache sessions whose handshake completed. | 810 (99.4%) | 1279 (38.3%) | 3326 (87.7%) | 848 (37.8%) |
| 98 | 2026-12-13 | Start a new session for an empty session ID. | 810 (99.4%) | 1280 (38.3%) | 3325 (87.7%) | 848 (37.8%) |
| 99 | 2026-12-13 | Prevent prototype pollution in form serialization. | 810 (99.4%) | 1280 (38.3%) | 3324 (87.7%) | 848 (37.8%) |
| 100 | 2026-12-13 | Check RC2 PKCS#7 padding. | 810 (99.4%) | 1279 (38.3%) | 3325 (87.7%) | 848 (37.8%) |
| 101 | 2026-12-13 | Validate the RSA key generation public exponent. | 810 (99.4%) | 1278 (38.3%) | 3326 (87.7%) | 848 (37.8%) |
| 102 | 2026-12-13 | Validate the RSA key generation modulus size. | 810 (99.4%) | 1278 (38.3%) | 3311 (87.3%) | 848 (37.8%) |
| 103 | 2026-12-13 | Validate OID arcs as decimal numbers. | 810 (99.4%) | 1279 (38.3%) | 3309 (87.3%) | 848 (37.8%) |
| 104 | 2026-12-13 | Bound BIT STRING content decoding by its length. | 810 (99.4%) | 1279 (38.3%) | 3311 (87.3%) | 848 (37.8%) |
| 105 | 2026-12-13 | Limit RSA public key sizes in public-key operations. | 810 (99.4%) | 1278 (38.3%) | 3310 (87.3%) | 848 (37.8%) |
| 106 | 2026-12-13 | Reject RSA public exponents that are even or less than 3. | 810 (99.4%) | 1279 (38.3%) | 3310 (87.3%) | 848 (37.8%) |
| 108 | 2026-12-13 | Compare host names without a trailing dot in name constraints. | 810 (99.4%) | 1278 (38.3%) | 3311 (87.3%) | 848 (37.8%) |
| 109 | 2026-12-13 | Check wildcard dNSNames against excluded name constraints. | 810 (99.4%) | 1279 (38.3%) | 3309 (87.3%) | 848 (37.8%) |
| 110 | 2026-12-13 | Fix encoding of registeredID alt names. | 810 (99.4%) | 1278 (38.3%) | 3310 (87.3%) | 848 (37.8%) |
