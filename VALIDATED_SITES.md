# Validated sites

Sites where zotdot has been **confirmed on a live page** to place a correct dot.
This list is curated by hand: a site earns a row only after it has actually been
checked in the browser — not merely because the code carries an adapter for it.
It is **not exhaustive** and keeps growing; the roadmap at the bottom lists the
surfaces already on the shortlist.

**Verified** is the date the site was last checked. The two sections split
**article pages** (one dot on the title) from **search / results pages** (one dot
per result row).

## Article pages

| Site | Example URL | Verified | Notes |
|------|-------------|----------|-------|
| APA PsycNet | https://psycnet.apa.org/fulltext/2025-44166-001.html | 2026-12-10 | SPA, no citation meta; title from `main h1`, DOI from the citation text, record and full-text pages (v0.8.22) |
| Annual Reviews | https://www.annualreviews.org | 2026-08-18 | |
| arXiv | https://arxiv.org/abs/2505.03308 | 2026-08-18 | dot on the paper title (v0.8.3) |
| BioRxiv | https://www.biorxiv.org | 2026-08-18 | |
| BMJ Journals | https://neurologyopen.bmj.com | 2026-08-18 | |
| Brain Stimulation | https://www.brainstimjrnl.com | 2026-08-18 | |
| Cell Press | https://www.cell.com | 2026-08-18 | |
| eNeuro | https://www.eneuro.org | 2026-08-18 | |
| Frontiers | https://www.frontiersin.org | 2026-08-18 | |
| Google Scholar — citation view | https://scholar.google.com/citations?view_op=view_citation | 2026-10-02 | no DOI on the page; matched by title (v0.8.14) |
| HAL | https://hal.science/hal-05650868v1 | 2026-10-02 | title is an h2; dot found via citation_title (v0.8.15) |
| IEEE Xplore | https://ieeexplore.ieee.org/abstract/document/6797525 | 2026-08-18 | DOI read from inline metadata (v0.8.4) |
| IOP Science | https://iopscience.iop.org | 2026-08-18 | |
| MDPI | https://www.mdpi.com | 2026-08-18 | |
| Nature | https://www.nature.com | 2026-08-18 | |
| Oxford Academic | https://academic.oup.com | 2026-08-18 | |
| PLOS | https://journals.plos.org | 2026-08-18 | |
| PubMed Central | https://pmc.ncbi.nlm.nih.gov | 2026-08-18 | |
| Science | https://www.science.org | 2026-08-18 | |
| Springer Nature Link | https://link.springer.com | 2026-08-18 | |
| Web of Science | https://www.webofscience.com/wos/woscc/full-record/WOS:001678539100035 | 2026-12-10 | SPA, no citation meta; DOI read from the title card text (v0.8.22) |
| Wiley Online Library | https://onlinelibrary.wiley.com | 2026-08-18 | |

## Search / results pages

| Site | Example URL | Verified | Notes |
|------|-------------|----------|-------|
| Google Scholar | https://scholar.google.ca/scholar?q=hyperscanning | 2026-08-18 | one dot per result row |
| Google Scholar Labs | https://scholar.google.com/scholar_labs/search | 2026-10-02 | one dot per result row (v0.8.13) |
| Google Scholar — profile | https://scholar.google.com/citations?user=fW9e_UEAAAAJ | 2026-10-02 | one dot per publication row |
| HAL search | https://hal.science/search/index/?q=trns | 2026-10-02 | dot on each row DOI |

## Backlog

Sites checked but not working yet. Currently empty.


## Roadmap — not yet validated

**Nature inline recommendations (v0.8.18):** selector and all three card DOIs checked against retrieved article HTML; regression tests cover independent identities, title fallback, incomplete indexes, rescans and late-added cards. Live browser placement is not yet verified.

**Search / results surfaces** zotdot carries adapters for but that aren't
confirmed on a live page yet: PubMed search, bioRxiv / medRxiv search,
Europe PMC, Semantic Scholar, ScienceDirect search.


More article hosts and search surfaces will be added as they're checked.
