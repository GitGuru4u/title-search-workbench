(() => {
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function reportMarkup(order) {
    const files = (key) => {
      const list = (order.attachmentFiles && order.attachmentFiles[key]) || [];
      if (!list.length) return "";
      return `<p class="report-files"><strong>Attached files:</strong> ${list.map((file) => escapeHTML(file.name)).join("; ")}</p>`;
    };
    const reportBlock = (title, text, key) => `<article class="report-block"><h3>${escapeHTML(title)}</h3><p class="${text ? "" : "report-empty"}">${escapeHTML(text || "Not provided")}</p>${key ? files(key) : ""}</article>`;
    const reportListBlock = (title, items, key) => {
      const entries = (Array.isArray(items) ? items : String(items || "").split(/\r?\n/).filter(Boolean).map((text) => ({ text })))
        .filter((item) => String(item.text || "").trim());
      const content = entries.length
        ? `<ol class="report-item-list">${entries.map((item) => `<li>${item.category ? `<strong>${escapeHTML(item.category)}:</strong> ` : ""}${escapeHTML(item.text)}</li>`).join("")}</ol>`
        : '<p class="report-empty">Not provided</p>';
      return `<article class="report-block"><h3>${escapeHTML(title)}</h3>${content}${key ? files(key) : ""}</article>`;
    };
    const baseLabels = { recordingNumber: "Instrument #", recordingDate: "Recording date", county: "County", state: "State", notes: "Search notes" };
    const labelFor = (name) => (order.documentFieldLabels || {})[name] || baseLabels[name] || name.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
    const documentCard = (record, index) => {
      const details = Object.entries(record)
        .filter(([name, value]) => !["id", "type", "category", "__draft"].includes(name) && String(value || "").trim())
        .map(([name, value]) => `<li><span>${escapeHTML(labelFor(name))}</span> ${escapeHTML(value)}</li>`).join("");
      return `<article class="report-block report-document"><h3>${index + 1}. ${escapeHTML(record.type || "Document")}${record.__draft ? ' <em class="report-draft-note">entry in progress</em>' : ""}</h3>${details ? `<ul class="report-detail-list">${details}</ul>` : '<p class="report-empty">No details entered</p>'}${files(record.id)}</article>`;
    };
    const searchDocuments = [...(order.draftDocument ? [{ ...order.draftDocument, __draft: true }] : []), ...(Array.isArray(order.searchDocuments) ? order.searchDocuments : [])];
    const partiesFiles = files("schedule-a-1");
    const propertyFiles = files("schedule-a-0");
    const metaItem = (label, value) => `<div class="report-meta-item"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value || "—")}</strong></div>`;
    return `<article class="report-sheet">
      <header class="report-header">
        <div class="report-header-top">
          <div class="report-brand-lockup"><span class="report-brand-mark">T</span><div><p class="report-brand">Title Desk</p><span class="report-brand-caption">PROPERTY TITLE SERVICES</span></div></div>
          <span class="report-draft-tag">ILLUSTRATIVE · DRAFT</span>
        </div>
        <div class="report-heading">
          <p>REAL PROPERTY TITLE INSURANCE</p>
          <h1 class="report-title">Commitment</h1>
          <span>Commitment No. ${escapeHTML(order.commitmentNumber || "—")}</span>
        </div>
      </header>
      <section class="report-property-summary">
        <div class="report-property-main"><span class="report-overline">SUBJECT PROPERTY</span><strong>${escapeHTML(order.property || "Property not provided")}</strong><span>${escapeHTML([order.city, order.county || "County not provided", order.state || "State not provided"].filter(Boolean).join(", "))}</span>${propertyFiles}</div>
        <div class="report-meta">
          ${metaItem("Effective date", order.effectiveDate)}
          ${metaItem("Transaction", order.transactionType)}
          ${metaItem("Order status", order.searchStatus)}
          ${metaItem("Parcel / tax ID", order.parcel)}
          ${metaItem("Client / issuing office", order.client)}
        </div>
      </section>
      <section class="report-schedule">
        <div class="report-schedule-heading"><span class="report-schedule-letter">A</span><div><span class="report-overline">SCHEDULE A</span><h2>Commitment information</h2></div></div>
        <div class="report-section-grid">
          ${reportBlock("Current vesting / record owner", order.owner)}
          ${reportBlock("Proposed owner-policy insured / amount", [order.buyer, order.ownerPolicyAmount].filter((value) => value && value !== "—").join(" · "))}
          ${reportBlock("Proposed lender-policy insured / amount", [order.lender, order.loanAmount].filter((value) => value && value !== "—").join(" · "))}
          ${reportBlock("Legal description", order.legalDescription, "schedule-a-2")}
          ${partiesFiles ? `<article class="report-block"><h3>Parties &amp; coverage</h3>${partiesFiles}</article>` : ""}
        </div>
      </section>
      <section class="report-schedule">
        <div class="report-schedule-heading"><span class="report-schedule-letter">B</span><div><span class="report-overline">SCHEDULE B</span><h2>Requirements &amp; exceptions</h2></div></div>
        <div class="report-section-grid report-two-column">
          ${reportListBlock("Part I · Requirements", order.requirements, "schedule-b-requirements")}
          ${reportListBlock("Part II · Exceptions", order.exceptions, "schedule-b-exceptions")}
        </div>
      </section>
      <section class="report-schedule">
        <div class="report-schedule-heading"><span class="report-schedule-letter">C</span><div><span class="report-overline">SCHEDULE C</span><h2>Additional provisions</h2></div></div>
        <div class="report-section-grid">${reportListBlock("Provisions for review", order.scheduleC)}</div>
      </section>
      <section class="report-schedule">
        <div class="report-schedule-heading"><span class="report-schedule-letter">⌕</span><div><span class="report-overline">SEARCH DOCUMENTS</span><h2>Recorded documents reviewed</h2></div></div>
        <div class="report-section-grid report-one-column">${searchDocuments.length ? searchDocuments.map(documentCard).join("") : '<article class="report-block"><p class="report-empty">No search documents added</p></article>'}</div>
      </section>
      <footer class="report-notice">
        <span class="report-notice-mark">!</span>
        <p><strong>Sample document — not for use as an insurance commitment.</strong> This illustrative report is for workflow demonstration only. It is not a legal instrument or a substitute for an approved underwriter form. Verify all information and jurisdictional requirements.</p>
      </footer>
    </article>`;
  }

  window.TitleDeskReport = Object.freeze({ markup: reportMarkup });
})();
