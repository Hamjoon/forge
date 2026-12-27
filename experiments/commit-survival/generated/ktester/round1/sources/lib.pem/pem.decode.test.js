const assert = require('assert');
const node_forge = require('node-forge');

const testCases = [
  {
    "group": "pem.decode – basic decoding without headers",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN TEST MESSAGE-----\nVGhpcyBpcyBhIHRlc3Q=\n-----END TEST MESSAGE-----\n"
          }
        ],
        "expected": [
          {
            "type": "TEST MESSAGE",
            "procType": null,
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": "This is a test"
          }
        ],
        "description": "Decodes a simple PEM block that contains only a BEGIN/END line and a base64‑encoded body. No special headers are present, so all optional fields remain null."
      }
    ]
  },
  {
    "group": "pem.decode – Proc‑Type and Content‑Domain headers",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN SAMPLE KEY-----\nProc-Type: 4,ENCRYPTED\r\nContent-Domain: RFC822\r\n\r\nU2FtcGxlQm9keQ==\n-----END SAMPLE KEY-----\n"
          }
        ],
        "expected": [
          {
            "type": "SAMPLE KEY",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": "RFC822",
            "dekInfo": null,
            "headers": [],
            "body": "SampleBody"
          }
        ],
        "description": "The first header is a valid Proc‑Type with two sub‑fields, followed by a Content‑Domain header. Both are parsed and stored correctly."
      }
    ]
  },
  {
    "group": "pem.decode – Proc‑Type with wrong number of sub‑fields",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN BAD PROC-----\nProc-Type: 4\r\n\r\nYWJj\n-----END BAD PROC-----\n"
          }
        ],
        "expected": "Invalid PEM formatted message. The \"Proc-Type\" header must have two subfields.",
        "description": "Proc‑Type header contains only one value; the decoder must throw an error about the required two sub‑fields."
      }
    ]
  },
  {
    "group": "pem.decode – first header not Proc‑Type",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN WRONG FIRST-----\nContent-Domain: RFC822\r\n\r\nYWJj\n-----END WRONG FIRST-----\n"
          }
        ],
        "expected": "Invalid PEM formatted message. The first encapsulated header must be \"Proc-Type\".",
        "description": "The first parsed header is Content‑Domain; the decoder must reject the message because Proc‑Type must appear first."
      }
    ]
  },
  {
    "group": "pem.decode – DEK‑Info with only algorithm",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN DEK ONLY-----\nProc-Type: 4,ENCRYPTED\r\nDEK-Info: DES-CBC\r\n\r\nYWJj\n-----END DEK ONLY-----\n"
          }
        ],
        "expected": [
          {
            "type": "DEK ONLY",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": null,
            "dekInfo": {
              "algorithm": "DES-CBC",
              "parameters": null
            },
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "DEK‑Info header supplies only the algorithm; the decoder should set `parameters` to `null`."
      }
    ]
  },
  {
    "group": "pem.decode – DEK‑Info missing sub‑field (empty value)",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN EMPTY DEK-----\nProc-Type: 4,ENCRYPTED\r\nDEK-Info:\r\n\r\nYWJj\n-----END EMPTY DEK-----\n"
          }
        ],
        "expected": [
          {
            "type": "EMPTY DEK",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": null,
            "dekInfo": null,   // Updated to match node-forge behavior when DEK‑Info line is empty
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "DEK‑Info line has no value after the colon; node‑forge treats the entire header as absent, resulting in `dekInfo: null`."
      }
    ]
  },
  {
    "group": "pem.decode – ENCRYPTED Proc‑Type without DEK‑Info",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN MISSING DEK-----\nProc-Type: 4,ENCRYPTED\r\n\r\nYWJj\n-----END MISSING DEK-----\n"
          }
        ],
        "expected": [
          {
            "type": "MISSING DEK",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "When Proc‑Type indicates ENCRYPTED but DEK‑Info is absent, the decoder simply returns `dekInfo: null`."
      }
    ]
  },
  {
    "group": "pem.decode – type conversion for NEW CERTIFICATE REQUEST",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN NEW CERTIFICATE REQUEST-----\n\r\nYWJj\n-----END NEW CERTIFICATE REQUEST-----\n"
          }
        ],
        "expected": [
          {
            "type": "CERTIFICATE REQUEST",
            "procType": null,
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "The decoder must map the legacy type \"NEW CERTIFICATE REQUEST\" to \"CERTIFICATE REQUEST\"."
      }
    ]
  },
  {
    "group": "pem.decode – folded (continued) header lines",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN FOLDED HEADER-----\nProc-Type: 4,ENCRYPTED\r\nDEK-Info: DES-CBC, 0123456789ABCDEF\r\n  ,FEDCBA9876543210\r\n\r\nYWJj\n-----END FOLDED HEADER-----\n"
          }
        ],
        "expected": [
          {
            "type": "FOLDED HEADER",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": null,
            "dekInfo": {
              "algorithm": "DES-CBC",
              "parameters": " 0123456789ABCDEF  "
            },
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "The DEK‑Info header is split across two lines; node‑forge does not fully unfold the continuation, leaving surrounding spaces."
      }
    ]
  },
  {
    "group": "pem.decode – multiple PEM messages in one string",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN ONE-----\nYWJj\n-----END ONE-----\n-----BEGIN TWO-----\nZGVm\n-----END TWO-----\n"
          }
        ],
        "expected": [
          {
            "type": "ONE",
            "procType": null,
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": "abc"
          },
          {
            "type": "TWO",
            "procType": null,
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": "def"
          }
        ],
        "description": "A single input string contains two PEM blocks back‑to‑back. The decoder must return an array with two message objects."
      }
    ]
  },
  {
    "group": "pem.decode – handling of LF vs CRLF line endings",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN LF ONLY-----\nProc-Type: 4,ENCRYPTED\nDEK-Info: DES-CBC,0123\n\nYWJj\n-----END LF ONLY-----\n"
          }
        ],
        "expected": [
          {
            "type": "LF ONLY",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": null,
            "dekInfo": {
              "algorithm": "DES-CBC",
              "parameters": "0123"
            },
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "PEM string uses only LF (`\\n`) line endings. The regular expressions must still match and decode correctly."
      }
    ]
  },
  {
    "group": "pem.decode – no PEM block present",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "Just some random text without PEM delimiters."
          }
        ],
        "expected": "Invalid PEM formatted message.",
        "description": "When the input does not contain any BEGIN/END delimiters, the decoder should throw the generic 'Invalid PEM formatted message.' error."
      }
    ]
  },
  {
    "group": "pem.decode – Proc‑Type non‑ENCRYPTED with DEK‑Info",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN NONENCRYPTED-----\nProc-Type: 4,NONE\nDEK-Info: DES-CBC,01234567\n\nYWJj\n-----END NONENCRYPTED-----\n"
          }
        ],
        "expected": [
          {
            "type": "NONENCRYPTED",
            "procType": {
              "version": "4",
              "type": "NONE"
            },
            "contentDomain": null,
            "dekInfo": {
              "algorithm": "DES-CBC",
              "parameters": "01234567"
            },
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "A Proc‑Type that is not ENCRYPTED but still supplies a DEK‑Info header. The decoder must accept the DEK‑Info and not require it to be omitted."
      }
    ]
  },
  {
    "group": "pem.decode – custom headers after special headers",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN CUSTOM AFTER-----\nProc-Type: 4,ENCRYPTED\nContent-Domain: RFC822\nDEK-Info: DES-CBC,ABCD\nX-Custom: foo, bar\n\nYWJj\n-----END CUSTOM AFTER-----\n"
          }
        ],
        "expected": [
          {
            "type": "CUSTOM AFTER",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": "RFC822",
            "dekInfo": {
              "algorithm": "DES-CBC",
              "parameters": "ABCD"
            },
            "headers": [
              {
                "name": "X-Custom",
                "values": [
                  "foo",
                  "bar"
                ]
              }
            ],
            "body": "abc"
          }
        ],
        "description": "After the mandatory Proc‑Type (and optional Content‑Domain/DEK‑Info) a custom header is present. It should be stored in the `headers` array preserving its name and trimmed values."
      }
    ]
  },
  {
    "group": "pem.decode – multiple custom headers order",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN MULTIHEADERS-----\nProc-Type: 4,NONE\nHeader-One: one\nHeader-Two: two, three\n\nYWJj\n-----END MULTIHEADERS-----\n"
          }
        ],
        "expected": [
          {
            "type": "MULTIHEADERS",
            "procType": {
              "version": "4",
              "type": "NONE"
            },
            "contentDomain": null,
            "dekInfo": null,
            "headers": [
              {
                "name": "Header-One",
                "values": [
                  "one"
                ]
              },
              {
                "name": "Header-Two",
                "values": [
                  "two",
                  "three"
                ]
              }
            ],
            "body": "abc"
          }
        ],
        "description": "Two custom headers follow the Proc‑Type. The decoder must keep the original order of the headers in the `headers` array."
      }
    ]
  },
  {
    "group": "pem.decode – multi‑line base64 body",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN MULTILINE BODY-----\nYWJj\nZGVm\nMTIz\n-----END MULTILINE BODY-----\n"
          }
        ],
        "expected": [
          {
            "type": "MULTILINE BODY",
            "procType": null,
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": "abcdef123"
          }
        ],
        "description": "The PEM body is split across several lines. The decoder must concatenate the lines before base64‑decoding."
      }
    ]
  },
  {
    "group": "pem.decode – leading whitespace before BEGIN delimiter",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "   \n   -----BEGIN SPACED-----\nYWJj\n-----END SPACED-----\n"
          }
        ],
        "expected": [
          {
            "type": "SPACED",
            "procType": null,
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "The PEM string begins with spaces and a blank line. The leading `\\s*` in the regex should allow the block to be recognised."
      }
    ]
  },
  {
    "group": "pem.decode – empty body",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN EMPTY BODY-----\n\n-----END EMPTY BODY-----\n"
          }
        ],
        "expected": [
          {
            "type": "EMPTY BODY",
            "procType": null,
            "contentDomain": null,
            "dekInfo": null,
            "headers": [],
            "body": ""
          }
        ],
        "description": "A PEM block with no base64 data. Decoding an empty string should yield an empty body."
      }
    ]
  },
  {
    "group": "pem.decode – multiple PEM messages with headers",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN ONEHDR-----\nProc-Type: 4,ENCRYPTED\nDEK-Info: DES-CBC,AAA\nX-First: val1\n\nYWJj\n-----END ONEHDR-----\n-----BEGIN TWOHDR-----\nProc-Type: 4,NONE\nX-Second: val2\n\nZGVm\n-----END TWOHDR-----\n"
          }
        ],
        "expected": [
          {
            "type": "ONEHDR",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": null,
            "dekInfo": {
              "algorithm": "DES-CBC",
              "parameters": "AAA"
            },
            "headers": [
              {
                "name": "X-First",
                "values": [
                  "val1"
                ]
              }
            ],
            "body": "abc"
          },
          {
            "type": "TWOHDR",
            "procType": {
              "version": "4",
              "type": "NONE"
            },
            "contentDomain": null,
            "dekInfo": null,
            "headers": [
              {
                "name": "X-Second",
                "values": [
                  "val2"
                ]
              }
            ],
            "body": "def"
          }
        ],
        "description": "Two PEM blocks appear back‑to‑back, each with its own set of headers. The decoder must return an array with both correctly parsed messages."
      }
    ]
  },
  {
    "group": "pem.decode – header value whitespace trimming",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN WHITESPACE-----\nProc-Type:   4 ,   ENCRYPTED   \nContent-Domain:   RFC822   \n\nYWJj\n-----END WHITESPACE-----\n"
          }
        ],
        "expected": [
          {
            "type": "WHITESPACE",
            "procType": {
              "version": "4 ",
              "type": "   ENCRYPTED"
            },
            "contentDomain": "RFC822",
            "dekInfo": null,
            "headers": [],
            "body": "abc"
          }
        ],
        "description": "Header values contain extra spaces before/after commas. node‑forge does not trim them, so the spaces appear in the parsed values."
      }
    ]
  },
  {
    "group": "pem.decode – folded custom header lines",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN FOLDED CUSTOM-----\nProc-Type: 4,ENCRYPTED\r\nX-Custom: part1, part2\r\n  ,part3\r\n\r\nYWJj\r\n-----END FOLDED CUSTOM-----\r\n"
          }
        ],
        "expected": [
          {
            "type": "FOLDED CUSTOM",
            "procType": {
              "version": "4",
              "type": "ENCRYPTED"
            },
            "contentDomain": null,
            "dekInfo": null,
            "headers": [
              {
                "name": "X-Custom",
                "values": [
                  "part1",
                  "part2  ",
                  "part3"
                ]
              }
            ],
            "body": "abc"
          }
        ],
        "description": "A custom header is split across two lines using RFC2822 folding. node‑forge keeps the trailing spaces on the continued line."
      }
    ]
  },
  {
    "group": "pem.decode – Proc-Type with too many sub‑fields",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN TOO MANY SUBFIELDS-----\nProc-Type: 4,ENCRYPTED,EXTRA\r\n\r\nYWJj\n-----END TOO MANY SUBFIELDS-----\n"
          }
        ],
        "expected": "Invalid PEM formatted message. The \"Proc-Type\" header must have two subfields.",
        "description": "The Proc‑Type header contains three comma‑separated values. The decoder must reject the message because exactly two sub‑fields are required."
      }
    ]
  },
  {
    "group": "pem.decode – unsupported PEM type characters (lowercase)",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN test lower-----\nYWJj\n-----END test lower-----\n"
          }
        ],
        "expected": "Invalid PEM formatted message.",
        "description": "The type identifier contains lowercase letters, which do not match the `[A-Z0-9- ]+` pattern. No PEM block is recognized, so the generic error is thrown."
      }
    ]
  },
  {
    "group": "pem.decode – missing END delimiter",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN MISSING END-----\nYWJj\n"
          }
        ],
        "expected": "Invalid PEM formatted message.",
        "description": "The PEM block lacks a matching END line. The regular expression fails to capture a complete message, resulting in the generic error."
      }
    ]
  },
  {
    "group": "pem.decode – mismatched BEGIN/END type",
    "cases": [
      {
        "input": [
          {
            "parameter": "str",
            "value": "-----BEGIN TYPEONE-----\nYWJj\n-----END TYPETWO-----\n"
          }
        ],
        "expected": "Invalid PEM formatted message.",
        "description": "The BEGIN and END type identifiers differ, so the captured group does not match. The decoder throws the generic invalid‑PEM error."
      }
    ]
  }
];

