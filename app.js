const STORAGE_KEY = "title-desk-orders-v1";
const previewChannel = "BroadcastChannel" in window ? new BroadcastChannel("title-desk-live-preview") : null;

const sampleOrders = [
  {
    id: "TD-1048", property: "214 Cedar Avenue", city: "Lakeview", county: "King", state: "WA",
    client: "Northstar Closing", owner: "Morgan Ellis", buyer: "Taylor Reed", lender: "Evergreen Credit Union",
    parcel: "092304-1170", loanAmount: "$385,000", effectiveDate: "2026-12-10", commitmentNumber: "TD-1048-C",
    ownerPolicyAmount: "$450,000", transactionType: "Purchase", searchStatus: "Search in progress", updated: "Today", legalDescription: "Lot 12, Block 4, Cedar Heights, according to the plat recorded in Volume 18 of Plats, Page 42.",
    requirements: [
      { id: "req-sample-1", category: "Authority / capacity", text: "Provide evidence of authority for the current vested owner." },
      { id: "req-sample-2", category: "New conveyance", text: "Record deed conveying the estate to the proposed insured." }
    ],
    exceptions: [
      { id: "exc-sample-1", category: "Taxes / assessments", text: "Taxes and assessments not yet due and payable." },
      { id: "exc-sample-2", category: "Easement / right-of-way", text: "Easements and restrictions shown on the recorded plat." }
    ],
    searchDocuments: []
  },
  {
    id: "TD-1047", property: "88 Willow Creek Road", city: "Fairmont", county: "Pierce", state: "WA",
    client: "Summit Property Group", owner: "Willow Creek Holdings LLC", buyer: "Sample Buyer LLC", lender: "—",
    parcel: "560812-0042", loanAmount: "—", effectiveDate: "2026-12-09", commitmentNumber: "TD-1047-C",
    ownerPolicyAmount: "—", transactionType: "Purchase", searchStatus: "Needs review", updated: "Yesterday", legalDescription: "A portion of the Northeast quarter of Section 8, Township 20 North, Range 4 East, W.M., Pierce County, Washington.",
    requirements: [{ id: "req-sample-3", category: "Entity / trust", text: "Confirm entity status and signing authority for the vested owner." }],
    exceptions: [
      { id: "exc-sample-3", category: "Taxes / assessments", text: "General taxes for the current year, not yet due." },
      { id: "exc-sample-4", category: "Possession / parties in possession", text: "Rights of parties in possession, if any." }
    ],
    searchDocuments: []
  },
  {
    id: "TD-1046", property: "603 Harbor Street", city: "Bayside", county: "Snohomish", state: "WA",
    client: "Harbor Home Lending", owner: "Avery Chen", buyer: "Avery Chen", lender: "Harbor Home Lending",
    parcel: "004921-0088", loanAmount: "$512,500", effectiveDate: "2026-12-08", commitmentNumber: "TD-1046-C",
    ownerPolicyAmount: "—", transactionType: "Refinance", searchStatus: "Commitment ready", updated: "Dec 8", legalDescription: "Lot 7, Harbor View Addition, as recorded in Volume 31 of Plats, Page 15, records of Snohomish County, Washington.",
    requirements: [{ id: "req-sample-4", category: "Payoff / release", text: "Obtain and record satisfaction of the existing deed of trust." }],
    exceptions: [
      { id: "exc-sample-5", category: "CC&Rs / restrictions", text: "Easements, covenants, conditions and restrictions of record." },
      { id: "exc-sample-6", category: "Survey matter", text: "Matters disclosed by an accurate survey." }
    ],
    searchDocuments: []
  }
];

