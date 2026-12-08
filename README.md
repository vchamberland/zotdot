# zotdot

A userscript that shows at a glance whether papers you browse are already in your local Zotero library.

It works on article pages and search-result listings across sites such as PubMed, Google Scholar, bioRxiv, and other publishers and scholarly databases.

## The six states

| Dot | Meaning |
|---|---|
| 🟢 **Bright green** | A non-preprint item is in your Zotero library **with a PDF attachment**. Matched by DOI, or by a confirmed title match. Click to open the item in Zotero. |
| 🟠 **Orange** | A non-preprint item is in your library **without a PDF attachment**. Click to open the item in Zotero. |
| 🔵 **Light blue** | A matching preprint is in your library; the published version is not confirmed. Click to open the preprint. A confirmed non-preprint match takes priority and turns the dot green. |
| 🔴 **Red** | Not in your library. Shown only when the local index is available and complete. |
| 🟠 **Amber** | Possible title match, but the title is too short or generic to be reliable without corroborating metadata. Click to open the candidate item. |
| ⚪ **Grey** | Unknown — either library membership is not known yet, or membership is confirmed but the PDF attachment check is pending/unavailable. The tooltip distinguishes these cases; a confirmed library item remains clickable. |

Hover over a dot to see its state and index age. Orange also marks uncertain title matches; the tooltip distinguishes “no PDF attachment” from “probably in Zotero”.

Preprint status comes from Zotero's **Preprint** item type, not the PDF contents. A preprint incorrectly saved as a journal article cannot be distinguished automatically. Short or ambiguous title-only matches stay amber. Published and preprint versions with substantially different titles and different DOIs cannot be linked by this local index.

## Install

zotdot is browser JavaScript that communicates with Zotero over loopback, so setup is the same on Linux, macOS, and Windows.

1. Install a userscript manager such as [Violentmonkey](https://violentmonkey.github.io/) or Tampermonkey in a Chromium browser or Firefox.
2. In Zotero, enable **Settings → Advanced → Allow other applications on this computer to communicate with Zotero**.
3. In your userscript manager, create a new script from [`zotdot.user.js`](zotdot.user.js).
4. Open a paper page. zotdot builds its local library index on first use and reuses it across pages.

Requires Zotero 7 or newer; tested against Zotero 10.

You can verify that Zotero's local API is reachable with:

```
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:23119/api/users/0/items/top?limit=1
```

A `200` response means the API is reachable.

The browser and Zotero must run on the same machine.

## How it works

zotdot builds a local index of your Zotero library using Zotero's local API, then matches papers by DOI or title. The index is cached in userscript storage and incrementally refreshed while you browse, so checking a paper requires no external metadata service or per-paper network request.

## Supported sites

Nature article pages also badge titles in the “Similar content being viewed by others” box, using each recommendation's DOI (or title when no DOI is supplied). The main article keeps its own dot.

See [`VALIDATED_SITES.md`](VALIDATED_SITES.md) for sites confirmed to work on live pages, along with known limitations.

## Menu commands

The userscript-manager menu exposes:

- **zotdot: rebuild index** — force a full rebuild
- **zotdot: show index status** — DOI count, title count, cursor, index age

## Troubleshooting

**Grey dashed dot — "index not built yet".** The DOI was found but Zotero could not be reached. Confirm Zotero is running and the local API is enabled (step 2 above); the `curl` check should return `200`. The browser console (F12) logs a line beginning `[zotdot]` naming the failure on reload.

**`[zotdot] Zotero unreachable: network refused`.** Zotero's local API refuses requests carrying an `Origin` header or a `Mozilla/` User-Agent, as an anti-DNS-rebinding measure. zotdot sends a non-browser User-Agent, which a userscript manager with `webRequest` permission (Violentmonkey and Tampermonkey both qualify) can set. If the refusal persists, the manager is adding an `Origin` header the script cannot strip; Firefox with Violentmonkey does not add one.

## Privacy and scope

zotdot is read-only and communicates only with Zotero at `127.0.0.1`.

It uses:

- no Zotero cloud API
- no Crossref or other external metadata service
- no telemetry
- no writes to your Zotero library

For confirmed non-preprint matches, zotdot checks that item's attachment records through the same local API. Results are shared across dots on the page and refreshed at most once per 15 seconds while the page is visible. Notes, HTML snapshots and URL-only attachments do not count as PDF files. This checks the attachment record, not whether its file is currently accessible on disk. Preprints remain light blue regardless of PDF availability.

<details>
<summary><strong>Why does zotdot need these userscript permissions?</strong></summary>

- `@match *://*/*` — allows zotdot to detect papers across publisher and search sites without maintaining a fixed per-site allowlist. On pages that do not contain a paper, the script exits after a lightweight check.
- `@connect 127.0.0.1` — permits requests only to Zotero's local API.
- `GM_xmlhttpRequest` — sends requests to Zotero over loopback and allows the non-browser User-Agent required by Zotero's local API.
- `GM_getValue` / `GM_setValue` — store the cached local index.
- `GM_addStyle` — inject the dot styling.
- `GM_registerMenuCommand` — provides index rebuild and status commands.

</details>

## License

MIT — see [`LICENSE`](LICENSE).
