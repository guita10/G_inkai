---
target: the commissions page and its form (novo/)
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/G_inkai/novo/comissoes.html"
target_fingerprint: "sha256:2bdceee139ab0f065e544ddb432c5ebd4d4ccab3f2a78d825ad228ef12676781"
target_path: /home/user/G_inkai/novo/comissoes.html
timestamp: 2026-12-27T13-02-25Z
slug: novo-comissoes-html
closed: true
---
⚠️ DEGRADED: single-context (CLAUDE.md: no agents unless Frede asks; design review done first, detector after)

Target: comissoes.html + pedido.html, the path from visitor to client. PT and EN, 390 and 1440px, both themes, empty, error, failed and sent states.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | sending, failed and sent are all said |
| 2 | Match System / Real World | 3 | "character sheet" is never shown |
| 3 | User Control and Freedom | 2 | a reload or a tap on another tab erases the form |
| 4 | Consistency and Standards | 3 | the option chips have a much fainter outline than the fields |
| 5 | Error Prevention | 2 | a mistyped but valid email goes unnoticed: the client never hears back |
| 6 | Recognition Rather Than Recall | 2 | four formats described in words only |
| 7 | Flexibility and Efficiency | 2 | the format is not carried into the form |
| 8 | Aesthetic and Minimalist Design | 4 | |
| 9 | Error Recovery | 3 | a failed request opens an email with the answers in it |
| 10 | Help and Documentation | 3 | |
| **Total** | | **27/40** | **Acceptable** |

Design specificity: authored. The Survival of Kings line-up is exactly what a commission buys.
Detector (rendered pages): 1 finding, h1 followed by h3 on comissoes.html. pedido.html clean. No live overlay (headless).

Priority issues
- [P1] The form loses everything on reload or when leaving the page. Fix: keep the draft in the tab until it is sent. (harden)
- [P1] The confirmation does not show the address the reply goes to. Fix: show it. (clarify)
- [P1] No picture shows what each format is. Needs Frede: one of his own pieces per format. (shape)
- [P2] Option chips: a hairline outline (13%) beside fields with a clear one. (polish)
- [P3] h1 then h3; the sent state keeps the "Ask about a commission" title over "Request sent". (polish)

Personas: Casey (phone) loses the draft when interrupted. Jordan (first commission) cannot tell a bust from a half body by sight.
