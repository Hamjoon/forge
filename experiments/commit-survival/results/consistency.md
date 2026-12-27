# Consistency checks

```json
{
  "transition_identity": true,
  "alive_within_denominator": true,
  "never_failed_at_most_alive": true,
  "never_failed_nonincreasing": true,
  "index_zero_from_anchor": true,
  "raw_records": 444,
  "expected_raw_records": 444,
  "raw_count_matches": true,
  "missing_records": [],
  "build_fail_indices": [],
  "measured_raw_records": 444,
  "derived_raw_records": 0,
  "expected_measured_raw_records": 444,
  "expected_derived_raw_records": 0,
  "skipped_indices": [
    2,
    4,
    5,
    6,
    9,
    10,
    11,
    12,
    13,
    14,
    15,
    16,
    23,
    25,
    26,
    27,
    30,
    31,
    50,
    51,
    54,
    56,
    59,
    60,
    61,
    62,
    64,
    70,
    73,
    79,
    81,
    82,
    84,
    85,
    87,
    90
  ]
}
```

Coverage: identical executable line sets across all 4 groups at 69 indices. Required indices: 69. Missing measurements: 0 (enumerated in coverage-consistency.json).

## Four-group checks

| Check | Dev | Ouédraogo | KTester | TestPilot |
|---|---:|---:|---:|---:|
| Fixed denominator | 815 | 3339 | 3993 | 2243 |
| Passing at the last index | 810 | 1278 | 3425 | 848 |
| Survival records | 110 | 110 | 110 | 110 |
| Coverage records | 69 | 69 | 69 | 69 |
| Matching executable universes | 69 | 69 | 69 | 69 |
