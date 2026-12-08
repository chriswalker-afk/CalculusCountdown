# Calculus Countdown

Projection-first classroom puzzle generator inspired by NRICH Calculus Countdown. No accounts, backend or runtime dependencies.

Live site: https://calculuscountdown.mrwalkermaths.com/

## Classroom use

Choose a starting-card level directly above the puzzle:

- **Easy:** powers of x (including coefficients, constants and negative/fractional powers).
- **Medium:** Easy cards plus sin x and cos x. Every deal contains a trigonometric card.
- **Hard:** Medium cards plus e^x and ln x. Every deal contains an exponential or logarithmic card.

Composition is enabled by default for Medium and Hard. Select an outer and inner card in your working: f(g(x)) is ordered. The worked solutions include nonlinear monomial compositions (e.g. sin(x^3), e^(x^2)), linear arguments, supported logarithmic/inverse compositions and the corresponding chain/reverse-chain rules. Not every puzzle requires composition. Easy excludes composition and trig/exp/log intermediate results; Medium excludes exp/log intermediate results.

Teacher settings separately control route length, starting card count, challenge mode and permitted operations. The default level is Easy. Consume each input card once; each result becomes a new card. Use at least one calculus operation. Work on x>0 and take C=0.

The engine constructs and replay-validates every puzzle, uses exact rational arithmetic and supports a bounded algebra rather than arbitrary CAS expressions. It rejects unsupported integrals, compositions, and out-of-range expressions. Difficulty uses route length and shortcut checks up to two moves, not a proof of the global minimum. All-card routes may be longer; some restrictive settings cannot generate a puzzle.

## Studio board

The projection-first visual design draws inspiration from the classic television numbers board: a single blue cabinet, a dynamically sized framed target display, recessed function tiles, a compact operation rail and a subordinate teacher console. Revealed solutions use a pale graph-paper working board with separately typeset mathematical steps. The interface is entirely original HTML/CSS/MathML; it uses no television artwork or external runtime dependencies. The three desktop projection sizes keep the standard board and teacher controls in view; mobile and longer solutions scroll vertically.

## Optional countdown clock

The clock is hidden by default. Select **Show timer** to display a large countdown and progress bar. Choose 30 seconds or 1, 2, 3, 4, 5, 10 or 15 minutes (default 2 minutes). Start, pause, resume, reset or restart the countdown at any time. The final ten seconds use a warning colour; expiry shows "Time’s up!" without revealing the solution or playing sound. A new puzzle, history navigation or duration change resets the countdown without starting it. Hiding the clock also stops and resets it; the chosen duration is retained while the page remains open.

## Puzzle navigation

**New puzzle** always makes a fresh random draw using the currently displayed puzzle's settings, even after using Previous. It avoids repeating the same target and unordered starting-card set during the current page session, with up to twelve attempts to find a fresh deal. **Previous** steps back through the viewing history, restoring the exact puzzle, settings and share URL. Starting a fresh draw after going back discards the abandoned forward branch but retains the seen-deal record. Navigation resets the timer and hides any revealed working. Reloading a shared link starts a new viewing history.

## Shared puzzles

New puzzles use version-3 seed URLs. Version-2 URLs still replay through the unchanged legacy engine. New puzzles generated from an archived puzzle use the corresponding current level.

## Running and testing

Serve the root directory with a static HTTP server, e.g. `python -m http.server 8000`. Run `node test.cjs` and `node test-levels.cjs` for legacy and new-level mathematics tests. Run `python tests/browser.py` after installing Playwright and Chromium. GitHub Actions exercises all five viewports, archives screenshots and verifies all five HTTPS runtime files against the committed source.

See docs/ACCEPTANCE.md for the acceptance record.
