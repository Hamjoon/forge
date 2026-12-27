# Table 1. Survival by event

Cells show methods passing at the index, of the group's methods passing at t. Rows are t (where every one of them passes), the last index and every index where a count changed.

| Index | Date | Subject | Dev | Ouédraogo | KTester | TestPilot |
|---:|---|---|---:|---:|---:|---:|
| 0 | 2025-11-25 | t = 235ad3e70e4fdfdca4fdeb662dfba6588e2c38bd | 815 (100.0%) | 1277 (100.0%) | 3441 (100.0%) | 847 (100.0%) |
| 1 | 2025-11-25 | Start 1.3.3-0. | 815 (100.0%) | 1276 (99.9%) | 3438 (99.9%) | 845 (99.8%) |
| 3 | 2025-12-02 | Make digestAlgorithm parameters optional | 815 (100.0%) | 1277 (100.0%) | 3435 (99.8%) | 845 (99.8%) |
| 7 | 2025-12-02 | Release 1.3.3. | 815 (100.0%) | 1277 (100.0%) | 3435 (99.8%) | 844 (99.6%) |
| 8 | 2025-12-02 | Start 1.3.4-0. | 815 (100.0%) | 1277 (100.0%) | 3439 (99.9%) | 846 (99.9%) |
| 17 | 2026-03-24 | Update to `jsbn` 1.4. | 815 (100.0%) | 1277 (100.0%) | 3438 (99.9%) | 846 (99.9%) |
| 18 | 2026-03-24 | fix(jsbn): prevent modInverse hang for zero input | 815 (100.0%) | 1277 (100.0%) | 3439 (99.9%) | 846 (99.9%) |
| 19 | 2026-03-24 | Improve jsbn fix. | 815 (100.0%) | 1277 (100.0%) | 3438 (99.9%) | 846 (99.9%) |
| 20 | 2026-03-24 | Add RSA padding and DigestInfo length checks. | 810 (99.4%) | 1277 (100.0%) | 3436 (99.9%) | 847 (100.0%) |
| 21 | 2026-03-24 | Add canonical signature scaler check for S < L. | 810 (99.4%) | 1277 (100.0%) | 3439 (99.9%) | 846 (99.9%) |
| 22 | 2026-03-24 | Add x509 `basicConstraints` check. | 810 (99.4%) | 1277 (100.0%) | 3437 (99.9%) | 846 (99.9%) |
| 24 | 2026-03-24 | Add pseudonym OID | 810 (99.4%) | 1276 (99.9%) | 3439 (99.9%) | 845 (99.8%) |
| 28 | 2026-03-24 | Release 1.4.0. | 810 (99.4%) | 1277 (100.0%) | 3439 (99.9%) | 845 (99.8%) |
| 29 | 2026-03-24 | Start 1.4.1-0. | 810 (99.4%) | 1277 (100.0%) | 3437 (99.9%) | 845 (99.8%) |
| 32 | 2026-10-27 | Require canonical DigestInfo in RSA PKCS#1 v1.5 verify. | 810 (99.4%) | 1277 (100.0%) | 3436 (99.9%) | 847 (100.0%) |
| 33 | 2026-10-27 | Apply ASN.1 max depth to decoded BIT STRINGs. | 810 (99.4%) | 1276 (99.9%) | 3437 (99.9%) | 846 (99.9%) |
| 34 | 2026-10-27 | Only decode one level of ASN.1 BIT STRINGs. | 810 (99.4%) | 1277 (100.0%) | 3440 (100.0%) | 846 (99.9%) |
| 35 | 2026-10-27 | Find PEM messages and headers in linear time. | 810 (99.4%) | 1277 (100.0%) | 3438 (99.9%) | 847 (100.0%) |
| 36 | 2026-10-27 | Check and encode the first two OID arcs correctly. | 810 (99.4%) | 1277 (100.0%) | 3434 (99.8%) | 846 (99.9%) |
| 37 | 2026-10-27 | Process TLS records in a loop instead of recursively. | 810 (99.4%) | 1277 (100.0%) | 3436 (99.9%) | 846 (99.9%) |
| 38 | 2026-10-27 | Fix TLS crash on records interleaved with handshake fragments. | 810 (99.4%) | 1277 (100.0%) | 3434 (99.8%) | 847 (100.0%) |
| 39 | 2026-10-27 | Fail TLS client handshake without a server certificate. | 810 (99.4%) | 1276 (99.9%) | 3437 (99.9%) | 847 (100.0%) |
| 40 | 2026-10-27 | Add PKCS#12 iteration count checks. | 810 (99.4%) | 1276 (99.9%) | 3433 (99.8%) | 847 (100.0%) |
| 41 | 2026-10-27 | Use only OID 2.5.29.19 for x509 `basicConstraints` checks. | 810 (99.4%) | 1276 (99.9%) | 3433 (99.8%) | 845 (99.8%) |
| 42 | 2026-10-27 | Enforce x509 `pathLenConstraint` without `keyUsage`. | 810 (99.4%) | 1277 (100.0%) | 3434 (99.8%) | 845 (99.8%) |
| 44 | 2026-10-27 | Add AES-GCM tag length checks. | 810 (99.4%) | 1276 (99.9%) | 3435 (99.8%) | 845 (99.8%) |
| 45 | 2026-10-27 | Require valid PKCS#7 padding in CBC and ECB decryption. | 810 (99.4%) | 1277 (100.0%) | 3421 (99.4%) | 845 (99.8%) |
| 46 | 2026-10-27 | Prevent prototype pollution from cookies in forge.http. | 810 (99.4%) | 1277 (100.0%) | 3422 (99.4%) | 845 (99.8%) |
| 47 | 2026-10-27 | Fix x509 CA store modification in chain verification. | 810 (99.4%) | 1276 (99.9%) | 3421 (99.4%) | 845 (99.8%) |
| 48 | 2026-10-27 | Fix jsbn `modInverse` hang with negative inputs. | 810 (99.4%) | 1276 (99.9%) | 3422 (99.4%) | 846 (99.9%) |
| 49 | 2026-10-27 | Ignore TLS heartbeat requests before the handshake. | 810 (99.4%) | 1277 (100.0%) | 3421 (99.4%) | 845 (99.8%) |
| 52 | 2026-10-27 | Release 1.4.1. | 810 (99.4%) | 1276 (99.9%) | 3419 (99.4%) | 845 (99.8%) |
| 53 | 2026-10-27 | Start 1.4.2-0. | 810 (99.4%) | 1276 (99.9%) | 3422 (99.4%) | 846 (99.9%) |
| 55 | 2026-10-27 | Convert non-string input in `pem.decode()`. | 810 (99.4%) | 1277 (100.0%) | 3424 (99.5%) | 846 (99.9%) |
| 57 | 2026-10-27 | Release 1.4.2. | 810 (99.4%) | 1277 (100.0%) | 3422 (99.4%) | 845 (99.8%) |
| 63 | 2026-11-03 | Reject small-order Ed25519 public keys in verify. | 810 (99.4%) | 1277 (100.0%) | 3421 (99.4%) | 846 (99.9%) |
| 65 | 2026-11-03 | Enforce nameConstraints in `verifyCertificateChain()`. | 810 (99.4%) | 1277 (100.0%) | 3419 (99.4%) | 845 (99.8%) |
| 66 | 2026-11-03 | Complete nameConstraints enforcement. | 810 (99.4%) | 1277 (100.0%) | 3421 (99.4%) | 846 (99.9%) |
| 67 | 2026-11-03 | Ignore handshake messages on a TLS client without a session. | 810 (99.4%) | 1276 (99.9%) | 3421 (99.4%) | 845 (99.8%) |
| 68 | 2026-11-03 | Trim forge.http header values in linear time. | 810 (99.4%) | 1276 (99.9%) | 3422 (99.4%) | 845 (99.8%) |
| 69 | 2026-11-03 | Check the ServerHello compression method. | 810 (99.4%) | 1277 (100.0%) | 3422 (99.4%) | 845 (99.8%) |
| 71 | 2026-11-03 | Release 1.4.3. | 810 (99.4%) | 1277 (100.0%) | 3417 (99.3%) | 845 (99.8%) |
| 72 | 2026-11-03 | Start 1.4.4-0. | 810 (99.4%) | 1277 (100.0%) | 3420 (99.4%) | 845 (99.8%) |
| 74 | 2026-11-22 | Reject multi-prime and non-zero version RSA private keys. | 810 (99.4%) | 1277 (100.0%) | 3422 (99.4%) | 846 (99.9%) |
| 76 | 2026-11-22 | Update RC2 mask fix and tests. | 810 (99.4%) | 1277 (100.0%) | 3420 (99.4%) | 846 (99.9%) |
| 78 | 2026-11-22 | bug fix privateKeyToPutty function | 810 (99.4%) | 1277 (100.0%) | 3419 (99.4%) | 845 (99.8%) |
| 80 | 2026-11-22 | fix: jsbn use util.isNodejs to determine node runtime | 810 (99.4%) | 1275 (99.8%) | 3419 (99.4%) | 845 (99.8%) |
| 83 | 2026-11-22 | Fix log setup crash in environments without URL or location.href | 810 (99.4%) | 1277 (100.0%) | 3417 (99.3%) | 845 (99.8%) |
| 86 | 2026-11-22 | Use Node.js seed data as raw bytes in the PRNG. | 810 (99.4%) | 1277 (100.0%) | 3421 (99.4%) | 845 (99.8%) |
| 88 | 2026-11-22 | Release 1.4.4. | 810 (99.4%) | 1276 (99.9%) | 3421 (99.4%) | 845 (99.8%) |
| 91 | 2026-12-13 | Reject certificates with duplicate extensions. | 810 (99.4%) | 1275 (99.8%) | 3421 (99.4%) | 845 (99.8%) |
| 92 | 2026-12-13 | Apply trust anchor name constraints to self-issued certificates. | 810 (99.4%) | 1277 (100.0%) | 3420 (99.4%) | 845 (99.8%) |
| 93 | 2026-12-13 | Check deprecated subjectAltName names against name constraints. | 810 (99.4%) | 1277 (100.0%) | 3421 (99.4%) | 845 (99.8%) |
| 97 | 2026-12-13 | Only cache sessions whose handshake completed. | 810 (99.4%) | 1276 (99.9%) | 3419 (99.4%) | 845 (99.8%) |
| 98 | 2026-12-13 | Start a new session for an empty session ID. | 810 (99.4%) | 1277 (100.0%) | 3420 (99.4%) | 845 (99.8%) |
| 100 | 2026-12-13 | Check RC2 PKCS#7 padding. | 810 (99.4%) | 1276 (99.9%) | 3420 (99.4%) | 845 (99.8%) |
| 101 | 2026-12-13 | Validate the RSA key generation public exponent. | 810 (99.4%) | 1275 (99.8%) | 3420 (99.4%) | 845 (99.8%) |
| 102 | 2026-12-13 | Validate the RSA key generation modulus size. | 810 (99.4%) | 1275 (99.8%) | 3417 (99.3%) | 845 (99.8%) |
| 103 | 2026-12-13 | Validate OID arcs as decimal numbers. | 810 (99.4%) | 1276 (99.9%) | 3415 (99.2%) | 845 (99.8%) |
| 105 | 2026-12-13 | Limit RSA public key sizes in public-key operations. | 810 (99.4%) | 1275 (99.8%) | 3416 (99.3%) | 845 (99.8%) |
| 106 | 2026-12-13 | Reject RSA public exponents that are even or less than 3. | 810 (99.4%) | 1276 (99.9%) | 3416 (99.3%) | 845 (99.8%) |
| 108 | 2026-12-13 | Compare host names without a trailing dot in name constraints. | 810 (99.4%) | 1275 (99.8%) | 3416 (99.3%) | 845 (99.8%) |
| 109 | 2026-12-13 | Check wildcard dNSNames against excluded name constraints. | 810 (99.4%) | 1276 (99.9%) | 3416 (99.3%) | 845 (99.8%) |
| 110 | 2026-12-13 | Fix encoding of registeredID alt names. | 810 (99.4%) | 1275 (99.8%) | 3416 (99.3%) | 845 (99.8%) |