const documentTypes = [
  { group: "Deeds & ownership", category: "deed", types: ["Warranty deed", "Special warranty deed", "Quitclaim deed", "Bargain and sale deed", "Grant deed", "Trustee's deed", "Personal representative's deed", "Executor's deed", "Administrator's deed", "Sheriff's deed", "Tax deed", "Correction deed", "Transfer on death deed", "Life estate deed", "Gift deed", "Certificate of title"] },
  { group: "Mortgages & loan instruments", category: "mortgage", types: ["Mortgage", "Deed of trust", "Assignment of mortgage", "Assignment of deed of trust", "Mortgage modification", "Loan modification agreement", "Subordination agreement", "Satisfaction of mortgage", "Release of deed of trust", "Deed of reconveyance", "Full reconveyance", "Partial reconveyance", "Open-end mortgage", "Home equity line of credit (HELOC)", "Assignment of rents"] },
  { group: "Liens & releases", category: "lien", types: ["Mechanic's lien", "Materialman's lien", "Judgment lien", "Federal tax lien", "State tax lien", "County / municipal lien", "HOA / condominium lien", "Child support lien", "Lis pendens", "Notice of default", "Notice of trustee's sale", "Lien release", "Lien satisfaction", "Release / discharge"] },
  { group: "Easements, restrictions & plats", category: "easement", types: ["Easement", "Utility easement", "Access easement", "Right-of-way", "Easement agreement", "Easement release", "Covenants, conditions & restrictions (CC&Rs)", "Declaration of restrictions", "Restrictive covenant", "Amendment to restrictions", "Plat / subdivision map", "Lot line adjustment", "Boundary line agreement", "Party wall agreement"] },
  { group: "Leases & property interests", category: "lease", types: ["Lease", "Memorandum of lease", "Lease assignment", "Lease amendment", "Lease termination", "Mineral rights / severance", "Oil, gas & mineral lease", "Water rights instrument"] },
  { group: "UCC & fixture filings", category: "ucc", types: ["UCC financing statement", "UCC continuation statement", "UCC amendment", "UCC termination / release", "Fixture filing"] },
  { group: "Probate & estate", category: "probate", types: ["Death certificate / affidavit of death", "Affidavit of heirship", "Letters testamentary", "Letters of administration", "Order determining heirship", "Probate order", "Guardianship / conservatorship order"] },
  { group: "Court, family & bankruptcy", category: "court", types: ["Divorce decree", "Property settlement agreement", "Quiet title judgment", "Foreclosure judgment", "Bankruptcy petition / notice", "Bankruptcy discharge / order"] },
  { group: "Taxes & assessments", category: "tax", types: ["Current tax certificate", "Delinquent tax record", "Special assessment", "Tax sale / redemption record"] },
  { group: "Survey & flood records", category: "survey", types: ["Survey / boundary survey", "ALTA/NSPS land title survey", "Flood certificate"] },
  { group: "Entity & supporting records", category: "entity", types: ["Entity status / good standing", "Corporate resolution / signing authority", "Trust certification / abstract", "Power of attorney"] },
  { group: "Other", category: "other", types: ["Other recorded instrument"] }
];

const documentFields = {
  deed: [
    ["grantor", "Grantor / transferor", "text"], ["grantee", "Grantee / new owner", "text"],
    ["executionDate", "Execution date", "date"], ["consideration", "Consideration / transfer tax", "text"],
    ["vesting", "Vesting language", "textarea"]
  ],
  mortgage: [
    ["borrower", "Borrower / mortgagor", "text"], ["lender", "Lender / beneficiary", "text"],
    ["originalAmount", "Original principal amount", "text"], ["maturityDate", "Maturity date", "date"],
    ["relatedInstrument", "Related loan / assignment / release reference", "text"]
  ],
  lien: [
    ["claimant", "Claimant / creditor", "text"], ["debtor", "Debtor / property owner", "text"],
    ["claimAmount", "Claim / judgment amount", "text"], ["caseNumber", "Case / tax account number", "text"],
    ["statusDetail", "Status / disposition details", "textarea"]
  ],
  easement: [
    ["benefitedParty", "Benefited party / grantee", "text"], ["burdenedParty", "Grantor / burdened party", "text"],
    ["purpose", "Purpose / rights granted", "textarea"], ["affectedArea", "Affected parcel / area", "text"]
  ],
  lease: [
    ["lessor", "Lessor", "text"], ["lessee", "Lessee", "text"], ["term", "Lease term", "text"],
    ["commencementDate", "Commencement date", "date"], ["terminationDate", "Termination / expiration date", "date"]
  ],
  probate: [
    ["decedent", "Decedent / subject party", "text"], ["caseNumber", "Court / case number", "text"],
    ["representative", "Personal representative / fiduciary", "text"], ["court", "Court / jurisdiction", "text"],
    ["orderDate", "Order / appointment date", "date"]
  ],
  tax: [
    ["taxYear", "Tax year / assessment period", "text"], ["taxAccount", "Tax account / parcel reference", "text"],
    ["taxAmount", "Amount / balance", "text"], ["dueDate", "Due / redemption date", "date"],
    ["taxStatus", "Payment / status details", "textarea"]
  ],
  survey: [
    ["surveyor", "Surveyor / provider", "text"], ["surveyDate", "Survey / certificate date", "date"],
    ["surveyType", "Survey type / standard", "text"], ["affectedParcel", "Affected parcel / legal reference", "text"],
    ["findings", "Survey findings / matters shown", "textarea"]
  ],
  ucc: [
    ["debtor", "Debtor", "text"], ["securedParty", "Secured party", "text"],
    ["collateral", "Collateral description", "textarea"], ["filingNumber", "Filing / jurisdiction number", "text"],
    ["lapseDate", "Continuation / lapse date", "date"]
  ],
  court: [
    ["caseNumber", "Court / case number", "text"], ["court", "Court / jurisdiction", "text"],
    ["plaintiff", "Plaintiff / petitioner", "text"], ["defendant", "Defendant / respondent", "text"],
    ["orderDate", "Order / judgment date", "date"], ["statusDetail", "Disposition / status details", "textarea"]
  ],
  entity: [
    ["principal", "Principal / entity / trust", "text"], ["agent", "Agent / fiduciary / authorized signer", "text"],
    ["executionDate", "Document / resolution date", "date"], ["authority", "Authority / scope details", "textarea"]
  ],
  other: [
    ["grantor", "From / grantor / issuing party", "text"], ["grantee", "To / grantee / affected party", "text"],
    ["relatedInstrument", "Related instrument / reference", "text"], ["description", "Document subject / effect", "textarea"]
  ]
};

