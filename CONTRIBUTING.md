# Contributing

## Design principles

- **The browser scrolls, the library rearranges.** Scrolling and its animation belong to native scroll and scroll-snap. There is no JavaScript animation loop; the library's only job is moving items around.
- **Headless.** Markup and styles are the user's. The library provides behavior only.
- **A pure core.** State transitions (`src/loop-state.ts`) are kept separate from DOM work (`src/index.ts`), so the core stays a pure computation that unit tests can cover.
- **Pure functions where possible.** State transitions and calculations are written as pure functions (`src/loop-state.ts`, `src/loop-plan.ts`, `src/scroll-left.ts`). Side effects such as DOM access are confined to the adapter layer in `src/index.ts`.
- **A narrow scope, kept narrow.** The library does one thing: looping horizontal scroll over items of the same width. What falls outside that use case is left to the user, or to another library. Requests that would widen the scope are treated with care, however reasonable they sound; generality is not a goal.
- **Accessibility by default, not as an add-on.** Off-screen items are `inert`, autoplay waits for hover, touch, focus, a hidden page, and reduced motion, items are never rearranged while one of them has focus, and reduced motion is followed for programmatic scrolling too.
- **Small is a design constraint.** See the size budget below.

## Size budget

- The distributed JavaScript (`dist/index.js`) stays at or under **2.0 kB minified and gzipped**. Build and measure on every change.
- If a change goes over, absorb it on the build side first: minifier settings and comparisons, and property mangling for internal-only keys. Public API keys (option names, and `count` / `current` in the state) are never mangled.
- Write code that minifies well: put repeated shapes in loops or shared helpers, express conversions as arithmetic rather than branches, and avoid dynamic property access.
- Do not shorten names by hand to save bytes. That is the minifier's job; readability wins.
