# Desktop Codex handoff — Adapton Spa

Pick up the existing work in Adapton/adapton-homepage on `draft/spa-pond`. Review the implementation at `011413f` against `origin/gh-pages`, polish it, and verify it locally. Keep changes on the draft branch. The site is still live on the previous version. Leave the PR, merge and deployment for Matthew to request. Before publication, keep this handoff out of the published site.

## Creative direction

Play the automation agency completely straight. Let visitors discover the computer science through spa services. The priority is a real Adapton computation driving the fish, with an explorer that lets readers test what gets recomputed.

All four ideas are already in the draft.

- Both **Book a call** links open an optional consultation about inputs, demand, invariants and proof assistants. Preserve each original mailto subject and the no-JavaScript fallback. The visitor reviews the draft in their own email app.
- The hero has an active ingredients line. The project notice moved beside About Adapton. Preserve its non-endorsement language.
- JSON-LD describes the satire as an interactive LearningResource. Keep the original page title and deadpan first impression.
- **Inspect pond circulation** opens a live demanded computation graph. Maple and Pearl each read a separate clock. The pond forces their pose thunks. Pause releases standing demand. A single frame request works while paused.

## Start here

Serve the repository root with `python3 -m http.server 8000`. Visit [the spa](http://localhost:8000/spa/) and [the status desk](http://localhost:8000/spa/status/). Read `spa/pond.js`, `spa/pond.css`, `spa/index.html`, `spa/consultation.js` and `spa/status/index.html`.

The browser uses a pinned copy of Adapton/adapton-ts in `spa/adapton.js`. Its header records the revision and transformation. Preserve the Apache license. The explorer reads internal engine nodes and traces in a fixed five-node layout. Check that edge endpoints, labels and dirty states match the runtime. Keep inspection read-only and memory bounded. Avoid collecting full frame history or forcing computations to display their state.

## Verify and improve

1. Pause, advance Maple by one second, and check that only Maple and the pond go dirty. Evaluation counts must stay fixed until **Request one frame**. Then Maple and the pond each evaluate once and Pearl is reused. Request another frame without editing and confirm all three are reused. Repeat for Pearl.
2. Inspect the paused preview and SVG arrows on narrow screens and in both themes. Check resize, reduced motion and repeated pause/resume. Verify a single animation loop and that the status desk’s Hazel check switches between zero and two fish on duty.
3. Check keyboard focus, Escape, both booking subjects, encoded form values and the no-script fallback. Do not send email. Check JSON-LD and the existing bonsai demo.
4. Earlier Chromium smoke tests passed on desktop and 360px mobile, including selective reuse and Hazel attendance. The temporary test script was outside the repo. Add reproducible regression coverage where practical. Report any remaining issues and show Matthew the result before publication.
