# Table 5. Test outcomes

Always pass: passes at every evaluated commit. Recovered: did not pass at one or more evaluated commits and passes at the last one. Broken at end: does not pass at the last evaluated commit, split by its state there. Broken commits: evaluated commits where a method did not pass, over methods with at least one.

| Group | Methods | Always pass | Recovered | Broken at end | Compile failure | Run failure | Absent | Broken commits: median | min | max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Dev | 815 | 810 (99.4%) | 0 (0.0%) | 5 (0.6%) | 0 | 5 | 0 | 67 | 67 | 67 |
| Ouédraogo | 3339 | 1273 (38.1%) | 5 (0.1%) | 2061 (61.7%) | 647 | 1414 | 0 | 75 | 4 | 75 |
| KTester | 3791 | 3293 (86.9%) | 17 (0.4%) | 481 (12.7%) | 11 | 470 | 0 | 75 | 2 | 75 |
| TestPilot | 2243 | 842 (37.5%) | 6 (0.3%) | 1395 (62.2%) | 28 | 1367 | 0 | 75 | 6 | 75 |
