# G10 — final frontend release gate

## Immutable candidate
G09.1 product baseline: debdc6f56dd44102bd0ddf14b15a0fca97b8046e. Extended acceptance run 47808102705: 4/4 cases, 31/31 unit tests and production build pass. G07.5 prior full audit 47805283136 and G08 cross-browser audit 47806190503 passed on earlier product code. G09.1 CSS refinement requires revalidation of the entire frontend at the same final commit.

## Automated release gate
Three existing workflows run on audit/g10-final-frontend: Editorial frontend verification (five standard viewports, 20 API/UI scenarios, Lighthouse original thresholds); Cross-browser release acceptance (Chromium, Firefox, WebKit); Extended accessibility acceptance (320px, desktop focus/scroll placement, drawer trap, evidence keyboard scroll). Require all five jobs successful on the same SHA. Preserve all assertions and evidence. No product source, dependency or mathematical API changes in G10.

## Manual release checklist (not yet executed)
- [ ] Physical Android/Chrome: initial CTA, 561 verdict, 2048 digit disclosure, touch targets and export.
- [ ] Physical iOS/Safari: same flows, touch scrolling and drawer, native download/share behavior.
- [ ] Screen reader: NVDA/Firefox or equivalent desktop, VoiceOver/Safari on iOS; navigation, labels, status announcements, math and disclosures.
- [ ] 200% zoom and 400% reflow on real desktop browser; readable focus and no lost content.
- [ ] Independent visual reviewer: reference fidelity, typography, spacing, hierarchy, interaction, mobile compositional quality. Record evidence and findings; no arbitrary S+ score.
- [ ] Owner explicitly approves production promotion after reviewing candidate and rollback target.

## Scope and release safety
Existing small-prime prefilter behavior remains intentional and unchanged; adding an algorithm-execution mode is a separate functional request, not this frontend closure. Linux headless engine results are not physical-device certification. Lighthouse is synthetic, local compressed build. No deployment to production, merge, or final S+ claim before the outstanding manual checks and owner approval. Prior main commit adf0c003ed8c48254658100d7e9efb83aa001a80 remains rollback reference, subject to re-verification at release.
