# Table 3. Changed-line coverage

A group is its methods passing at t. Coverage is the union over every one of them executed at the index, passing or failing there. "Passing only" restricts the union to methods passing at the index. Changed-line coordinates are the post-image added/modified lines. Build failures and missing coverage remain unavailable.

## All files

| Index | Subject | Executable lines | Dev covered | Ouédraogo covered | KTester covered | TestPilot covered | Dev passing only | Ouédraogo passing only | KTester passing only | TestPilot passing only | Dev broken | Ouédraogo broken | KTester broken | TestPilot broken |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 17 | Update to `jsbn` 1.4. | 312 | 209 (67.0%) | 231 (74.0%) | 279 (89.4%) | 286 (91.7%) | 209 (67.0%) | 231 (74.0%) | 279 (89.4%) | 286 (91.7%) | 0 | 0 | 2 | 0 |
| 18 | fix(jsbn): prevent modInverse hang for zero input | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 2 | 1 |
| 19 | Improve jsbn fix. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 2 | 1 |
| 20 | Add RSA padding and DigestInfo length checks. | 9 | 8 (88.9%) | 5 (55.6%) | 6 (66.7%) | 5 (55.6%) | 7 (77.8%) | 5 (55.6%) | 6 (66.7%) | 5 (55.6%) | 5 | 0 | 2 | 0 |
| 21 | Add canonical signature scaler check for S < L. | 9 | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 0 | 0 | 2 | 1 |
| 22 | Add x509 `basicConstraints` check. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 3 | 0 |
| 24 | Add pseudonym OID | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 1 | 2 | 1 |
| 32 | Require canonical DigestInfo in RSA PKCS#1 v1.5 verify. | 9 | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 0 | 0 | 3 | 0 |
| 35 | Find PEM messages and headers in linear time. | 89 | 86 (96.6%) | 85 (95.5%) | 88 (98.9%) | 85 (95.5%) | 86 (96.6%) | 85 (95.5%) | 88 (98.9%) | 85 (95.5%) | 0 | 0 | 2 | 0 |
| 36 | Check and encode the first two OID arcs correctly. | 13 | 12 (92.3%) | 12 (92.3%) | 13 (100.0%) | 12 (92.3%) | 12 (92.3%) | 12 (92.3%) | 12 (92.3%) | 12 (92.3%) | 0 | 0 | 4 | 1 |
| 37 | Process TLS records in a loop instead of recursively. | 22 | 22 (100.0%) | 4 (18.2%) | 17 (77.3%) | 0 (0.0%) | 22 (100.0%) | 4 (18.2%) | 17 (77.3%) | 0 (0.0%) | 0 | 0 | 1 | 0 |
| 38 | Fix TLS crash on records interleaved with handshake fragments. | 1 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 4 | 0 |
| 39 | Fail TLS client handshake without a server certificate. | 2 | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 2 | 0 |
| 40 | Add PKCS#12 iteration count checks. | 4 | 2 (50.0%) | 2 (50.0%) | 3 (75.0%) | 2 (50.0%) | 2 (50.0%) | 2 (50.0%) | 2 (50.0%) | 2 (50.0%) | 0 | 0 | 6 | 0 |
| 41 | Use only OID 2.5.29.19 for x509 `basicConstraints` checks. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 3 | 2 |
| 42 | Enforce x509 `pathLenConstraint` without `keyUsage`. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 3 | 1 |
| 43 | Verify certificate signatures with the child's scheme. | 2 | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 0 | 0 | 2 | 0 |
| 44 | Add AES-GCM tag length checks. | 4 | 2 (50.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 2 (50.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 0 | 1 | 2 | 1 |
| 45 | Require valid PKCS#7 padding in CBC and ECB decryption. | 12 | 8 (66.7%) | 8 (66.7%) | 10 (83.3%) | 9 (75.0%) | 8 (66.7%) | 8 (66.7%) | 9 (75.0%) | 8 (66.7%) | 0 | 0 | 16 | 2 |
| 46 | Prevent prototype pollution from cookies in forge.http. | 9 | 0 (0.0%) | 5 (55.6%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 5 (55.6%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 0 |
| 47 | Fix x509 CA store modification in chain verification. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 1 | 2 | 0 |
| 48 | Fix jsbn `modInverse` hang with negative inputs. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 1 | 0 |
| 49 | Ignore TLS heartbeat requests before the handshake. | 1 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 1 |
| 55 | Convert non-string input in `pem.decode()`. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 0 | 0 |
| 63 | Reject small-order Ed25519 public keys in verify. | 14 | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 0 | 0 | 2 | 0 |
| 65 | Enforce nameConstraints in `verifyCertificateChain()`. | 210 | 23 (11.0%) | 24 (11.4%) | 24 (11.4%) | 25 (11.9%) | 23 (11.0%) | 24 (11.4%) | 24 (11.4%) | 25 (11.9%) | 0 | 0 | 3 | 1 |
| 66 | Complete nameConstraints enforcement. | 157 | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 0 | 0 | 1 | 0 |
| 67 | Ignore handshake messages on a TLS client without a session. | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 2 | 1 |
| 68 | Trim forge.http header values in linear time. | 5 | 0 (0.0%) | 5 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 5 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 0 |
| 69 | Check the ServerHello compression method. | 2 | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 0 |
| 74 | Reject multi-prime and non-zero version RSA private keys. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 1 | 0 |
| 75 | Fix RC2 effective-key-length mask per RFC 2268 | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 2 | 0 |
| 77 | Encode the low byte of wide characters in `encode64()`. | 3 | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 0 | 0 | 2 | 0 |
| 78 | bug fix privateKeyToPutty function | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 3 | 1 |
| 80 | fix: jsbn use util.isNodejs to determine node runtime | 2 | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 0 | 2 | 4 | 1 |
| 86 | Use Node.js seed data as raw bytes in the PRNG. | 2 | 1 (50.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 1 (50.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 0 | 0 | 0 | 0 |
| 91 | Reject certificates with duplicate extensions. | 5 | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 0 | 1 | 0 | 0 |
| 92 | Apply trust anchor name constraints to self-issued certificates. | 3 | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 0 | 0 | 1 | 0 |
| 93 | Check deprecated subjectAltName names against name constraints. | 2 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 94 | Decode directoryName strings for name constraint checks. | 36 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 95 | Reject empty and unsupported GCM IVs. | 10 | 8 (80.0%) | 8 (80.0%) | 9 (90.0%) | 9 (90.0%) | 8 (80.0%) | 8 (80.0%) | 9 (90.0%) | 9 (90.0%) | 0 | 0 | 0 | 0 |
| 96 | Fail TLS 1.1 records shorter than the explicit IV. | 2 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 97 | Only cache sessions whose handshake completed. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 (0.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 (0.0%) | 0 | 1 | 2 | 0 |
| 98 | Start a new session for an empty session ID. | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 99 | Prevent prototype pollution in form serialization. | 6 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 100 | Check RC2 PKCS#7 padding. | 9 | 7 (77.8%) | 8 (88.9%) | 8 (88.9%) | 7 (77.8%) | 7 (77.8%) | 8 (88.9%) | 8 (88.9%) | 7 (77.8%) | 0 | 1 | 0 | 0 |
| 101 | Validate the RSA key generation public exponent. | 4 | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 0 | 1 | 0 | 0 |
| 102 | Validate the RSA key generation modulus size. | 2 | 1 (50.0%) | 2 (100.0%) | 2 (100.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 2 | 3 | 0 |
| 103 | Validate OID arcs as decimal numbers. | 2 | 1 (50.0%) | 1 (50.0%) | 2 (100.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 2 (100.0%) | 1 (50.0%) | 0 | 0 | 2 | 0 |
| 104 | Bound BIT STRING content decoding by its length. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 0 | 0 |
| 105 | Limit RSA public key sizes in public-key operations. | 9 | 6 (66.7%) | 3 (33.3%) | 3 (33.3%) | 3 (33.3%) | 6 (66.7%) | 3 (33.3%) | 3 (33.3%) | 3 (33.3%) | 0 | 1 | 0 | 0 |
| 106 | Reject RSA public exponents that are even or less than 3. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 0 | 0 |
| 107 | Limit PBE iteration counts read from encrypted data. | 9 | 6 (66.7%) | 5 (55.6%) | 6 (66.7%) | 6 (66.7%) | 6 (66.7%) | 5 (55.6%) | 6 (66.7%) | 6 (66.7%) | 0 | 0 | 0 | 0 |
| 108 | Compare host names without a trailing dot in name constraints. | 11 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 0 | 0 |
| 109 | Check wildcard dNSNames against excluded name constraints. | 14 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 110 | Fix encoding of registeredID alt names. | 4 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 0 | 0 |
| Total | Common measured commits | 1042 | 470 (45.1%) | 477 (45.8%) | 539 (51.7%) | 519 (49.8%) | 469 (45.0%) | 476 (45.7%) | 535 (51.3%) | 518 (49.7%) | 5 | 16 | 102 | 16 |

## Scope files

| Index | Subject | Executable lines | Dev covered | Ouédraogo covered | KTester covered | TestPilot covered | Dev passing only | Ouédraogo passing only | KTester passing only | TestPilot passing only | Dev broken | Ouédraogo broken | KTester broken | TestPilot broken |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 17 | Update to `jsbn` 1.4. | 312 | 209 (67.0%) | 231 (74.0%) | 279 (89.4%) | 286 (91.7%) | 209 (67.0%) | 231 (74.0%) | 279 (89.4%) | 286 (91.7%) | 0 | 0 | 2 | 0 |
| 18 | fix(jsbn): prevent modInverse hang for zero input | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 2 | 1 |
| 19 | Improve jsbn fix. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 2 | 1 |
| 20 | Add RSA padding and DigestInfo length checks. | 9 | 8 (88.9%) | 5 (55.6%) | 6 (66.7%) | 5 (55.6%) | 7 (77.8%) | 5 (55.6%) | 6 (66.7%) | 5 (55.6%) | 5 | 0 | 2 | 0 |
| 21 | Add canonical signature scaler check for S < L. | 9 | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 5 (55.6%) | 0 | 0 | 2 | 1 |
| 22 | Add x509 `basicConstraints` check. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 3 | 0 |
| 24 | Add pseudonym OID | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 1 | 2 | 1 |
| 32 | Require canonical DigestInfo in RSA PKCS#1 v1.5 verify. | 9 | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 8 (88.9%) | 0 | 0 | 3 | 0 |
| 35 | Find PEM messages and headers in linear time. | 89 | 86 (96.6%) | 85 (95.5%) | 88 (98.9%) | 85 (95.5%) | 86 (96.6%) | 85 (95.5%) | 88 (98.9%) | 85 (95.5%) | 0 | 0 | 2 | 0 |
| 36 | Check and encode the first two OID arcs correctly. | 13 | 12 (92.3%) | 12 (92.3%) | 13 (100.0%) | 12 (92.3%) | 12 (92.3%) | 12 (92.3%) | 12 (92.3%) | 12 (92.3%) | 0 | 0 | 4 | 1 |
| 37 | Process TLS records in a loop instead of recursively. | 22 | 22 (100.0%) | 4 (18.2%) | 17 (77.3%) | 0 (0.0%) | 22 (100.0%) | 4 (18.2%) | 17 (77.3%) | 0 (0.0%) | 0 | 0 | 1 | 0 |
| 38 | Fix TLS crash on records interleaved with handshake fragments. | 1 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 4 | 0 |
| 39 | Fail TLS client handshake without a server certificate. | 2 | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 2 | 0 |
| 40 | Add PKCS#12 iteration count checks. | 4 | 2 (50.0%) | 2 (50.0%) | 3 (75.0%) | 2 (50.0%) | 2 (50.0%) | 2 (50.0%) | 2 (50.0%) | 2 (50.0%) | 0 | 0 | 6 | 0 |
| 41 | Use only OID 2.5.29.19 for x509 `basicConstraints` checks. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 3 | 2 |
| 42 | Enforce x509 `pathLenConstraint` without `keyUsage`. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 3 | 1 |
| 43 | Verify certificate signatures with the child's scheme. | 2 | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 0 | 0 | 2 | 0 |
| 44 | Add AES-GCM tag length checks. | 4 | 2 (50.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 2 (50.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 0 | 1 | 2 | 1 |
| 45 | Require valid PKCS#7 padding in CBC and ECB decryption. | 12 | 8 (66.7%) | 8 (66.7%) | 10 (83.3%) | 9 (75.0%) | 8 (66.7%) | 8 (66.7%) | 9 (75.0%) | 8 (66.7%) | 0 | 0 | 16 | 2 |
| 46 | Prevent prototype pollution from cookies in forge.http. | 9 | 0 (0.0%) | 5 (55.6%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 5 (55.6%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 0 |
| 47 | Fix x509 CA store modification in chain verification. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 1 | 2 | 0 |
| 48 | Fix jsbn `modInverse` hang with negative inputs. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 1 | 0 |
| 49 | Ignore TLS heartbeat requests before the handshake. | 1 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 1 |
| 55 | Convert non-string input in `pem.decode()`. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 0 | 0 |
| 63 | Reject small-order Ed25519 public keys in verify. | 14 | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 9 (64.3%) | 0 | 0 | 2 | 0 |
| 65 | Enforce nameConstraints in `verifyCertificateChain()`. | 210 | 23 (11.0%) | 24 (11.4%) | 24 (11.4%) | 25 (11.9%) | 23 (11.0%) | 24 (11.4%) | 24 (11.4%) | 25 (11.9%) | 0 | 0 | 3 | 1 |
| 66 | Complete nameConstraints enforcement. | 157 | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 10 (6.4%) | 0 | 0 | 1 | 0 |
| 67 | Ignore handshake messages on a TLS client without a session. | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 2 | 1 |
| 68 | Trim forge.http header values in linear time. | 5 | 0 (0.0%) | 5 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 5 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 0 |
| 69 | Check the ServerHello compression method. | 2 | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (50.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 2 | 0 |
| 74 | Reject multi-prime and non-zero version RSA private keys. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 1 | 0 |
| 75 | Fix RC2 effective-key-length mask per RFC 2268 | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 2 | 0 |
| 77 | Encode the low byte of wide characters in `encode64()`. | 3 | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 0 | 0 | 2 | 0 |
| 78 | bug fix privateKeyToPutty function | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 3 | 1 |
| 80 | fix: jsbn use util.isNodejs to determine node runtime | 2 | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 0 | 2 | 4 | 1 |
| 86 | Use Node.js seed data as raw bytes in the PRNG. | 2 | 1 (50.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 1 (50.0%) | 2 (100.0%) | 2 (100.0%) | 2 (100.0%) | 0 | 0 | 0 | 0 |
| 91 | Reject certificates with duplicate extensions. | 5 | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 4 (80.0%) | 0 | 1 | 0 | 0 |
| 92 | Apply trust anchor name constraints to self-issued certificates. | 3 | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 3 (100.0%) | 0 | 0 | 1 | 0 |
| 93 | Check deprecated subjectAltName names against name constraints. | 2 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 94 | Decode directoryName strings for name constraint checks. | 36 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 95 | Reject empty and unsupported GCM IVs. | 10 | 8 (80.0%) | 8 (80.0%) | 9 (90.0%) | 9 (90.0%) | 8 (80.0%) | 8 (80.0%) | 9 (90.0%) | 9 (90.0%) | 0 | 0 | 0 | 0 |
| 96 | Fail TLS 1.1 records shorter than the explicit IV. | 2 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 97 | Only cache sessions whose handshake completed. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 (0.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 (0.0%) | 0 | 1 | 2 | 0 |
| 98 | Start a new session for an empty session ID. | 1 | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 1 (100.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 99 | Prevent prototype pollution in form serialization. | 6 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 100 | Check RC2 PKCS#7 padding. | 9 | 7 (77.8%) | 8 (88.9%) | 8 (88.9%) | 7 (77.8%) | 7 (77.8%) | 8 (88.9%) | 8 (88.9%) | 7 (77.8%) | 0 | 1 | 0 | 0 |
| 101 | Validate the RSA key generation public exponent. | 4 | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 3 (75.0%) | 0 | 1 | 0 | 0 |
| 102 | Validate the RSA key generation modulus size. | 2 | 1 (50.0%) | 2 (100.0%) | 2 (100.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 2 | 3 | 0 |
| 103 | Validate OID arcs as decimal numbers. | 2 | 1 (50.0%) | 1 (50.0%) | 2 (100.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 2 (100.0%) | 1 (50.0%) | 0 | 0 | 2 | 0 |
| 104 | Bound BIT STRING content decoding by its length. | 1 | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 1 (100.0%) | 0 | 0 | 0 | 0 |
| 105 | Limit RSA public key sizes in public-key operations. | 9 | 6 (66.7%) | 3 (33.3%) | 3 (33.3%) | 3 (33.3%) | 6 (66.7%) | 3 (33.3%) | 3 (33.3%) | 3 (33.3%) | 0 | 1 | 0 | 0 |
| 106 | Reject RSA public exponents that are even or less than 3. | 2 | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 1 (50.0%) | 0 | 0 | 0 | 0 |
| 107 | Limit PBE iteration counts read from encrypted data. | 9 | 6 (66.7%) | 5 (55.6%) | 6 (66.7%) | 6 (66.7%) | 6 (66.7%) | 5 (55.6%) | 6 (66.7%) | 6 (66.7%) | 0 | 0 | 0 | 0 |
| 108 | Compare host names without a trailing dot in name constraints. | 11 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 0 | 0 |
| 109 | Check wildcard dNSNames against excluded name constraints. | 14 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 0 | 0 | 0 |
| 110 | Fix encoding of registeredID alt names. | 4 | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 (0.0%) | 0 | 1 | 0 | 0 |
| Total | Common measured commits | 1042 | 470 (45.1%) | 477 (45.8%) | 539 (51.7%) | 519 (49.8%) | 469 (45.0%) | 476 (45.7%) | 535 (51.3%) | 518 (49.7%) | 5 | 16 | 102 | 16 |

## Other files

| Index | Subject | Executable lines | Dev covered | Ouédraogo covered | KTester covered | TestPilot covered | Dev passing only | Ouédraogo passing only | KTester passing only | TestPilot passing only | Dev broken | Ouédraogo broken | KTester broken | TestPilot broken |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Total | Common measured commits | 0 | 0 (n/a) | 0 (n/a) | 0 (n/a) | 0 (n/a) | 0 (n/a) | 0 (n/a) | 0 (n/a) | 0 (n/a) | 0 | 0 | 0 | 0 |

Production-change commits: 61. Commits with zero executable changed lines: 5. Commits without an executable-line measurement: 0.