const requirementCategories = ["Payoff / release", "New conveyance", "Authority / capacity", "Probate / death", "Identity / execution", "Taxes / assessments", "Survey / inspection", "Entity / trust", "Other"];
const exceptionCategories = ["Taxes / assessments", "Easement / right-of-way", "CC&Rs / restrictions", "Lease / occupancy", "Survey matter", "Mineral / water rights", "Possession / parties in possession", "Other"];

const commitmentSections = [
  {
    key: "schedule-a",
    title: "Order & property",
    fields: [
      ["commitmentNumber", "Commitment number", "text"], ["effectiveDate", "Effective date", "date"],
      ["searchStatus", "Order status", "select"],
      ["transactionType", "Transaction type", "select"],
      ["property", "Property address", "text", "span-2"], ["city", "City", "text"], ["county", "County", "text"],
      ["state", "State", "text"], ["parcel", "Parcel / tax ID", "text"]
    ]
  },
  {
    key: "schedule-a",
    title: "Schedule A · Parties & coverage",
    fields: [
      ["owner", "Current vesting / record owner", "text", "span-2"], ["buyer", "Proposed owner-policy insured", "text"],
      ["ownerPolicyAmount", "Proposed owner-policy amount", "text"], ["lender", "Proposed lender-policy insured", "text"],
      ["loanAmount", "Proposed loan-policy amount", "text"],
      ["client", "Client / issuing office", "text"]
    ]
  },
  {
    key: "schedule-a",
    title: "Schedule A · Legal description",
    fields: [["legalDescription", "Legal description", "textarea", "span-2"]]
  },
  {
    key: "requirements",
    title: "Schedule B · Requirements (Part I)",
    fields: []
  },
  {
    key: "exceptions",
    title: "Schedule B · Exceptions (Part II)",
    fields: []
  }
];

let orders = loadOrders();
let activeView = "dashboard";
let activeCommitmentSection = "schedule-a";
let selectedDocumentType = "";
let editingDocumentId = null;
let selectedOrderId = orders[0]?.id ?? null;
let toastTimer;

function loadOrders() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return structuredClone(sampleOrders).map(normalizeOrder);
  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError("Saved title orders must be a list.");
    return parsed.map(normalizeOrder);
  } catch (error) {
    console.error("Could not read saved title orders; using sample data.", error);
    return structuredClone(sampleOrders).map(normalizeOrder);
  }
}

function makeItem(text = "", category = "") {
  return { id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, category, text };
}

