# Motion & Interaction Verification Loop

## 1. Timing & Easing Floor
- **Micro-feedback** (button press, toggle, hover): `100ms–150ms`, ease-out.
- **State & container transitions** (drawers, tabs, modals, accordions): `180ms–260ms`, smooth deceleration (`cubic-bezier(0.22, 1, 0.36, 1)` or equivalent).
- **Exit transitions**: Slightly faster than enter transitions (~75–85% of enter duration).
- Never block user input while an exit or entrance animation finishes.

## 2. Browser Frame-Check Checklist
- [ ] **Mid-transition check**: No clipped overflow, z-index pop-in, or text reflow jump mid-animation.
- [ ] **Interruptibility**: Rapidly toggling open/close or switching tabs does not leave stuck states or orphaned overlays.
- [ ] **Focus & scroll**: Opening/closing animated panels preserves logical keyboard focus and does not jump page scroll unexpectedly.
- [ ] **Reduced motion**: Enabling `prefers-reduced-motion: reduce` in browser DevTools/Playwright keeps all interactive states functional and visible.
