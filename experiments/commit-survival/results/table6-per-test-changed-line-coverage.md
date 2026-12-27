# Table 6. Per-test changed-line coverage

A pair is one test method at one evaluated commit with at least one executable changed line, where the method ran (passing or failing). A pair touches when the method executes at least one of that commit's changed lines.

| Group | Union covered / executable | Pairs | Pairs touching | Mean coverage, all pairs | Mean coverage, touching pairs | Best single test, mean over commits | Methods with pairs, none touching | Methods without a pair |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Dev | 460 / 1042 (44.15%) | 45640 | 2983 (6.5%) | 4.29% | 65.62% | 55.91% | 369 / 815 | 0 / 815 |
| Ouédraogo | 501 / 1042 (48.08%) | 149912 | 1838 (1.2%) | 0.82% | 67.07% | 57.71% | 2048 / 3339 | 662 / 3339 |
| KTester | 521 / 1042 (50.00%) | 211680 | 3476 (1.6%) | 0.93% | 56.56% | 45.16% | 2405 / 3791 | 11 / 3791 |
| TestPilot | 529 / 1042 (50.77%) | 124036 | 3307 (2.7%) | 1.78% | 66.80% | 55.58% | 1490 / 2243 | 28 / 2243 |

The union is line-weighted over all commits. The per-test means are pair-weighted. A method without a pair was not observed at any commit with executable changed lines (its group's coverage was unavailable there, or the method did not run): whether it touches changed lines is unknown.
