(() => {
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function reportMarkup(order) {
    const reportBlock = (title, text) => `<article class="report-block"><h3>${escapeHTML(title)}</h3><p class="${text ? "" : "report-empty"}">${escapeHTML(text || "Not provided")}</p></article>`;
    const reportListBlock = (title, items) => {
      const entries = (Array.isArray(items) ? items : String(items || "").split(/\r?\n/).filter(Boolean).map((text) => ({ text })))
        .filter((item) => String(item.text || "").trim());
      const content = entries.length
        ? `<ol class="report-item-list">${entries.map((item) => `<li>${item.category ? `<strong>${escapeHTML(item.category)}:</strong> ` : ""}${escapeHTML(item.text)}</li>`).join("")}</ol>`
        : '<p class="report-empty">Not provided</p>';
      return `<article class="report-block"><h3>${escapeHTML(title)}</h3>${content}</article>`;
    };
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
        <div class="report-property-main"><span class="report-overline">SUBJECT PROPERTY</span><strong>${escapeHTML(order.property || "Property not provided")}</strong><span>${escapeHTML(order.county || "County not provided")}, ${escapeHTML(order.state || "State not provided")}</span></div>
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
          ${reportBlock("Legal description", order.legalDescription)}
        </div>
      </section>
      <section class="report-schedule">
        <div class="report-schedule-heading"><span class="report-schedule-letter">B</span><div><span class="report-overline">SCHEDULE B</span><h2>Requirements &amp; exceptions</h2></div></div>
        <div class="report-section-grid report-two-column">
          ${reportListBlock("Part I · Requirements", order.requirements)}
          ${reportListBlock("Part II · Exceptions", order.exceptions)}
        </div>
      </section>
      <section class="report-schedule">
        <div class="report-schedule-heading"><span class="report-schedule-letter">C</span><div><span class="report-overline">SCHEDULE C</span><h2>Additional provisions</h2></div></div>
        <div class="report-section-grid">${reportListBlock("Provisions for review", order.scheduleC)}</div>
      </section>
      <footer class="report-notice">
        <span class="report-notice-mark">!</span>
        <p><strong>Sample document — not for use as an insurance commitment.</strong> This illustrative report is for workflow demonstration only. It is not a legal instrument or a substitute for an approved underwriter form. Verify all information and jurisdictional requirements.</p>
      </footer>
    </article>`;
  }

  window.TitleDeskReport = Object.freeze({ markup: reportMarkup });
})();
