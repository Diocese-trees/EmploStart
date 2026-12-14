---
name: motion-and-interaction-qa
description: >-
  Use when implementing, refining, or verifying UI animations, transitions,
  scroll/hover states, and interactive feedback so motion improves usability
  and actually renders cleanly.
---

# Motion & Interaction QA

## Use this skill when
- Building or improving UI animations, transitions, micro-interactions, modals, drawers, or feed updates.
- Debugging janky, clipped, or non-firing animations across desktop and mobile.

## Do not use this skill when
- Working purely on backend APIs, database schemas, or CLI utilities.

## Core Principles
1. **Purpose over decoration**: Animate to clarify state changes, spatial continuity, or feedback (<100ms response to user input)—never to slow down navigation.
2. **GPU-friendly properties**: Prefer `transform` and `opacity` over animating `width`, `height`, `top`, `left`, or `box-shadow`.
3. **Reduced-motion compliance**: Respect `prefers-reduced-motion: reduce` by replacing large spatial translations with instant or subtle opacity transitions—never hide essential content or strip control feedback.

## Mandatory Render-and-Inspect Loop
Research benchmarks (*WebVR*) show Interaction & Motion is the single weakest area for AI-generated web code. **Never** judge an animation from source code alone:
1. Open the built page in a real browser (or headless Playwright capture).
2. Trigger hover, focus, click, drawer/modal open-close, and scroll states.
3. Inspect captured frames/screenshots at start, midpoint, and settled states per [motion-verification-loop.md](references/motion-verification-loop.md).
