---
target: the home page (novo/)
total_score: 22
max_score: 28
na_heuristics: 7,9,10
p0_count: 0
p1_count: 1
target_identity: "file:/home/user/G_inkai/novo/index.html"
target_fingerprint: "sha256:c5586f6850a2614d33a4d14da43f12d50206d055316fa401c7533386af66ebea"
target_path: /home/user/G_inkai/novo/index.html
timestamp: 2026-12-27T13-02-25Z
slug: novo-index-html
closed: true
---
⚠️ DEGRADED: single-context (CLAUDE.md: no agents unless Frede asks; design review done first, detector after)

Target: novo/index.html, the home page. PT, 1440x900 and five phone sizes.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | the chosen frame and "1 / 6" |
| 2 | Match System / Real World | 3 | |
| 3 | User Control and Freedom | 4 | |
| 4 | Consistency and Standards | 3 | on phones the picture follows no margin |
| 5 | Error Prevention | 3 | |
| 6 | Recognition Rather Than Recall | 3 | the six frames sit under the bottom bar |
| 7 | Flexibility and Efficiency | n/a | portfolio |
| 8 | Aesthetic and Minimalist Design | 3 | |
| 9 | Error Recovery | n/a | no errors to make |
| 10 | Help and Documentation | n/a | portfolio |
| **Total** | | **22/28** | **Good** |

Design specificity: authored. The mat with one whole piece is the site's own idea. Detector (rendered page): 0 findings.

Priority issues
- [P1] On a real iPhone the art is a thumbnail: with Safari's bars (390x664) the picture is 200px wide, half the screen, floating in the middle. Fix: the width of the column. (adapt)
- [P3] A slice of the first frame's lime outline shows above the bottom bar. (adapt)

Not raised again, decided by Frede on 1 Nov 2026: the intro says only the name and what he does.
