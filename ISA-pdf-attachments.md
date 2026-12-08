---
title: Distinguish published items without PDF attachments
slug: zotdot-pdf-attachments
principal_stated_goal: "make that the green appears darker if the item is in Zotero BUT there are no pdf attachement to it."
phase: review
progress: 0/4
---
# Distinguish published items without PDF attachments

## Goal
"make that the green appears darker if the item is in Zotero BUT there are no pdf attachement to it."

## Vision
A published library match visibly distinguishes a PDF-bearing item from a metadata-only item without confusing either with a preprint.
Bright green retains its current shade for a confirmed PDF attachment. Dark green means the matched published item has no PDF attachment; a tooltip states that clearly. Light blue remains the preprint state, while ambiguous, absent and unknown matches keep their established meaning. The same rules carry into the subsequent Zotero reader port.

## Out of Scope
- Downloading PDFs, adding or modifying library items, or checking attachment file bytes on disk.
- Treating snapshots, notes, HTML or URL-only links as PDF file attachments.
- Changing preprint color based on PDF availability.

## Claims
- [ ] C1 · Confirmed non-preprint matches with at least one PDF file attachment remain bright green; confirmed matches with no PDF file attachment are dark green with an explicit clickable tooltip. Probe: classification/render tests covering PDFs, linked files, HTML, notes and URL-only links.
- [ ] C2 · PDF availability follows the selected published item, not its preprint twin, citation key, or aggregate child count. Probe: duplicate fixtures with opposite PDF availability and candidate-selection tests.
- [ ] C3 · Adding/removing a PDF attachment refreshes the dot without a manual index rebuild, and an unreadable attachment query never asserts that no PDF exists. Probe: mocked add/remove/error/partial-pagination refresh tests.
- [ ] C4 · The reported article with a metadata-only published library item returns dark green against the live local API. Probe: read-only local API check and browser screenshot after installation.

## Anti-claims
- [ ] A1 · No library writes, PDF downloads or external metadata requests are added. Probe: source/diff review and public guard.
- [ ] A2 · Confirmed preprints remain light blue, uncertain matches amber, absent red, and unknown grey. Probe: existing regression suite plus attachment-state tests.
- [ ] A3 · Attachment refresh remains bounded to matched items or a comparably bounded incremental index path, not a full-library attachment scan on each page/focus. Probe: request-count tests and caller inspection.

## Decisions
- 2026-12-08 · Reader preprint scope approved by Vincent: "yes. But before that, make another fix (that will cary over to zotero too)". This userscript attachment distinction comes first; reader implementation will carry both changes.
- 2026-12-08 · Proposed shades: existing bright green #5ec927; dark green #2f6514. PDF means an attachment record representing a PDF file, not proof that its local file is currently accessible.

## Log
- 2026-12-08 · Read-only local API confirms the reported published article is a journalArticle with zero children; its children endpoint returns an empty array, zero PDFs. Existing userscript's index contains no attachment status, and its per-item liveness check does not inspect children. Draft awaiting review before code changes.
