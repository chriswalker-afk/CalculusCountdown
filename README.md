# Calculus Countdown

A projection-first, static classroom puzzle generator inspired by NRICH Calculus Countdown. No accounts, backend or external dependencies.

Open index.html via a static HTTP server. For GitHub Pages, choose Settings → Pages → Deploy from a branch → main / (root).

## Rules
Consume each starting card once; results may be used as new cards. Every generated route contains calculus. Integration uses C=0. Use x>0 as a common domain. The exact engine supports finite sums of rational-coefficient powers, exponentials, single trigonometric factors and powers of ln x, plus restricted compositions. It is not a general CAS. AS mode deliberately restricts functions to algebraic powers.

Difficulty is based on constructive route length and an exhaustive supported-algebra shortcut search up to two moves; it is not a guarantee of global optimality. All-card mode may require longer routes. Every generated puzzle is replay-validated. Minimum-moves mode invites students to beat the displayed route.

Teacher controls: function focus, difficulty, number of cards, operations, challenge mode, hint, stepwise/full solution, timer, history, shareable seed URL, projection and fullscreen.

## Validation
Run node test.cjs. Initial engine checks covered 270 generated puzzles and exact derivative/antiderivative examples. Browser and projector acceptance remains to be completed.
