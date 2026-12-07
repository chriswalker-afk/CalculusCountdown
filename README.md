# Calculus Countdown

A projection-first, static classroom puzzle generator inspired by NRICH Calculus Countdown. No accounts, backend or runtime dependencies.

Live site: https://chriswalker-afk.github.io/CalculusCountdown/

## Rules
Consume each input card once; each new result becomes a new card. Use at least one calculus operation. Integration uses C=0 and the common domain x>0. The exact engine uses BigInt intermediates for rational arithmetic and supports finite sums of rational-coefficient powers, exponentials, single trigonometric factors and powers of ln x, plus restricted compositions. It is not a general CAS. AS mode restricts functions to algebraic powers. Function focus guarantees a relevant calculus step, not that every intermediate is of that type.

Difficulty uses constructive route length and supported-algebra shortcut checks up to two moves; it is not a guarantee of global optimality. All-card mode may require longer routes and requires multiplication, addition or subtraction. Some especially restrictive selections can be unsatisfiable. Every displayed puzzle is replay-validated. Minimum-moves mode invites students to beat the displayed route. Version-2 share URLs reproduce the revised generator; version-1 links are flagged as old rather than silently generating a different puzzle.

## Running and testing
Serve the root directory with a static HTTP server, for example `python -m http.server 8000`. Run `node test.cjs` for exact replay, seed determinism, supported-algebra shortcut checks and independent numerical cross-checks of all seven operations. Browser testing: `python tests/browser.py` after installing Python Playwright and Chromium. Screenshots are written to screenshots/.

GitHub Pages is configured for this repository. See docs/ACCEPTANCE.md for the acceptance record.
