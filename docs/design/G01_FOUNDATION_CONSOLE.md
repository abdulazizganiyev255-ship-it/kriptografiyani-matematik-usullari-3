# G01 — Foundation and input console
Mode: Design Enhancement. Baseline adf0c003ed8c48254658100d7e9efb83aa001a80.
Both supplied HTML references are byte-identical (157570 bytes, SHA-256 c221dfad78748ec94c57140ad1f6f34887699212087044aada098992999f2366).
Reference extraction: dual grid and atmospheric wash; specular glass navigation; two-column console; tactile stepper, slider and preset states.
External principle references: https://developer.apple.com/design/human-interface-guidelines/materials and https://developer.apple.com/design/human-interface-guidelines/sliders (web CSS adaptation, not native Liquid Glass).
Component passports:
- PG-F01 atmosphere: visually quiet paper/grid; no content occlusion; contrast preference fallback.
- PG-N01 navigation: preserve routing, readable glass rail, API state, mobile drawer.
- PG-I01 console: candidate input and telemetry, two columns desktop / stacked mobile, visible primary action; no duplicated heading.
- PG-I02 rounds: integer 1–64, synchronized slider and input, keyboard, 44px stepper.
- PG-I03 presets: selected state, no auto-submit, retain examples.
Gate: existing unit/type/build checks; 360/390/768/1280/1440 screenshot, zero unexpected overflow, primary action within viewport, axe initial state, preset and slider synchronization, real check 561 with both algorithms.
No new packages. Existing Playwright/axe audit runner. Backend unchanged. Other UI sections deferred. No production merge in this mission.
