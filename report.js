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

    const files = (key) => {
      const list = (order.attachmentFiles && order.attachmentFiles[key]) || [];
      if (!list.length) return "";
      return `<p class="report-files"><b>Attached files:</b> ${list.map((file) => escapeHTML(file.name)).join("; ")}</p>`;
    };
    const blockWithFiles = (title, text, key) => reportBlock(title, text).replace(/<\/section>$/, `${files(key)}</section>`);
    const documentLines = (record) => {
      const labels = order.documentFieldLabels || {};
      const skip = new Set(["id", "type", "category"]);
      const details = Object.entries(record)
        .filter(([name, value]) => !skip.has(name) && String(value || "").trim())
        .map(([name, value]) => `${labels[name] || name.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}: ${value}`);
      return details.join(" · ");
    };
    const documentsBlock = () => {
      const records = [...(Array.isArray(order.searchDocuments) ? order.searchDocuments : [])];
      if (order.draftDocument) records.unshift({ ...order.draftDocument, __draft: true });
      if (!records.length) return reportBlock("Search documents", "");
      const cards = records.map((record, index) => `<div class="report-document">
        <p><b>${index + 1}. ${escapeHTML(record.type || "Document")}</b>${record.__draft ? " <i>(entry in progress)</i>" : ""}</p>
        <p>${escapeHTML(documentLines(record) || "No details entered")}</p>
        ${files(record.id)}
      </div>`).join("");
      return `<section class="report-block"><h3>Search documents</h3>${cards}</section>`;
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
        <div><b>City / County / State:</b> ${escapeHTML([order.city, order.county, order.state].filter(Boolean).join(", ") || "—")}</div>
        <div><b>Parcel / tax ID:</b> ${escapeHTML(order.parcel || "—")}</div>
        <div><b>Client:</b> ${escapeHTML(order.client || "—")}</div>
      </div>
      ${files("schedule-a-0")}
      ${blockWithFiles("Schedule A · Current vesting / record owner", order.owner, "schedule-a-1")}
      ${reportBlock("Schedule A · Proposed owner-policy insured / amount", [order.buyer, order.ownerPolicyAmount].filter((value) => value && value !== "—").join(" · "))}
      ${reportBlock("Schedule A · Proposed lender-policy insured / amount", [order.lender, order.loanAmount].filter((value) => value && value !== "—").join(" · "))}
      ${blockWithFiles("Schedule A · Legal description", order.legalDescription, "schedule-a-2")}
      ${blockWithFiles("Schedule B · Part I · Requirements", itemList(order.requirements), "schedule-b-requirements")}
      ${blockWithFiles("Schedule B · Part II · Exceptions", itemList(order.exceptions), "schedule-b-exceptions")}
      ${reportBlock("Schedule C · Additional provisions", itemList(order.scheduleC))}
      ${documentsBlock()}
      <section class="report-block"><p><b>IMPORTANT:</b> This sample is for workflow demonstration only and is not an insurance commitment, legal instrument, or substitute for an approved underwriter form.</p></section>
    </div>`;
  }

  window.TitleDeskReport = Object.freeze({ markup: reportMarkup });
})();
