---
title: Distinguish published items without PDF attachments
slug: zotdot-pdf-attachments
principal_stated_goal: "make that the green appears darker if the item is in Zotero BUT there are no pdf attachement to it."
phase: complete
progress: 4/4
---
# Distinguish published items without PDF attachments

## Goal
"make that the green appears darker if the item is in Zotero BUT there are no pdf attachement to it."

## Vision
A published library match visibly distinguishes a PDF-bearing item from a metadata-only item without confusing either with a preprint.
Bright green retains its current shade for a confirmed PDF attachment. Orange means the matched published item has no PDF attachment; a tooltip states that clearly. Light blue remains the preprint state, while ambiguous, absent and unknown matches keep their established meaning. The same rules carry into the subsequent Zotero reader port.

## Out of Scope
- Downloading PDFs, adding or modifying library items, or checking attachment file bytes on disk.
- Treating snapshots, notes, HTML or URL-only links as PDF file attachments.
- Changing preprint color based on PDF availability.

## Claims
- C1 · [SUPERSEDED by C5 — Vincent requested orange instead of dark green] Confirmed non-preprint matches with at least one PDF file attachment remain bright green; confirmed matches with no PDF file attachment are dark green with an explicit clickable tooltip. Probe: classification/render tests covering PDFs, linked files, HTML, notes and URL-only links. Evidence: `bun test`, 39 pass / 149 assertions, checks bright/dark/unknown rendered states, explicit tooltips and item click links; imported/linked PDF files accepted, URL-only and non-PDF children excluded.
- [x] C2 · PDF availability follows the selected published item, not its preprint twin, citation key, or aggregate child count. Probe: duplicate fixtures with opposite PDF availability and candidate-selection tests. Evidence: tests keep published item selected over preprint and request its own children, never the twin's. Existing both-order candidate fixtures remain green-membership hits before attachment resolution.
- [x] C3 · Adding/removing a PDF attachment refreshes the dot without a manual index rebuild, and an unreadable attachment query never asserts that no PDF exists. Probe: mocked add/remove/error/partial-pagination refresh tests. Evidence: no-PDF→PDF→no-PDF→query-error yields dark→bright→dark→unknown; no-op/error membership refresh still rescans; later child pages inspected, truncated responses remain unknown.
- C4 · [SUPERSEDED by C6 — Vincent requested orange instead of dark green] The reported article with a metadata-only published library item returns dark green against the live local API. Probe: read-only local API check and browser screenshot after installation. Evidence: Vincent: "yes that worked" with a screenshot read in-session showing the dark-green dot, before requesting orange.
- [x] C5 · Confirmed published matches with PDF attachments are green and those without are orange with the same explicit clickable tooltip. Probe: classification/render tests including the no-pdf CSS rule. Evidence: `bun test` 39 tests pass, 149 assertions; CSS regression asserts orange #f97116 specifically on no-pdf.
- [x] C6 · The installed userscript shows orange on the reported metadata-only article. Probe: browser screenshot after update installation. Evidence: Vincent confirmed "ok that works now" after installing 0.8.21 and reloading; earlier live DOM proved the stale installed dark-green CSS, while released code was independently verified orange. Final visible result confirmed by Vincent rather than an additional screenshot.

## Anti-claims
- [x] A1 · No library writes, PDF downloads or external metadata requests are added. Probe: source/diff review and public guard. Evidence: source/diff read, all network calls remain GET to loopback; public guard exits 0 over new history/tree; no library edits or downloads performed.
- [x] A2 · Confirmed preprints remain light blue, uncertain matches amber, absent red, and unknown grey. Probe: existing regression suite plus attachment-state tests. Evidence: 39 tests pass, preprint/amber/miss/unknown unchanged and never trigger children requests.
- [x] A3 · Attachment refresh remains bounded to matched items or a comparably bounded incremental index path, not a full-library attachment scan on each page/focus. Probe: request-count tests and caller inspection. Evidence: eight concurrent dots produce one liveness plus one children request; warm rescans add zero requests; TTL checks only selected published keys, pagination capped at 20 pages.

## Decisions
- 2026-12-08 · **Color revision (Vincent):** "yes that worked." / "however I changed my mind: can you please make the dot orange". Orange #f97116 supersedes dark green for no-PDF matches. Existing uncertain-title orange remains unchanged; tooltips distinguish these meanings. Carries into reader port.
- 2026-12-08 · **Approved (Vincent):** "approved". Userscript PDF distinction before the already-approved reader port; read-only per-matched-item checks, no file-byte validation.
- 2026-12-08 · Reader preprint scope approved by Vincent: "yes. But before that, make another fix (that will cary over to zotero too)". This userscript attachment distinction comes first; reader implementation will carry both changes.
- 2026-12-08 · Proposed shades: existing bright green #5ec927; dark green #2f6514. PDF means an attachment record representing a PDF file, not proof that its local file is currently accessible.

## Log
- 2026-12-08 · Vincent confirmed orange: "ok that works now". Userscript stage complete. The initial persistent dark green was reproduced on a fresh article tab through Interceptor computed style; public raw files were already 0.8.21/orange. A fresh commit-pinned installer resolved the stale running version. Older installer-tab closure was refused by browser ownership/timeout checks; no claim that those tabs were closed. Reader port starts next with all approved color rules.
- 2026-12-08 · Read Vincent's screenshot confirming the 0.8.20 dark-green no-PDF dot. Applied requested orange lamp styling in 0.8.21; matching/attachment logic unchanged. README explains shared orange with uncertain-title state. Color-specific regression updated; browser installation confirmation remains open.
- 2026-12-08 · Released 0.8.20, commit 2256b5d. Forgejo and public GitHub main independently verified at that SHA. EXOM fast-forwarded; GitHub push succeeded via EXOM pseudo-TTY with GPG_TTY set, no credentials handled. Interceptor gate passed; commit-pinned raw URL opened Violentmonkey installer (tab 253442189). Cross-extension automation refused as expected; installation and screenshot await Vincent. No temporary server started for this update.
- 2026-12-08 · Built 0.8.20: published-dot render state resolves to bright/dark/grey from a session-local, 15-second per-key children check. Membership decide rules and persistent index schema unchanged. Grey tooltip explicitly says membership known but attachment status unknown. Async paint-version guard prevents stale checks repainting changed verdicts.
- 2026-12-08 · Read-only EXOM probe with updated source: reported published item attachment status `absent`, renderState `no-pdf`; sampled genuine PDF attachment is imported_url/application/pdf and its parent's status is `present`. Full `bun test`: 39 pass, 149 assertions.
- 2026-12-08 · Fresh Pi review zotdot-pdf-review in DEV/OPS (t1n0): no confirmed bugs, 39 tests pass; mocked C1–C3 supported, C4 live-browser check remains with parent. Actual API pagination not independently exercised. TTL/poll timing can take roughly 30 seconds, not a strict 15-second update guarantee. Child closed after report review; second-vendor audit not run because parent is Codex.
- 2026-12-08 · Read-only local API confirms the reported published article is a journalArticle with zero children; its children endpoint returns an empty array, zero PDFs. Existing userscript's index contains no attachment status, and its per-item liveness check does not inspect children. Draft awaiting review before code changes.