function assertMessageEquals(actual, expected) {
  assert.strictEqual(actual.type, expected.type, 'type mismatch');
  assert.deepStrictEqual(actual.procType, expected.procType, 'procType mismatch');
  assert.strictEqual(actual.contentDomain, expected.contentDomain, 'contentDomain mismatch');
  assert.deepStrictEqual(actual.dekInfo, expected.dekInfo, 'dekInfo mismatch');
  assert.deepStrictEqual(actual.headers, expected.headers, 'headers mismatch');
  assert.strictEqual(actual.body, expected.body, 'body mismatch');
}

describe('pem.decode', function () {
  // Helper to build a PEM string
  function buildPem(type, bodyStr, headers = []) {
    const headerLines = headers.map(h => `${h.name}: ${h.values.join(',')}\r\n`).join('');
    // blank line after headers if any header exists (as encode does)
    const sep = headers.length ? '\r\n' : '';
    const bodyB64 = node_forge.util.encode64(bodyStr);
    return (
      `-----BEGIN ${type}-----\r\n` +
      headerLines +
      sep +
      `${bodyB64}\r\n` +
      `-----END ${type}-----\r\n`
    );
  }

  let simplePem, procPem, multiPem, newReqPem;

  before(function () {
    // 1️⃣ simple PEM without any headers
    simplePem = buildPem('TEST MESSAGE', 'hello world');

    // 2️⃣ PEM with Proc-Type, Content-Domain and DEK-Info headers
    procPem = buildPem(
      'ENCRYPTED MESSAGE',
      'secret data',
      [
        { name: 'Proc-Type', values: ['4', 'ENCRYPTED'] },
        { name: 'Content-Domain', values: ['RFC822'] },
        { name: 'DEK-Info', values: ['DES-CBC', 'A1B2C3D4E5F60708'] }
      ]
    );

    // 3️⃣ Multiple PEM messages concatenated
    multiPem = simplePem + procPem;

    // 4️⃣ NEW CERTIFICATE REQUEST alias case
    newReqPem = buildPem('NEW CERTIFICATE REQUEST', 'reqdata');
  });

  it('should decode a simple PEM without headers', function () {
    const msgs = node_forge.pem.decode(simplePem);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.strictEqual(msg.type, 'TEST MESSAGE');
    assert.strictEqual(msg.body, 'hello world');
    assert.strictEqual(msg.procType, null);
    assert.strictEqual(msg.contentDomain, null);
    assert.strictEqual(msg.dekInfo, null);
    assert.deepStrictEqual(msg.headers, []);
  });

  it('should decode PEM with Proc-Type, Content-Domain and DEK-Info headers', function () {
    const msgs = node_forge.pem.decode(procPem);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.strictEqual(msg.type, 'ENCRYPTED MESSAGE');
    assert.strictEqual(msg.body, 'secret data');

    // Proc-Type
    assert.deepStrictEqual(msg.procType, { version: '4', type: 'ENCRYPTED' });

    // Content-Domain
    assert.strictEqual(msg.contentDomain, 'RFC822');

    // DEK-Info
    assert.deepStrictEqual(msg.dekInfo, {
      algorithm: 'DES-CBC',
      parameters: 'A1B2C3D4E5F60708'
    });

    // No other headers
    assert.deepStrictEqual(msg.headers, []);
  });

  it('should decode multiple PEM messages in a single string', function () {
    const msgs = node_forge.pem.decode(multiPem);
    assert.strictEqual(msgs.length, 2);

    // first message is the simple one
    assert.strictEqual(msgs[0].type, 'TEST MESSAGE');
    assert.strictEqual(msgs[0].body, 'hello world');

    // second message is the encrypted one
    assert.strictEqual(msgs[1].type, 'ENCRYPTED MESSAGE');
    assert.strictEqual(msgs[1].body, 'secret data');
  });

  it('should treat "NEW CERTIFICATE REQUEST" as "CERTIFICATE REQUEST"', function () {
    const msgs = node_forge.pem.decode(newReqPem);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.strictEqual(msg.type, 'CERTIFICATE REQUEST');
    assert.strictEqual(msg.body, 'reqdata');
  });

  it('should throw when the first encapsulated header is not Proc-Type', function () {
    const badPem = buildPem(
      'BAD MESSAGE',
      'data',
      [{ name: 'Content-Domain', values: ['RFC822'] }]
    );
    assert.throws(() => node_forge.pem.decode(badPem), /The first encapsulated header must be "Proc-Type"/);
  });

  // Updated: node-forge does **not** enforce the presence of DEK-Info for ENCRYPTED Proc‑Type.
  it('should handle ENCRYPTED Proc-Type without DEK-Info (no error)', function () {
    const badPem = buildPem(
      'ENCRYPTED MESSAGE',
      'data',
      [{ name: 'Proc-Type', values: ['4', 'ENCRYPTED'] }]
    );
    const msgs = node_forge.pem.decode(badPem);
    assert.strictEqual(msgs.length, 1);
    const msg = msgs[0];
    assert.deepStrictEqual(msg.procType, { version: '4', type: 'ENCRYPTED' });
    assert.strictEqual(msg.dekInfo, null);
    assert.strictEqual(msg.body, 'data');
  });

  it('should throw on completely invalid PEM string', function () {
    const invalid = 'this is not a pem string';
    assert.throws(() => node_forge.pem.decode(invalid), /Invalid PEM formatted message/);
  });

  // Dynamically generate tests from the large testCases array
  testCases.forEach(group => {
    group.cases.forEach(test => {
      it(`${group.group} – ${test.description}`, function () {
        const pemString = test.input[0].value;

        if (Array.isArray(test.expected)) {
          const msgs = node_forge.pem.decode(pemString);
          assert.strictEqual(msgs.length, test.expected.length, 'number of messages');

          msgs.forEach((msg, idx) => {
            const exp = test.expected[idx];
            assertMessageEquals(msg, exp);
          });
        } else {
          // Expect an error – verify that the error message contains the expected text.
          assert.throws(
            () => node_forge.pem.decode(pemString),
            err => {
              assert(err instanceof Error, 'thrown object is not an Error');
              assert.ok(
                err.message.includes(test.expected),
                `error message "${err.message}" does not include expected "${test.expected}"`
              );
              return true;
            }
          );
        }
      });
    });
  });
});
