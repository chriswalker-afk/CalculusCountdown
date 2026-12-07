# Acceptance — 2026-12-08

Application base: 06a0aff29f8511f05ebe64a3a4ea4c11ed1d8bf1. First polished application commit: 4c3a306aed5661bb22ddbf36ec4b30340b2b84a9. GitHub Pages run 47942442563 completed successfully at that exact commit. The following revision improves long worked equations, one-step hints and logarithmic integration labels.

## Mathematics
Local Node 22: 1,903 puzzles replay-verified (including all 270 original cases, 1,632 combinations of course/family/difficulty/card count/challenge/operation set, and an explicit composition route), 21,216 independent sampled operation checks, all seven operators covered. Rational calculations use BigInt intermediates. Numerical sampling is an additional regression check, not proof of unrestricted symbolic equivalence. Restricted settings may fail gracefully. The old v1 URL format is flagged rather than interpreted as a v2 puzzle.

## Browser
Actual local Chromium rendering at 1920×1080, 1366×768, 1024×768, 390×844 and 844×390. Standard puzzle, worked solution, settings and advanced six-card/all-operation worked solution recorded (20 PNGs). Interaction checks passed: projection, hint, progressive/full/hide, history, timer start/pause/reset, settings application and invalid settings, course filtering, six-card and seven-operation display, and no horizontal page overflow. Standard puzzle plus timer fit all three desktop viewports. Mobile layouts and long advanced solutions scroll vertically. The local browser environment blocked normal URL navigation; the harness injected the exact HTML, CSS and scripts and stubbed history URL and clipboard transport. Therefore real-origin navigation/clipboard and independent live HTTP verification require the hosted browser check. The repository's test harness uses an ordinary HTTP server and real browser origin when run outside that restricted environment.

## Deployment
Pages build and deployment for the first polished commit passed. Direct external browsing from the assistant environment was blocked; the acceptance workflow separately checks the live HTTPS application files against the checked-out versions. Review the latest workflow status before claiming final external verification.

## Starting-card levels — 2026-12-08

Base: 2b506d3ef14af5a30543ca7498645da905cdf6e8. Three cumulative levels replace the previous course/family selectors; route length and other teacher settings remain independent. The legacy engine and its version-2 share links remain supported. Composition is default-on in Medium/Hard and disabled in Easy. The new bounded algebra supports exact linear and nonlinear positive-monomial compositions and corresponding differentiation and supported reverse-chain integrals, as well as logarithmic compositions and inverse identities. Domain x>0; no general CAS claims.

Local mathematical regression: all 1,903 legacy puzzles and 21,216 numerical operation checks passed; all 1,164 new-tier puzzles and 11,670 numerical checks passed, including 222 composition routes and 268 nonlinear intermediate steps. Five local Chromium viewport interaction checks and 35 screenshots passed; local layout harness injected assets and simulated URL/clipboard transport because network navigation is restricted. The real-origin CI suite repeats browser interactions and verifies the custom domain's five runtime files independently. Consult the exact-head workflow before declaring CI/deployment accepted.

## Browser MathML assertion correction

Run 47946302367 failed at 1366×768 after passing 1920×1080, when a random Hard deal contained an exponential but no logarithmic card. Local Chromium reproduction at fixed seeds 5 (logarithm) and 15 (exponential) showed that MathML `innerText` reports the rendered italic Unicode e (U+1D452), whereas the actual MathML `mi` element has source `textContent` e. The application and mathematical engine are unchanged. The browser suite now checks visible MathML identifiers, rejects identifiers outside the selected level, retains random level-switch checks, and deterministically exercises sine, cosine, exponential and logarithmic cards at every viewport. It retains the original 35 screenshot states and adds cosine/logarithm evidence (45 states total). Both existing mathematics suites and five-file custom-domain HTTPS byte comparisons remain intact. Check the resulting exact-head workflow for final acceptance.