function normalizeItems(value, categories) {
  if (Array.isArray(value)) {
    return value.map((item) => typeof item === "string"
      ? makeItem(item, categories[0])
      : { ...makeItem(), ...item, id: item.id || makeItem().id, category: item.category || categories[0], text: String(item.text ?? "") });
  }
  if (typeof value === "string" && value.trim()) {
    return value.split(/\r?\n/).map((line) => line.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean).map((text) => makeItem(text, categories[0]));
  }
  return [];
}

function normalizeOrder(order) {
  return {
    ...order,
    requirements: normalizeItems(order.requirements, requirementCategories),
    exceptions: normalizeItems(order.exceptions, exceptionCategories),
    searchDocuments: Array.isArray(order.searchDocuments) ? order.searchDocuments : []
  };
}

function persistOrders() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function statusClass(status) {
  if (status === "Commitment ready") return "status-ready";
  if (status === "Needs review") return "status-review";
  if (status === "Closed") return "status-closed";
  return "status-search";
}

function orderRow(order) {
  return `<tr>
    <td><span class="order-id">${escapeHTML(order.id)}</span></td>
    <td><span class="property-cell">${escapeHTML(order.property)}</span><br><span class="muted-cell">${escapeHTML(order.city)}, ${escapeHTML(order.state)}</span></td>
    <td>${escapeHTML(order.client)}</td>
    <td><span class="status ${statusClass(order.searchStatus)}">${escapeHTML(order.searchStatus)}</span></td>
    <td>${escapeHTML(order.updated)}</td>
    <td><button class="row-action" data-open-commitment="${escapeHTML(order.id)}">Open →</button></td>
  </tr>`;
}

function renderOrders() {
  const query = document.querySelector("#orderSearch").value.trim().toLowerCase();
  const visible = orders.filter((order) => Object.values(order).some((value) => String(value).toLowerCase().includes(query)));
  document.querySelector("#allOrders").innerHTML = visible.map(orderRow).join("") || '<tr><td colspan="6" class="muted-cell">No title orders match your search.</td></tr>';
  document.querySelector("#resultCount").textContent = `${visible.length} ${visible.length === 1 ? "order" : "orders"}`;
  document.querySelector("#recentOrders").innerHTML = orders.slice(0, 5).map(orderRow).join("") || '<tr><td colspan="6" class="muted-cell">No title orders yet. Create one to get started.</td></tr>';
  document.querySelector("#orderCount").textContent = String(orders.length);
  renderStats();
}

function renderStats() {
  const active = orders.filter((order) => !["Commitment ready", "Closed"].includes(order.searchStatus)).length;
  const reviewing = orders.filter((order) => order.searchStatus === "Needs review").length;
  const ready = orders.filter((order) => order.searchStatus === "Commitment ready").length;
  const stats = [
    ["Open orders", active, "Across active title searches", "▤"],
    ["Search in progress", orders.filter((order) => order.searchStatus === "Search in progress").length, "Awaiting search completion", "⌕"],
    ["Needs review", reviewing, "Requires attention", "◷"],
    ["Commitment ready", ready, "Drafts ready for review", "✓"]
  ];
  document.querySelector("#statGrid").innerHTML = stats.map(([label, value, foot, icon]) => `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><p class="stat-value">${value}</p><p class="stat-foot">${foot}</p></article>`).join("");
}

