# Title Desk

A static, GitHub Pages–ready prototype for organizing title-search orders and preparing a sample commitment report. It is an original workflow demo, not a copy of Qualia or Resware.


## Included

- Dashboard with open-order, search, review, and commitment-ready counts
- Searchable title-order list and a form for adding orders
- Order workflow status and purchase/refinance/sale transaction types
- Commitment workspace with property and parcel details, vesting, proposed insured parties and policy amounts
- Separate Schedule A, Schedule B, Requirements, and Exceptions editor tabs
- Supporting-file uploads in each Schedule A subsection and both Schedule B parts, stored locally in the browser
- Add, categorize, edit, and remove requirements and exceptions one at a time
- Separate Schedule C additional-provision entries with editable sample wording
- Search-document catalog with grouped deed, mortgage/deed of trust, lien, release, easement, probate, tax, lease, court, and supporting-document types
- Type-to-search document suggestions with document-specific entry fields and illustrative review prompts
- Upload related files in the document entry form as soon as a type is selected; attachments remain linked when the record is saved
- Document-type-specific recording, party, amount, dates, and notes fields
- Upload multiple related files per recorded document (stored in browser-local IndexedDB)
- Optional single-PDF package with a commitment report and selected PDF/JPG/PNG attachments
- Dashboard listing every order with edit and confirmed delete actions
- Live commitment preview in a separate tab that updates as you type
- Professionally formatted, color-accented sample commitment report with distinct schedules and a clear draft notice
- Browser print / Save as PDF from the live preview tab
- Responsive layout with no build step or package installation
- PDF packaging loads the pinned pdf-lib browser bundle from jsDelivr only when the user requests a package; document data remains in-browser
- Browser-local persistence using `localStorage` (or the shared server when `server.js` is running)

## Shared mode (multi-user, live sync) — NEW

GitHub Pages only serves static files, so on its own every browser keeps a private copy of the data. To let other people, browsers and locations see the same orders, run the included `server.js`. It stores orders and uploaded files on the server and pushes every edit to all open browsers within a moment (Server-Sent Events), including the separate live-preview tab (`preview.html#TD-1048` can be opened on any device).

```bash
node server.js                      # needs Node 18+, no npm install
# open http://localhost:3000
```

Optional environment variables: `PORT` (default 3000), `DATA_DIR` (default `./data`), `ACCESS_CODE` (when set, everyone is asked for this code once per browser).

The header badge shows the mode: **Shared · live**, **Saving…**, **Offline · retrying**, or **Local only · not shared** (when the page is opened from a file or GitHub Pages, the app still works exactly as before, just per-browser). The first person to connect to an empty server uploads their local orders and files as the starting data.

### Hosting it so others can reach it

Any host that runs a Node web service works (Render, Railway, Fly.io, a VPS, etc.):

1. Push this folder to your repo and create a **Web Service** from it. Build command: none. Start command: `node server.js`.
2. Set `ACCESS_CODE` to a long passphrase and share it only with your team.
3. Attach a **persistent disk/volume** and set `DATA_DIR` to its mount path (e.g. `/var/data`). Without one, most hosts wipe the data on every restart or deploy.
4. Share the service URL (https). The GitHub Pages site stays static/local-only; use the Node service URL for shared work.

How conflicts behave: edits are merged per field, so two people changing different fields of the same order both keep their changes; if two people edit the *same* field at the same moment, the last save wins. New orders get unique numbers even if two people create one at the same time. A document entry that has not been added to the search record yet is only visible in the editor's own browser (and its own preview tab) until they click "Add document to search".

## Run locally (browser-only mode)

Open `index.html` in a modern browser, or serve this directory with any static file server. Changes are saved only in the current browser profile. Use the browser's site-data settings to clear local demo data and restore the sample orders.

## Publish with GitHub Pages

The included Actions workflow publishes the site on pushes to `main`. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source if it is not already selected. After the first successful workflow run, the site URL appears in the Pages settings.

## Important limitations

This is a front-end demonstration, not a production title plant or closing platform. It does not query county/recorder records, verify ownership or liens, calculate premiums, authenticate users, share records across users, or provide access controls, audit trails, encryption-at-rest, backups, or secure document storage. Do not enter real consumer, financial, or title data. The report is illustrative only; it is not a legal instrument or an underwriter-approved commitment form. Confirm jurisdictional and underwriter requirements before using any forms in a real transaction.

The document dropdown is a broad sample catalog, not an exhaustive or jurisdiction-specific search checklist. Recording practices, document names, available indexes, and required searches vary by county, state, transaction, and underwriter. The interface is an original prototype and does not reproduce Qualia's proprietary product or claim feature parity. Example wordings are illustrative prompts only; review and replace them with approved language.

In browser-only mode, uploaded files and order details are stored only in this browser profile; they are not encrypted, synced, backed up, or shared. In shared mode they are stored unencrypted in plain files under `DATA_DIR` on the server and protected only by the optional access code, with no per-user accounts, audit trail, or backups. Do not upload real title, customer, financial, or identity documents.

The optional package tool combines the sample commitment report with selected PDF, JPG/JPEG, and PNG files. TIFF and Office documents are listed as unsupported and are not silently included. The browser downloads the pinned pdf-lib bundle on demand from jsDelivr, with unpkg as a fallback; uploaded document contents are processed locally and are not sent to either CDN. An internet connection is needed for the first package export.

A production system needs a secure backend, identity and access management, encrypted data and document storage, audit logging, retention controls, and integrations licensed for the relevant jurisdictions and underwriters. GitHub Pages alone cannot provide those protections or capabilities.
