(() => {
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function reportMarkup(order) {
    const reportBlock = (title, text) => `<section class="report-block"><h3>${title}</h3><p class="${text ? "" : "report-empty"}">${escapeHTML(text || "Not provided")}</p></section>`;
    const itemList = (items) => {
      const entries = (Array.isArray(items) ? items : String(items || "").split(/\r?\n/).filter(Boolean).map((text) => ({ text })))
        .filter((item) => String(item.text || "").trim());
      if (!entries.length) return "Not provided";
      return entries.map((item, index) => `${index + 1}. ${item.category ? `${item.category}: ` : ""}${item.text}`).join("\n");
    };
    return `<div class="report-sheet">
      <div class="report-brand">TITLE DESK</div>
      <h2 class="report-title">SAMPLE TITLE INSURANCE COMMITMENT</h2>
      <div class="report-meta">
        <div><b>Commitment:</b> ${escapeHTML(order.commitmentNumber || "—")}</div>
        <div><b>Effective date:</b> ${escapeHTML(order.effectiveDate || "—")}</div>
        <div><b>Transaction:</b> ${escapeHTML(order.transactionType || "—")}</div>
        <div><b>Order status:</b> ${escapeHTML(order.searchStatus || "—")}</div>
        <div><b>Property:</b> ${escapeHTML(order.property || "—")}</div>
        <div><b>County / State:</b> ${escapeHTML(order.county || "—")}, ${escapeHTML(order.state || "—")}</div>
        <div><b>Parcel / tax ID:</b> ${escapeHTML(order.parcel || "—")}</div>
        <div><b>Client:</b> ${escapeHTML(order.client || "—")}</div>
      </div>
      ${reportBlock("Schedule A · Current vesting / record owner", order.owner)}
      ${reportBlock("Schedule A · Proposed owner-policy insured / amount", [order.buyer, order.ownerPolicyAmount].filter((value) => value && value !== "—").join(" · "))}
      ${reportBlock("Schedule A · Proposed lender-policy insured / amount", [order.lender, order.loanAmount].filter((value) => value && value !== "—").join(" · "))}
      ${reportBlock("Schedule A · Legal description", order.legalDescription)}
      ${reportBlock("Schedule B · Part I · Requirements", itemList(order.requirements))}
      ${reportBlock("Schedule B · Part II · Exceptions", itemList(order.exceptions))}
      ${reportBlock("Schedule C · Additional provisions", itemList(order.scheduleC))}
      <section class="report-block"><p><b>IMPORTANT:</b> This sample is for workflow demonstration only and is not an insurance commitment, legal instrument, or substitute for an approved underwriter form.</p></section>
    </div>`;
  }

  window.TitleDeskReport = Object.freeze({ markup: reportMarkup });
})();
