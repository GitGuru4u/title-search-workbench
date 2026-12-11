# Title Desk

A static, GitHub Pages–ready prototype for organizing title-search orders and preparing a sample commitment report. It is an original workflow demo, not a copy of Qualia or Resware.

#https://gitguru4u.github.io/title-search-workbench/index.html#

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
- Browser-local persistence using `localStorage`

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static file server. Changes are saved only in the current browser profile. Use the browser's site-data settings to clear local demo data and restore the sample orders.

## Publish with GitHub Pages

The included Actions workflow publishes the site on pushes to `main`. In the repository, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source if it is not already selected. After the first successful workflow run, the site URL appears in the Pages settings.

## Important limitations

This is a front-end demonstration, not a production title plant or closing platform. It does not query county/recorder records, verify ownership or liens, calculate premiums, authenticate users, share records across users, or provide access controls, audit trails, encryption-at-rest, backups, or secure document storage. Do not enter real consumer, financial, or title data. The report is illustrative only; it is not a legal instrument or an underwriter-approved commitment form. Confirm jurisdictional and underwriter requirements before using any forms in a real transaction.

The document dropdown is a broad sample catalog, not an exhaustive or jurisdiction-specific search checklist. Recording practices, document names, available indexes, and required searches vary by county, state, transaction, and underwriter. The interface is an original prototype and does not reproduce Qualia's proprietary product or claim feature parity. Example wordings are illustrative prompts only; review and replace them with approved language.

Uploaded files and order details are stored only in this browser profile; they are not encrypted, synced, backed up, or shared. Do not upload real title, customer, financial, or identity documents.

The optional package tool combines the sample commitment report with selected PDF, JPG/JPEG, and PNG files. TIFF and Office documents are listed as unsupported and are not silently included. The browser downloads the pinned pdf-lib bundle on demand from jsDelivr, with unpkg as a fallback; uploaded document contents are processed locally and are not sent to either CDN. An internet connection is needed for the first package export.

A production system needs a secure backend, identity and access management, encrypted data and document storage, audit logging, retention controls, and integrations licensed for the relevant jurisdictions and underwriters. GitHub Pages alone cannot provide those protections or capabilities.