function setView(view) {
  activeView = view;
  document.querySelectorAll(".view").forEach((section) => section.classList.toggle("active", section.id === `${view}View`));
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  if (view === "commitment") renderCommitment();
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function selectedOrder() {
  return orders.find((order) => order.id === selectedOrderId) ?? null;
}

function fieldMarkup([name, label, type, span]) {
  const value = escapeHTML(selectedOrder()?.[name] ?? "");
  const fieldClass = span === "span-2" ? "field span-2" : "field";
  const control = type === "select" && name === "searchStatus"
    ? `<select name="${name}">${["Order received", "Search in progress", "Needs review", "Commitment ready", "Closed"].map((option) => `<option${value === option ? " selected" : ""}>${option}</option>`).join("")}</select>`
    : type === "select" && name === "transactionType"
      ? `<select name="${name}">${["Purchase", "Refinance", "Sale", "Other"].map((option) => `<option${value === option ? " selected" : ""}>${option}</option>`).join("")}</select>`
      : type === "textarea"
    ? `<textarea name="${name}" rows="3">${value}</textarea>`
    : `<input name="${name}" type="${type}" value="${value}"${name === "state" ? ' maxlength="2"' : ""}>`;
  return `<div class="${fieldClass}"><label>${label}${control}</label></div>`;
}

function renderCommitment() {
  const order = selectedOrder();
  const container = document.querySelector("#commitmentFields");
  if (!order) {
    container.innerHTML = '<div class="commitment-fields"><p class="muted-cell">Create a title order before drafting a commitment.</p></div>';
    document.querySelector("#commitmentSubheading").textContent = "Select a title order to prepare a sample report.";
    document.querySelector("#reportPreview").innerHTML = "";
    return;
  }
  document.querySelector("#commitmentSubheading").textContent = `${order.id} · ${order.property} · ${order.county}, ${order.state}`;
  const visibleSections = commitmentSections.filter((section) =>
    section.key === activeCommitmentSection ||
    (activeCommitmentSection === "schedule-b" && section.key !== "schedule-a")
  );
  const sectionHeadings = {
    "schedule-a": ["Schedule A", "Order, property, parties, coverage, and legal description."],
    "schedule-b": ["Schedule B", "Review requirements and exceptions for this commitment."],
    requirements: ["Schedule B · Requirements", "Add and manage each requirement as a separate item."],
    exceptions: ["Schedule B · Exceptions", "Add and manage each exception as a separate item."],
    documents: ["Search documents", "Record relevant instruments and supporting documents found during the owner search."]
  };
  const [heading, description] = sectionHeadings[activeCommitmentSection];
  document.querySelector("#sectionHeading").textContent = heading;
  document.querySelector("#sectionDescription").textContent = description;
  document.querySelectorAll(".commitment-tab").forEach((tab) => {
    const active = tab.dataset.section === activeCommitmentSection;
    tab.classList.toggle("active", active);
    if (active) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  if (activeCommitmentSection === "documents") {
    container.innerHTML = renderDocuments(order);
    renderPreview(order);
    return;
  }
  if (activeCommitmentSection === "schedule-b") {
    container.innerHTML = `<div class="commitment-fields schedule-b-overview"><section><h3 class="section-title">Part I · Requirements</h3>${renderLineItems(order, "requirements")}</section><section><h3 class="section-title">Part II · Exceptions</h3>${renderLineItems(order, "exceptions")}</section></div>`;
    renderPreview(order);
    return;
  }
  if (activeCommitmentSection === "requirements" || activeCommitmentSection === "exceptions") {
    container.innerHTML = renderLineItems(order, activeCommitmentSection);
    renderPreview(order);
    return;
  }
  container.innerHTML = `<div class="commitment-fields">${visibleSections.map((section) => `<section><h3 class="section-title">${section.title}</h3><div class="form-grid">${section.fields.map(fieldMarkup).join("")}</div></section>`).join("")}</div>`;
  renderPreview(order);
}

function renderLineItems(order, section) {
  const isRequirement = section === "requirements";
  const key = isRequirement ? "requirements" : "exceptions";
  const categories = isRequirement ? requirementCategories : exceptionCategories;
  const title = isRequirement ? "Requirement" : "Exception";
  const items = order[key] ?? [];
  const rows = items.map((item, index) => `<article class="line-item-card" data-item-id="${escapeHTML(item.id)}">
      <div class="line-item-number">${index + 1}</div>
      <div class="line-item-fields">
        <label>Category<select data-item-field="category" data-item-id="${escapeHTML(item.id)}">${categories.map((category) => `<option${item.category === category ? " selected" : ""}>${escapeHTML(category)}</option>`).join("")}</select></label>
        <label>${title} details<textarea rows="2" data-item-field="text" data-item-id="${escapeHTML(item.id)}" placeholder="Describe this ${title.toLowerCase()}…">${escapeHTML(item.text)}</textarea></label>
      </div>
      <button class="remove-item" type="button" data-remove-item="${escapeHTML(item.id)}" aria-label="Remove ${title.toLowerCase()} ${index + 1}">×</button>
    </article>`).join("");
  return `<div class="commitment-fields item-editor">
    <div class="item-editor-intro"><span class="item-count">${items.length} ${items.length === 1 ? title.toLowerCase() : `${title.toLowerCase()}s`}</span><button class="button button-outline add-item-button" type="button" data-add-item="${key}">＋ Add ${title.toLowerCase()}</button></div>
    <div class="line-item-list">${rows || `<div class="empty-items"><span>＋</span><strong>No ${title.toLowerCase()}s added</strong><p>Add one item at a time; each item can be edited or removed individually.</p></div>`}</div>
  </div>`;
}

function documentCategory(type) {
  return documentTypes.find((group) => group.types.includes(type))?.category ?? "tax";
}

function documentFieldMarkup([name, label, type, placeholder = ""], value = "") {
  const control = type === "textarea"
    ? `<textarea rows="2" name="document-${name}" placeholder="${escapeHTML(placeholder)}">${escapeHTML(value)}</textarea>`
    : `<input name="document-${name}" type="${type}" value="${escapeHTML(value)}" placeholder="${escapeHTML(placeholder)}">`;
  return `<label class="field">${escapeHTML(label)}${control}</label>`;
}

function renderDocuments(order) {
  const docs = order.searchDocuments ?? [];
  const selectedType = selectedDocumentType;
  const editingRecord = docs.find((record) => record.id === editingDocumentId);
  const typeOptions = documentTypes.map((group) => `<optgroup label="${escapeHTML(group.group)}">${group.types.map((type) => `<option value="${escapeHTML(type)}"${type === selectedType ? " selected" : ""}>${escapeHTML(type)}</option>`).join("")}</optgroup>`).join("");
  const category = documentCategory(selectedType);
  const fields = selectedType
    ? `<div class="document-entry-fields">
        <h3 class="section-title">Record details · ${escapeHTML(selectedType)}</h3>
        <div class="form-grid">
          ${documentFieldMarkup(["recordingNumber", "Recording / instrument number", "text", "Book/page or instrument no."], editingRecord?.recordingNumber)}
          ${documentFieldMarkup(["recordingDate", "Recording date", "date"], editingRecord?.recordingDate)}
          ${documentFieldMarkup(["county", "Recording county", "text", order.county || "County"], editingRecord?.county)}
          ${documentFieldMarkup(["state", "State", "text", order.state || "ST"], editingRecord?.state)}
          ${(documentFields[category] ?? []).map((field) => documentFieldMarkup(field, editingRecord?.[field[0]])).join("")}
          ${documentFieldMarkup(["notes", "Search notes / findings", "textarea", "Summarize what was found and its apparent relevance."], editingRecord?.notes)}
        </div>
        <div class="document-entry-actions"><span class="document-caution">Confirm the recorded image and indexing before relying on this entry.</span><div class="document-entry-buttons">${editingRecord ? '<button class="button button-outline" type="button" data-cancel-document-edit>Cancel</button>' : ""}<button class="button button-primary" type="button" data-save-document="${escapeHTML(selectedType)}">${editingRecord ? "Save document changes" : "＋ Add document to search"}</button></div></div>
      </div>`
    : '<div class="document-select-hint">Choose a document type to see its relevant entry fields.</div>';
  const records = docs.map((record, index) => {
    const typeCategory = record.category || documentCategory(record.type);
    const displayFields = [
      ["recordingNumber", "Instrument #"], ["recordingDate", "Recording date"], ["county", "County"], ["state", "State"],
      ...(documentFields[typeCategory] ?? []).map(([name, label]) => [name, label]), ["notes", "Search notes"]
    ];
    const details = displayFields.filter(([name]) => record[name]).map(([name, label]) => `<span><b>${escapeHTML(label)}</b>${escapeHTML(record[name])}</span>`).join("");
    return `<article class="record-card">
      <div class="record-card-top"><div><span class="record-number">RECORD ${index + 1}</span><h4>${escapeHTML(record.type)}</h4></div><div class="record-card-actions"><button class="text-button" type="button" data-edit-document="${escapeHTML(record.id)}">Edit</button><button class="remove-item" type="button" data-remove-document="${escapeHTML(record.id)}" aria-label="Remove ${escapeHTML(record.type)}">×</button></div></div>
      <div class="record-detail-grid">${details || '<span class="muted-cell">No details entered</span>'}</div>
    </article>`;
  }).join("");
  return `<div class="commitment-fields document-editor">
    <label class="document-type-label">Document type<select id="documentTypeSelect"><option value=""${selectedType ? "" : " selected"}>Select a recorded document…</option>${typeOptions}</select></label>
    ${fields}
    <section class="search-records"><div class="records-heading"><h3 class="section-title">Search record</h3><span class="item-count">${docs.length} ${docs.length === 1 ? "document" : "documents"}</span></div>
      <div class="record-list">${records || '<div class="empty-items"><span>▤</span><strong>No documents recorded</strong><p>Add each relevant recorded instrument or supporting item found during the search.</p></div>'}</div>
    </section>
  </div>`;
}

function addLineItem(key) {
  const isRequirement = key === "requirements";
  const order = selectedOrder();
  if (!order) return;
  const item = makeItem("", isRequirement ? requirementCategories[0] : exceptionCategories[0]);
  order[key].push(item);
  renderCommitment();
  [...document.querySelectorAll('#commitmentFields [data-item-field="text"]')]
    .find((field) => field.dataset.itemId === item.id)?.focus();
}

function saveSearchDocument(type) {
  const order = selectedOrder();
  if (!order || !type) return;
  const wasEditing = Boolean(editingDocumentId);
  const fields = Object.fromEntries([...document.querySelectorAll("#commitmentFields [name^='document-']")]
    .map((field) => [field.name.replace(/^document-/, ""), field.value.trim()]));
  if (editingDocumentId) {
    const existing = order.searchDocuments.find((record) => record.id === editingDocumentId);
    if (existing) Object.assign(existing, fields);
  } else {
    order.searchDocuments.unshift({
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      category: documentCategory(type),
      ...fields
    });
  }
  editingDocumentId = null;
  selectedDocumentType = "";
  renderCommitment();
  showToast(wasEditing ? `${type} updated` : `${type} added to search record`);
}

function renderPreview(order) {
  const markup = TitleDeskReport.markup(order);
  document.querySelector("#reportPreview").innerHTML = markup;
  document.querySelector("#printReport").innerHTML = markup;
  previewChannel?.postMessage({ type: "update", order });
}

function saveCommitment(event) {
  event.preventDefault();
  const order = selectedOrder();
  if (!order) return;
  for (const [key, value] of new FormData(event.currentTarget).entries()) {
    if (!key.startsWith("document-")) order[key] = String(value).trim();
  }
  order.updated = "Just now";
  persistOrders();
  renderOrders();
  renderCommitment();
  document.querySelector("#saveMessage").textContent = "Saved in this browser";
  showToast("Commitment saved locally");
}

function createOrder(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const values = Object.fromEntries(new FormData(form).entries());
  const nextNumber = Math.max(1048, ...orders.map((order) => Number(order.id.replace(/\D/g, "")) || 0)) + 1;
  const order = {
    id: `TD-${nextNumber}`, ...values, city: "", parcel: "", buyer: "", lender: "—", loanAmount: "—", ownerPolicyAmount: "—",
    effectiveDate: new Date().toISOString().slice(0, 10), commitmentNumber: `TD-${nextNumber}-C`,
    transactionType: "Purchase", searchStatus: "Search in progress", updated: "Just now", legalDescription: "",
    requirements: [], exceptions: [], searchDocuments: []
  };
  orders.unshift(order);
  selectedOrderId = order.id;
  persistOrders();
  form.reset();
  document.querySelector("#newOrderDialog").close();
  renderOrders();
  setView("commitment");
  showToast(`${order.id} created`);
}

function openCommitment(orderId) {
  selectedOrderId = orderId;
  document.querySelector("#saveMessage").textContent = "";
  setView("commitment");
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
document.querySelector("#newOrderButton").addEventListener("click", () => document.querySelector("#newOrderDialog").showModal());
document.querySelector("#newOrderButton2").addEventListener("click", () => document.querySelector("#newOrderDialog").showModal());
document.querySelector("#orderSearch").addEventListener("input", renderOrders);
document.querySelector("#commitmentForm").addEventListener("submit", saveCommitment);
document.querySelector("#newOrderForm").addEventListener("submit", createOrder);
document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => document.querySelector("#newOrderDialog").close()));
document.querySelector("#commitmentFields").addEventListener("input", (event) => {
  const order = selectedOrder();
  const itemField = event.target.dataset.itemField;
  if (itemField) {
    const itemId = event.target.dataset.itemId;
    for (const key of ["requirements", "exceptions"]) {
      const item = order?.[key].find((record) => record.id === itemId);
      if (item) item[itemField] = event.target.value;
    }
    if (itemField === "text") renderPreview(order);
    return;
  }
  if (event.target.name?.startsWith("document-")) return;
  if (!order || !event.target.name) return;
  order[event.target.name] = event.target.value;
  renderPreview(order);
});
document.querySelector("#commitmentFields").addEventListener("change", (event) => {
  if (event.target.id === "documentTypeSelect") {
    const order = selectedOrder();
    if (editingDocumentId && order?.searchDocuments.find((record) => record.id === editingDocumentId)?.type !== event.target.value) {
      editingDocumentId = null;
    }
    selectedDocumentType = event.target.value;
    renderCommitment();
    return;
  }
  if (event.target.dataset.itemField === "category") {
    const order = selectedOrder();
    const itemId = event.target.dataset.itemId;
    for (const key of ["requirements", "exceptions"]) {
      const item = order?.[key].find((record) => record.id === itemId);
      if (item) item.category = event.target.value;
    }
    renderPreview(order);
    return;
  }
  if (event.target.name?.startsWith("document-")) return;
  if (event.target.name) {
    const order = selectedOrder();
    if (order) {
      order[event.target.name] = event.target.value;
      renderPreview(order);
    }
  }
});
document.querySelectorAll(".commitment-tab").forEach((tab) => tab.addEventListener("click", () => {
  activeCommitmentSection = tab.dataset.section;
  document.querySelector("#saveMessage").textContent = "";
  renderCommitment();
}));
document.querySelector("#openPreviewButton").addEventListener("click", () => {
  const order = selectedOrder();
  if (!order) {
    showToast("Create a title order before opening a preview");
    return;
  }
  const previewWindow = window.open(`preview.html#${encodeURIComponent(order.id)}`, "_blank");
  if (!previewWindow) showToast("Allow pop-ups to open the live preview in a new tab");
  else {
    previewWindow.opener = null;
    previewWindow.focus();
  }
});
document.querySelector("#printButton").addEventListener("click", () => {
  if (!selectedOrder()) {
    showToast("Create a title order before printing a commitment");
    return;
  }
  const previewWindow = window.open(`preview.html#${encodeURIComponent(selectedOrderId)}`, "_blank");
  if (!previewWindow) showToast("Allow pop-ups to open the report before printing");
  else {
    previewWindow.opener = null;
    previewWindow.focus();
  }
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-open-commitment]");
  if (button) openCommitment(button.dataset.openCommitment);
  const addItemButton = event.target.closest("[data-add-item]");
  if (addItemButton) addLineItem(addItemButton.dataset.addItem);
  const removeItemButton = event.target.closest("[data-remove-item]");
  if (removeItemButton) {
    const order = selectedOrder();
    for (const key of ["requirements", "exceptions"]) {
      order[key] = order[key].filter((item) => item.id !== removeItemButton.dataset.removeItem);
    }
    renderCommitment();
  }
  const saveDocumentButton = event.target.closest("[data-save-document]");
  if (saveDocumentButton) saveSearchDocument(saveDocumentButton.dataset.saveDocument);
  const editDocumentButton = event.target.closest("[data-edit-document]");
  if (editDocumentButton) {
    const record = selectedOrder()?.searchDocuments.find((item) => item.id === editDocumentButton.dataset.editDocument);
    if (record) {
      editingDocumentId = record.id;
      selectedDocumentType = record.type;
      renderCommitment();
    }
  }
  const cancelDocumentEditButton = event.target.closest("[data-cancel-document-edit]");
  if (cancelDocumentEditButton) {
    editingDocumentId = null;
    selectedDocumentType = "";
    renderCommitment();
  }
  const removeDocumentButton = event.target.closest("[data-remove-document]");
  if (removeDocumentButton) {
    const order = selectedOrder();
    order.searchDocuments = order.searchDocuments.filter((item) => item.id !== removeDocumentButton.dataset.removeDocument);
    if (editingDocumentId === removeDocumentButton.dataset.removeDocument) {
      editingDocumentId = null;
      selectedDocumentType = "";
    }
    renderCommitment();
  }
});

renderOrders();
previewChannel?.addEventListener("message", (event) => {
  if (event.data?.type === "preview-ready") {
    const order = orders.find((record) => record.id === event.data.orderId);
    if (order) previewChannel.postMessage({ type: "update", order });
  }
});
