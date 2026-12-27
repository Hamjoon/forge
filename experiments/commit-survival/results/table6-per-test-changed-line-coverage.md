# Table 6. Per-test changed-line coverage

Methods are the group's methods passing at t. A pair is one test method at one evaluated commit with at least one executable changed line, where the method ran (passing or failing). A pair touches when the method executes at least one of that commit's changed lines.

| Group | Union covered / executable | Pairs | Pairs touching | Mean coverage, all pairs | Mean coverage, touching pairs | Best single test, mean over commits | Methods with pairs, none touching | Methods without a pair |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Dev | 460 / 1042 (44.15%) | 45640 | 2983 (6.5%) | 4.29% | 65.62% | 55.91% | 369 / 815 | 0 / 815 |
| Ouédraogo | 473 / 1042 (45.39%) | 71512 | 958 (1.3%) | 0.89% | 66.53% | 55.51% | 914 / 1277 | 0 / 1277 |
| KTester | 539 / 1042 (51.73%) | 192696 | 3920 (2.0%) | 1.18% | 57.95% | 55.16% | 2006 / 3441 | 0 / 3441 |
| TestPilot | 509 / 1042 (48.85%) | 47432 | 1428 (3.0%) | 1.93% | 64.12% | 48.11% | 501 / 847 | 0 / 847 |

The union is line-weighted over all commits. The per-test means are pair-weighted. A method without a pair was not observed at any commit with executable changed lines (its group's coverage was unavailable there, or the method did not run): whether it touches changed lines is unknown.
