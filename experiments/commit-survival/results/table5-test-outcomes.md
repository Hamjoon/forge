# Table 5. Test outcomes

Methods are the group's methods passing at t. Always pass: passes at every evaluated commit. Recovered: did not pass at one or more evaluated commits and passes at the last one. Broken at end: does not pass at the last evaluated commit, split by its state there. Broken commits: evaluated commits where a method did not pass, over methods with at least one.

| Group | Methods | Always pass | Recovered | Broken at end | Compile failure | Run failure | Absent | Broken commits: median | min | max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Dev | 815 | 810 (99.4%) | 0 (0.0%) | 5 (0.6%) | 0 | 5 | 0 | 67 | 67 | 67 |
| Ouédraogo | 1277 | 1273 (99.7%) | 2 (0.2%) | 2 (0.2%) | 0 | 2 | 0 | 6.5 | 4 | 19 |
| KTester | 3441 | 3403 (98.9%) | 13 (0.4%) | 25 (0.7%) | 0 | 25 | 0 | 25 | 3 | 57 |
| TestPilot | 847 | 842 (99.4%) | 3 (0.4%) | 2 (0.2%) | 0 | 2 | 0 | 25 | 7 | 48 |
