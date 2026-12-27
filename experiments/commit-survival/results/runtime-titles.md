# Tests named at run time

Developer tests are named from the run at t; generated tests are counted by parsing. A loop that runs one test body several times therefore gives a developer group several tests, and a generated group one test with a pattern that is judged by every test it matches.

| Group | Tests in the denominator | Developer files: tests by run at t | Same files: tests by parsing | Files where the two differ | Tests with a pattern | Tests they matched at #0 |
|---|---:|---:|---:|---|---:|---:|
| dev | 815 | 815 | 462 | unit/aes.js (188 by run, 50 by parsing), unit/asn1.js (103 by run, 68 by parsing), unit/index.js (482 by run, 0 by parsing), unit/kem.js (0 by run, 6 by parsing), unit/md5.js (0 by run, 8 by parsing), unit/mgf1.js (0 by run, 1 by parsing), unit/pbkdf2.js (0 by run, 18 by parsing), unit/pem.js (0 by run, 3 by parsing), unit/pkcs1.js (0 by run, 3 by parsing), unit/pkcs12.js (0 by run, 15 by parsing), unit/pkcs7.js (0 by run, 19 by parsing), unit/random.js (0 by run, 4 by parsing), unit/rc2.js (0 by run, 9 by parsing), unit/rsa.js (0 by run, 43 by parsing), unit/sha1.js (0 by run, 8 by parsing), unit/sha256.js (0 by run, 8 by parsing), unit/sha512.js (0 by run, 22 by parsing), unit/ssh.js (0 by run, 8 by parsing), unit/tls.js (0 by run, 2 by parsing), unit/util.js (0 by run, 69 by parsing), unit/x509.js (0 by run, 56 by parsing) | 0 | 0 |
| ouedraogo | 3339 | — | — | — | 114 | 491 |
| ktester | 3791 | — | — | — | 11 | 78 |
| testpilot | 2243 | — | — | — | 0 | 0 |
