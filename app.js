const STORAGE_KEY = "title-desk-orders-v1";
const ATTACHMENT_DB_NAME = "title-desk-attachments-v1";
const ATTACHMENT_STORE = "attachments";
const MAX_ATTACHMENT_SIZE = 25 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = ".pdf,.jpg,.jpeg,.png,.tif,.tiff,.doc,.docx,.rtf";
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
    scheduleC: [],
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
const scheduleCCategories = ["Additional provision", "Pending matter", "Survey / inspection", "Possession / occupancy", "Other"];
const lineItemExamples = {
  requirements: {
    "Payoff / release": "Obtain and record a duly executed release or satisfaction of the identified instrument, instrument no. [number].",
    "New conveyance": "Record an executed conveyance from [current owner] to [proposed insured] in the required form.",
    "Authority / capacity": "Provide evidence satisfactory to the issuing office of [signing authority or legal capacity].",
    "Probate / death": "Provide the recorded or court-certified documentation establishing authority to convey following [name]'s death.",
    "Identity / execution": "Provide identity and properly executed documents for each required signing party.",
    "Taxes / assessments": "Provide evidence that outstanding taxes or assessments affecting the property have been paid or otherwise addressed.",
    "Survey / inspection": "Provide a current survey or inspection report for review of matters affecting the property.",
    "Entity / trust": "Provide current entity or trust documentation showing existence and authority of the person signing.",
    "Other": "Provide [document or information] for review by the issuing office."
  },
  exceptions: {
    "Taxes / assessments": "Taxes and assessments for [tax year], not yet due and payable; subsequent installments and assessments as they become due.",
    "Easement / right-of-way": "Easement rights in favor of [benefited party], recorded under instrument no. [number], affecting [area/purpose].",
    "CC&Rs / restrictions": "Covenants, conditions, restrictions, reservations, and easements recorded under instrument no. [number], as amended.",
    "Lease / occupancy": "Rights of tenants or other parties in possession under unrecorded leases or occupancy agreements, if any.",
    "Survey matter": "Any encroachment, boundary, area, or other matter that would be disclosed by an accurate survey of the property.",
    "Mineral / water rights": "Reservations or exceptions of mineral, oil, gas, or water rights appearing in the public records.",
    "Possession / parties in possession": "Rights or claims of parties in actual possession of the property not shown in the public records.",
    "Other": "Matter described in instrument no. [number], recorded [date], affecting [portion/right]."
  },
  scheduleC: {
    "Additional provision": "This sample provision is subject to review and approval by the issuing office: [enter approved language].",
    "Pending matter": "Pending completion or review of [matter], this commitment is subject to the issuing office's written approval.",
    "Survey / inspection": "Any additional matters disclosed by the survey or inspection dated [date], when reviewed and approved.",
    "Possession / occupancy": "Confirm the status and rights of each occupant or party in possession before closing.",
    "Other": "Additional provision for review: [enter description and approved language]."
  }
};
const documentExamples = {
  deed: "Example only: deed recorded as instrument no. [number] on [date], conveying title from [grantor] to [grantee]. Verify the full recorded instrument and vesting.",
  mortgage: "Example only: [borrower] granted a [amount] lien to [lender], recorded as instrument no. [number] on [date]. Confirm assignments and releases in the record.",
  lien: "Example only: [claimant] recorded a lien or judgment for [amount], instrument/case no. [number]. Verify current balance, priority, and any recorded release.",
  easement: "Example only: [grantor] granted [benefited party] rights for [purpose/area], recorded as instrument no. [number]. Review the legal description and any amendments.",
  lease: "Example only: [lessor] leased the property to [lessee] for [term], commencing [date]. Review recorded memoranda, amendments, assignments, and termination.",
  probate: "Example only: [court] appointed [representative] in case no. [number] on [date]. Verify certified orders and authority to act.",
  tax: "Example only: tax account [number] shows [amount/status] for tax year [year]. Confirm current figures with the taxing authority.",
  survey: "Example only: [survey type] dated [date] by [surveyor] depicts [finding]. Verify the survey covers the insured parcel and has been reviewed.",
  ucc: "Example only: UCC filing no. [number] lists [debtor] and [secured party] with collateral described as [collateral]. Confirm jurisdiction and termination status.",
  court: "Example only: [court] case no. [number] concerns [parties/property]; order dated [date] states [disposition]. Obtain and review the complete court record.",
  entity: "Example only: [entity/trust] documentation dated [date] identifies [authorized signer] and the scope of signing authority.",
  other: "Example only: [document] recorded as instrument no. [number] on [date], relating to [property/party/effect]. Verify the original record."
};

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
let draftDocumentId = null;
let draftDocumentValues = {};
let editingOrderId = null;
let pendingDeleteOrderId = null;
let selectedOrderId = orders[0]?.id ?? null;
let toastTimer;
let attachmentDbPromise;
let attachmentRenderSequence = 0;
const attachmentUrls = new Set();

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
    scheduleC: normalizeItems(order.scheduleC, scheduleCCategories),
    searchDocuments: Array.isArray(order.searchDocuments) ? order.searchDocuments : [],
    attachmentFiles: order.attachmentFiles && typeof order.attachmentFiles === "object" ? order.attachmentFiles : {}
  };
}

function persistOrders() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); } catch (error) { console.error("Could not cache orders locally.", error); }
  if (TitleDeskSync.serverMode) pushChanges();
}

// ---- shared (server) sync -------------------------------------------------------------
const syncedSnapshots = new Map(); // order id -> JSON last known to be on the server
let pushQueue = Promise.resolve();
let pendingRemoteRender = false;

function syncableJson(order) {
  const { attachmentFiles, rev, createdSeq, ...rest } = order; // server owns these three
  return JSON.stringify(rest);
}

function setSyncStatus(state) {
  const badge = document.querySelector("#syncBadge");
  const note = document.querySelector("#syncNote");
  const labels = {
    live: ["Shared · live", "Shared workspace", "Changes sync to everyone using this site."],
    saving: ["Saving…", "Shared workspace", "Saving your changes to the server."],
    offline: ["Offline · retrying", "Connection lost", "Your edits are kept here and will sync when reconnected."],
    error: ["Sync problem", "Could not save", "Your edits are still in this browser. Check the connection."],
    local: ["Local only · not shared", "Demo workspace", "Changes stay in this browser."]
  };
  const [text, title, detail] = labels[state] || labels.local;
  if (badge) { badge.textContent = text; badge.dataset.state = state; }
  if (note) note.innerHTML = `${title}<br><small>${detail}</small>`;
}

function pushChanges() {
  pushQueue = pushQueue.then(async () => {
    try {
      for (const order of [...orders]) {
        const json = syncableJson(order);
        if (syncedSnapshots.get(order.id) === json) continue;
        setSyncStatus("saving");
        const isNew = !syncedSnapshots.has(order.id);
        let saved;
        try {
          saved = await TitleDeskSync.putOrder(order, { createOnly: isNew });
        } catch (error) {
          if (error.status !== 409) throw error;
          await renumberOrder(order); // another person created the same order number first
          continue;
        }
        syncedSnapshots.set(order.id, json);
        order.createdSeq = saved.createdSeq;
        order.rev = saved.rev;
      }
      for (const id of [...syncedSnapshots.keys()]) {
        if (orders.some((order) => order.id === id)) continue;
        await TitleDeskSync.deleteOrder(id);
        syncedSnapshots.delete(id);
      }
      setSyncStatus("live");
    } catch (error) {
      console.error("Could not sync with the server.", error);
      setSyncStatus("error");
      window.setTimeout(pushChanges, 5000);
    }
  });
}

async function renumberOrder(order) {
  const remote = await TitleDeskSync.fetchOrders();
  const taken = [...remote, ...orders].map((record) => Number(String(record.id).replace(/\D/g, "")) || 0);
  const number = Math.max(1048, ...taken) + 1;
  const wasSelected = selectedOrderId === order.id;
  order.id = `TD-${number}`;
  order.commitmentNumber = `TD-${number}-C`;
  if (wasSelected) selectedOrderId = order.id;
  renderOrders();
  if (activeView === "commitment") renderCommitment();
  showToast(`That order number was taken by someone else — this order is now ${order.id}`);
  persistOrders();
}

function typingInCommitment() {
  const active = document.activeElement;
  return Boolean(active?.closest?.("#commitmentFields") && active.matches("input, textarea, select"));
}

function applyRemoteOrder(remote) {
  const incoming = normalizeOrder(remote);
  const local = orders.find((order) => order.id === incoming.id);
  if (!local) {
    orders.push(incoming);
    orders.sort((first, second) => (second.createdSeq || 0) - (first.createdSeq || 0));
    syncedSnapshots.set(incoming.id, syncableJson(incoming));
    if (!selectedOrderId) selectedOrderId = incoming.id;
    renderOrders();
    return;
  }
  // Keep anything this person changed but has not pushed yet; take everything else from the server.
  const base = JSON.parse(syncedSnapshots.get(incoming.id) || "{}");
  let keptLocal = false;
  for (const key of new Set([...Object.keys(incoming), ...Object.keys(local)])) {
    if (key === "attachmentFiles" || key === "rev" || key === "createdSeq") { local[key] = incoming[key]; continue; }
    if (JSON.stringify(local[key]) !== JSON.stringify(base[key])) { keptLocal = true; continue; }
    if (key in incoming) local[key] = incoming[key]; else delete local[key];
  }
  syncedSnapshots.set(incoming.id, syncableJson(incoming));
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); } catch { /* cache only */ }
  if (keptLocal) persistSoon();
  renderOrders();
  if (selectedOrderId !== local.id || activeView !== "commitment") return;
  if (!typingInCommitment()) { renderCommitment(); return; }
  // Don't steal focus while someone is typing: refresh the other plain fields and the report only.
  const focused = document.activeElement;
  for (const field of document.querySelectorAll("#commitmentFields [name]")) {
    if (field === focused || field.name.startsWith("document-") || !(field.name in local)) continue;
    if (field.value !== String(local[field.name] ?? "")) field.value = local[field.name] ?? "";
  }
  pendingRemoteRender = true;
  renderPreview(local);
}

function applyRemoteDelete(id) {
  syncedSnapshots.delete(id);
  if (!orders.some((order) => order.id === id)) return;
  orders = orders.filter((order) => order.id !== id);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); } catch { /* cache only */ }
  const wasSelected = selectedOrderId === id;
  if (wasSelected) selectedOrderId = orders[0]?.id ?? null;
  renderOrders();
  if (wasSelected) {
    showToast(`${id} was deleted by someone else`);
    if (activeView === "commitment") renderCommitment();
  }
}

function applyRemoteFiles(orderId, attachmentFiles) {
  const order = orders.find((record) => record.id === orderId);
  if (!order) return;
  order.attachmentFiles = attachmentFiles || {};
  if (selectedOrderId !== orderId || activeView !== "commitment") return;
  renderPreview(order);
  if (!typingInCommitment()) renderSectionAttachmentLists(order);
}

async function loadSharedOrders() {
  const remote = await TitleDeskSync.fetchOrders();
  const selected = selectedOrderId;
  orders = remote.map(normalizeOrder);
  syncedSnapshots.clear();
  orders.forEach((order) => syncedSnapshots.set(order.id, syncableJson(order)));
  selectedOrderId = orders.some((order) => order.id === selected) ? selected : (orders[0]?.id ?? null);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(orders)); } catch { /* cache only */ }
  renderOrders();
  if (activeView === "commitment") renderCommitment();
}

async function migrateLocalDataToServer() {
  // First person to connect: copy this browser's orders (and uploaded files) up to the shared server.
  const local = [...orders].reverse(); // oldest first so "newest first" ordering is preserved
  for (const order of local) {
    const saved = await TitleDeskSync.putOrder(order);
    syncedSnapshots.set(order.id, syncableJson(order));
    order.createdSeq = saved.createdSeq;
  }
  try {
    const database = await openLocalAttachmentDatabase();
    const all = await attachmentRequest(database.transaction(ATTACHMENT_STORE, "readonly").objectStore(ATTACHMENT_STORE).getAll());
    for (const record of all) {
      if (!orders.some((order) => order.id === record.orderId)) continue;
      await TitleDeskSync.uploadFile(record.orderId, record.documentId, new File([record.blob], record.name, { type: record.type }));
    }
  } catch (error) {
    console.error("Could not copy local attachments to the server.", error);
  }
}

async function startSharedMode() {
  if (!(await TitleDeskSync.init())) { setSyncStatus("local"); return; }
  try {
    const remote = await TitleDeskSync.fetchOrders();
    if (!remote.length && orders.length) await migrateLocalDataToServer();
    await loadSharedOrders();
    setSyncStatus("live");
    TitleDeskSync.subscribe({
      order: applyRemoteOrder,
      delete: applyRemoteDelete,
      files: applyRemoteFiles,
      status: (state) => setSyncStatus(state),
      reconnect: () => loadSharedOrders().catch((error) => console.error("Could not refresh after reconnecting.", error))
    });
    document.addEventListener("focusout", () => window.setTimeout(() => {
      if (pendingRemoteRender && !typingInCommitment()) {
        pendingRemoteRender = false;
        if (activeView === "commitment") renderCommitment();
      }
    }, 0));
  } catch (error) {
    console.error("Could not connect to the shared server; staying in local mode.", error);
    TitleDeskSync.serverMode = false;
    setSyncStatus("local");
    showToast("Shared server unreachable — working locally in this browser");
  }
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
    <td><div class="order-actions">
      <button class="row-action" data-edit-order="${escapeHTML(order.id)}">Edit</button>
      <button class="row-action" data-open-commitment="${escapeHTML(order.id)}">Open →</button>
      <button class="row-action danger-action" data-delete-order="${escapeHTML(order.id)}">Delete</button>
    </div></td>
  </tr>`;
}

function renderOrders() {
  const query = document.querySelector("#orderSearch").value.trim().toLowerCase();
  const visible = orders.filter((order) => Object.values(order).some((value) => String(value).toLowerCase().includes(query)));
  document.querySelector("#allOrders").innerHTML = visible.map(orderRow).join("") || '<tr><td colspan="6" class="muted-cell">No title orders match your search.</td></tr>';
  document.querySelector("#resultCount").textContent = `${visible.length} ${visible.length === 1 ? "order" : "orders"}`;
  document.querySelector("#recentOrders").innerHTML = orders.map(orderRow).join("") || '<tr><td colspan="6" class="muted-cell">No title orders yet. Create one to get started.</td></tr>';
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
  renderCommitmentView();
  const current = selectedOrder();
  if (current) syncAttachmentMeta(current);
}

function renderCommitmentView() {
  if (activeCommitmentSection !== "documents") {
    attachmentRenderSequence += 1;
    clearAttachmentUrls();
  }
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
    requirements: ["Schedule B · Requirements", "Add, edit, or remove each title requirement individually."],
    exceptions: ["Schedule B · Exceptions", "Add, edit, or remove each title exception individually."],
    "schedule-c": ["Schedule C · Additional provisions", "Add individually maintained provisions, pending matters, or notes for office review."],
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
    renderSectionAttachmentLists(order);
    updateDocumentEntrySummary();
    renderPreview(order);
    return;
  }
  if (activeCommitmentSection === "schedule-b") {
    container.innerHTML = `<div class="commitment-fields schedule-b-overview"><section><h3 class="section-title">Part I · Requirements</h3>${renderLineItems(order, "requirements")}</section><section><h3 class="section-title">Part II · Exceptions</h3>${renderLineItems(order, "exceptions")}</section></div>`;
    renderSectionAttachmentLists(order);
    renderPreview(order);
    return;
  }
  if (activeCommitmentSection === "schedule-c") {
    container.innerHTML = renderLineItems(order, "scheduleC");
    renderPreview(order);
    return;
  }
  if (activeCommitmentSection === "requirements" || activeCommitmentSection === "exceptions") {
    container.innerHTML = renderLineItems(order, activeCommitmentSection);
    renderSectionAttachmentLists(order);
    renderPreview(order);
    return;
  }
  container.innerHTML = `<div class="commitment-fields">${visibleSections.map((section, index) => {
    const sectionId = `schedule-a-${index}`;
    return `<section><h3 class="section-title">${section.title}</h3><div class="form-grid">${section.fields.map(fieldMarkup).join("")}</div>${renderSectionAttachments(sectionId, section.title)}</section>`;
  }).join("")}</div>`;
  renderSectionAttachmentLists(order);
  renderPreview(order);
}

function renderSectionAttachments(sectionId, title) {
  const uploadLabel = `Upload files for ${title}`;
  return `<div class="attachment-upload section-attachment-upload">
    <input type="file" hidden multiple accept="${ALLOWED_ATTACHMENT_TYPES}" data-upload-for="${escapeHTML(sectionId)}" aria-label="${escapeHTML(uploadLabel)}">
    <button class="button button-outline" type="button" data-choose-upload="${escapeHTML(sectionId)}">＋ Upload supporting files</button>
    <span class="document-caution">PDF, image, or office document · max 25 MB per file · stored in this browser</span>
  </div>
  <div class="document-attachments" data-attachments-for="${escapeHTML(sectionId)}"><span class="muted-cell">Loading attachments…</span></div>`;
}

function renderLineItems(order, section) {
  const isRequirement = section === "requirements";
  const isException = section === "exceptions";
  const key = section;
  const categories = isRequirement ? requirementCategories : isException ? exceptionCategories : scheduleCCategories;
  const title = isRequirement ? "Requirement" : isException ? "Exception" : "Provision";
  const items = order[key] ?? [];
  const examples = lineItemExamples[key] ?? {};
  const rows = items.map((item, index) => `<article class="line-item-card" data-item-id="${escapeHTML(item.id)}">
      <div class="line-item-number">${index + 1}</div>
      <div class="line-item-fields">
        <label>Category<select data-item-field="category" data-item-key="${key}" data-item-id="${escapeHTML(item.id)}">${categories.map((category) => `<option${item.category === category ? " selected" : ""}>${escapeHTML(category)}</option>`).join("")}</select></label>
        <label>${title} details<textarea rows="2" data-item-field="text" data-item-key="${key}" data-item-id="${escapeHTML(item.id)}" placeholder="Describe this ${title.toLowerCase()}…">${escapeHTML(item.text)}</textarea></label>
        <div class="wording-helper"><p>${escapeHTML(examples[item.category] || examples[categories[0]] || "")}</p><button class="text-button" type="button" data-insert-example="${escapeHTML(item.id)}" data-example-key="${key}">Use sample wording</button></div>
      </div>
      <button class="remove-item" type="button" data-remove-item="${escapeHTML(item.id)}" data-remove-key="${key}" aria-label="Remove ${title.toLowerCase()} ${index + 1}">×</button>
    </article>`).join("");
  const attachmentMarkup = isRequirement || isException
    ? renderSectionAttachments(`schedule-b-${key}`, isRequirement ? "Schedule B · Requirements" : "Schedule B · Exceptions")
    : "";
  return `<div class="commitment-fields item-editor">
    <div class="item-editor-intro"><span class="item-count">${items.length} ${items.length === 1 ? title.toLowerCase() : `${title.toLowerCase()}s`} · sample language is illustrative; verify approved wording</span><button class="button button-outline add-item-button" type="button" data-add-item="${key}">＋ Add ${title.toLowerCase()}</button></div>
    <div class="line-item-list">${rows || `<div class="empty-items"><span>＋</span><strong>No ${title.toLowerCase()}s added</strong><p>Add one item at a time; each item can be edited or removed individually.</p></div>`}</div>
    ${attachmentMarkup}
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
  const valueFor = (name) => (editingRecord ? editingRecord[name] : draftDocumentValues[name]);
  const attachmentId = editingRecord?.id || draftDocumentId;
  const typeOptions = documentTypes.flatMap((group) => group.types.map((type) => `<option value="${escapeHTML(type)}">${escapeHTML(type)}</option>`)).join("");
  const isKnownType = documentTypes.some((group) => group.types.includes(selectedType));
  const category = documentCategory(selectedType);
  const fields = isKnownType
    ? `<div class="document-entry-fields">
        <h3 class="section-title">Record details · ${escapeHTML(selectedType)}</h3>
        <div class="document-example"><p>${escapeHTML(documentExamples[category] || documentExamples.other)}</p><button class="text-button" type="button" data-insert-document-example="${escapeHTML(selectedType)}">Use example in search notes</button></div>
        <div class="form-grid">
          ${documentFieldMarkup(["recordingNumber", "Recording / instrument number", "text", "Book/page or instrument no."], valueFor("recordingNumber"))}
          ${documentFieldMarkup(["recordingDate", "Recording date", "date"], valueFor("recordingDate"))}
          ${documentFieldMarkup(["county", "Recording county", "text", order.county || "County"], valueFor("county"))}
          ${documentFieldMarkup(["state", "State", "text", order.state || "ST"], valueFor("state"))}
          ${(documentFields[category] ?? []).map((field) => documentFieldMarkup(field, valueFor(field[0]))).join("")}
          ${documentFieldMarkup(["notes", "Search notes / findings", "textarea", "Summarize what was found and its apparent relevance."], valueFor("notes"))}
        </div>
        <div class="document-live-summary" id="documentLiveSummary" aria-live="polite"></div>
        ${renderSectionAttachments(attachmentId, `${selectedType} document`)}
        <div class="document-entry-actions"><span class="document-caution">Confirm the recorded image and indexing before relying on this entry.</span><div class="document-entry-buttons">${editingRecord ? '<button class="button button-outline" type="button" data-cancel-document-edit>Cancel</button>' : ""}<button class="button button-primary" type="button" data-save-document="${escapeHTML(selectedType)}">${editingRecord ? "Save document changes" : "＋ Add document to search"}</button></div></div>
      </div>`
    : '<div class="document-select-hint">Start typing a document type and choose a suggestion to see relevant entry fields.</div>';
  const records = docs.map((record, index) => {
    const typeCategory = record.category || documentCategory(record.type);
    const displayFields = [
      ["recordingNumber", "Instrument #"], ["recordingDate", "Recording date"], ["county", "County"], ["state", "State"],
      ...(documentFields[typeCategory] ?? []).map(([name, label]) => [name, label]), ["notes", "Search notes"]
    ];
    const details = displayFields.filter(([name]) => record[name]).map(([name, label]) => `<span><b>${escapeHTML(label)}</b>${escapeHTML(record[name])}</span>`).join("");
    return `<article class="record-card" data-doc-card="${escapeHTML(record.id)}">
      <div class="record-card-top"><div><span class="record-number">RECORD ${index + 1}</span><h4>${escapeHTML(record.type)}</h4></div><div class="record-card-actions"><button class="text-button" type="button" data-edit-document="${escapeHTML(record.id)}">Edit</button><button class="remove-item" type="button" data-remove-document="${escapeHTML(record.id)}" aria-label="Remove ${escapeHTML(record.type)}">×</button></div></div>
      <div class="record-detail-grid">${details || '<span class="muted-cell">No details entered</span>'}</div>
      <div class="document-attachments" data-attachments-for="${escapeHTML(record.id)}"><span class="muted-cell">Loading attachments…</span></div>
      <div class="attachment-upload">
        <input type="file" hidden multiple accept="${ALLOWED_ATTACHMENT_TYPES}" data-upload-for="${escapeHTML(record.id)}">
        <button class="button button-outline" type="button" data-choose-upload="${escapeHTML(record.id)}">＋ Upload related files</button>
        <span class="document-caution">PDF, image, or office document · max 25 MB per file · stored in this browser</span>
      </div>
    </article>`;
  }).join("");
  const markup = `<div class="commitment-fields document-editor">
    <div class="package-banner">
      <div><strong>Optional combined PDF</strong><span>Choose attachments and optionally include this commitment report.</span></div>
      <button class="button button-outline" type="button" data-open-package>＋ Create PDF package</button>
    </div>
    <label class="document-type-label">Document type<input id="documentTypeSelect" type="search" list="documentTypeSuggestions" value="${escapeHTML(selectedType)}" placeholder="Type deed, mortgage, lien…" autocomplete="off" aria-describedby="documentTypeSuggestionHint"></label>
    <datalist id="documentTypeSuggestions">${typeOptions}</datalist>
    <p class="document-type-suggestion" id="documentTypeSuggestionHint" aria-live="polite">Start typing to see matching document types.</p>
    ${fields}
    <section class="search-records"><div class="records-heading"><h3 class="section-title">Search record</h3><span class="item-count">${docs.length} ${docs.length === 1 ? "document" : "documents"}</span></div>
      <div class="record-list">${records || '<div class="empty-items"><span>▤</span><strong>No documents recorded</strong><p>Add each relevant recorded instrument or supporting item found during the search.</p></div>'}</div>
    </section>
  </div>`;
  updateDocumentTypeSuggestions(selectedType);
  return markup;
}

function openLocalAttachmentDatabase() { return openAttachmentDatabase(); }

function openAttachmentDatabase() {
  if (!("indexedDB" in window)) return Promise.reject(new Error("This browser does not support local document storage."));
  if (attachmentDbPromise) return attachmentDbPromise;
  attachmentDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(ATTACHMENT_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(ATTACHMENT_STORE)) {
        const store = database.createObjectStore(ATTACHMENT_STORE, { keyPath: "id" });
        store.createIndex("orderId", "orderId", { unique: false });
        store.createIndex("documentId", "documentId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open local attachment storage."));
  });
  return attachmentDbPromise;
}

function attachmentRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Local attachment request failed."));
  });
}

async function getDocumentAttachments(documentId) {
  if (TitleDeskSync.serverMode) {
    const list = await TitleDeskSync.listFiles({ documentId });
    return list.map((meta) => {
      const url = TitleDeskSync.fileUrl(meta.id);
      return { ...meta, url, blob: { arrayBuffer: async () => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Could not download ${meta.name}.`);
        return response.arrayBuffer();
      } } };
    });
  }
  const database = await openAttachmentDatabase();
  const transaction = database.transaction(ATTACHMENT_STORE, "readonly");
  return attachmentRequest(transaction.objectStore(ATTACHMENT_STORE).index("documentId").getAll(documentId));
}

async function storeAttachment(orderId, documentId, file) {
  if (TitleDeskSync.serverMode) {
    await TitleDeskSync.uploadFile(orderId, documentId, file);
    return;
  }
  const database = await openAttachmentDatabase();
  const transaction = database.transaction(ATTACHMENT_STORE, "readwrite");
  const record = {
    id: `attachment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    orderId,
    documentId,
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
    uploadedAt: new Date().toISOString(),
    blob: file
  };
  await attachmentRequest(transaction.objectStore(ATTACHMENT_STORE).put(record));
}

async function deleteAttachmentsByIndex(indexName, key) {
  if (TitleDeskSync.serverMode) {
    await TitleDeskSync.deleteFiles({ [indexName]: key });
    return;
  }
  const database = await openAttachmentDatabase();
  const transaction = database.transaction(ATTACHMENT_STORE, "readwrite");
  const store = transaction.objectStore(ATTACHMENT_STORE);
  const request = store.index(indexName).openCursor(IDBKeyRange.only(key));
  await new Promise((resolve, reject) => {
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) {
        resolve();
        return;
      }
      cursor.delete();
      cursor.continue();
    };
    request.onerror = () => reject(request.error || new Error("Could not remove local attachments."));
    transaction.onabort = () => reject(transaction.error || new Error("Attachment removal was cancelled."));
  });
}

async function deleteAttachment(attachmentId) {
  if (TitleDeskSync.serverMode) {
    await TitleDeskSync.deleteFile(attachmentId);
    return;
  }
  const database = await openAttachmentDatabase();
  const transaction = database.transaction(ATTACHMENT_STORE, "readwrite");
  await attachmentRequest(transaction.objectStore(ATTACHMENT_STORE).delete(attachmentId));
}

function formatFileSize(size) {
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function clearAttachmentUrls() {
  for (const url of attachmentUrls) URL.revokeObjectURL(url);
  attachmentUrls.clear();
}

async function renderAttachmentLists(order, sequence) {
  try {
    const targets = [...document.querySelectorAll("[data-attachments-for]")];
    for (const target of targets) {
      const attachmentKey = target.dataset.attachmentsFor;
      const attachments = await getDocumentAttachments(attachmentKey);
      if (sequence !== attachmentRenderSequence || selectedOrderId !== order.id) return;
      if (!attachments.length) {
        target.innerHTML = '<span class="muted-cell">No files attached yet.</span>';
        continue;
      }
      target.innerHTML = attachments.map((attachment) => {
        const url = attachment.url || URL.createObjectURL(attachment.blob);
        if (!attachment.url) attachmentUrls.add(url);
        return `<div class="attachment-row">
          <a href="${url}" download="${escapeHTML(attachment.name)}">${escapeHTML(attachment.name)}</a>
          <span>${formatFileSize(attachment.size)}</span>
          <button class="text-button danger-action" type="button" data-remove-attachment="${escapeHTML(attachment.id)}">Remove</button>
        </div>`;
      }).join("");
    }
  } catch (error) {
    console.error("Could not load document attachments.", error);
    showToast(`Could not load attachments: ${error.message}`);
  }
}

function renderSectionAttachmentLists(order) {
  const sequence = ++attachmentRenderSequence;
  clearAttachmentUrls();
  renderAttachmentLists(order, sequence);
}

function updateDocumentTypeSuggestions(value) {
  const hint = document.querySelector("#documentTypeSuggestionHint");
  if (!hint) return;
  const query = value.trim().toLowerCase();
  const matchingTypes = documentTypes.flatMap((group) => group.types)
    .filter((type) => type.toLowerCase().includes(query));
  const exactType = documentTypes.flatMap((group) => group.types).find((type) => type.toLowerCase() === query);
  if (exactType) {
    const category = documentCategory(exactType);
    hint.textContent = `Suggested review prompt: ${documentExamples[category] || documentExamples.other}`;
  } else if (query && matchingTypes.length) {
    hint.textContent = `Matching document types: ${matchingTypes.slice(0, 5).join(" · ")}${matchingTypes.length > 5 ? " · …" : ""}`;
  } else if (query) {
    hint.textContent = "No matching document type. Try deed, mortgage, lien, easement, tax, or survey.";
  } else {
    hint.textContent = "Start typing to see matching document types.";
  }
}

async function uploadDocumentFiles(input) {
  const order = selectedOrder();
  const documentId = input.dataset.uploadFor;
  const files = [...(input.files ?? [])];
  if (!order || !files.length) return;
  let uploaded = 0;
  for (const file of files) {
    if (file.size > MAX_ATTACHMENT_SIZE) {
      showToast(`${file.name} is larger than 25 MB and was skipped`);
      continue;
    }
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !ALLOWED_ATTACHMENT_TYPES.split(",").some((type) => type === `.${extension}`)) {
      showToast(`${file.name} is not an allowed document type`);
      continue;
    }
    try {
      await storeAttachment(order.id, documentId, file);
      uploaded += 1;
    } catch (error) {
      console.error("Could not save an uploaded document.", error);
      showToast(`Could not save ${file.name}: ${error.message}`);
    }
  }
  input.value = "";
  renderCommitment();
  if (uploaded) {
    const target = input.dataset.uploadFor.startsWith("schedule-") ? "section" : "document";
    showToast(`${uploaded} file${uploaded === 1 ? "" : "s"} uploaded to this ${target}`);
  }
}

function updateDocumentEntrySummary() {
  const summary = document.querySelector("#documentLiveSummary");
  if (!summary) return;
  const fields = [...document.querySelectorAll("#commitmentFields [name^='document-']")]
    .map((field) => [field.labels?.[0]?.childNodes[0]?.textContent?.trim() || field.name.replace("document-", ""), field.value.trim()])
    .filter(([, value]) => value);
  summary.innerHTML = fields.length
    ? `<strong>Entry preview</strong><span>${fields.map(([label, value]) => `<b>${escapeHTML(label)}:</b> ${escapeHTML(value)}`).join(" · ")}</span>`
    : '<span>Enter document details to preview the search entry here.</span>';
}

function packageFileType(fileName) {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "pdf") return "pdf";
  if (extension === "jpg" || extension === "jpeg") return "jpg";
  if (extension === "png") return "png";
  return null;
}

async function openPdfPackageDialog() {
  const order = selectedOrder();
  if (!order) {
    showToast("Select a title order before creating a package");
    return;
  }
  const list = document.querySelector("#packageFilesList");
  const status = document.querySelector("#packageStatus");
  const submit = document.querySelector("#buildPdfPackage");
  list.innerHTML = '<p class="muted-cell">Loading this order’s attachments…</p>';
  status.textContent = "";
  submit.disabled = true;
  document.querySelector("#includePackageReport").checked = true;
  document.querySelector("#pdfPackageDialog").showModal();
  try {
    const manifest = [];
    for (const record of order.searchDocuments ?? []) {
      const attachments = await getDocumentAttachments(record.id);
      for (const attachment of attachments) {
        manifest.push({ ...attachment, documentType: record.type, packageType: packageFileType(attachment.name) });
      }
    }
    if (selectedOrderId !== order.id) return;
    list.innerHTML = manifest.length
      ? manifest.map((file) => `<label class="package-file-row${file.packageType ? "" : " unsupported"}">
          <input type="checkbox" name="packageAttachment" value="${escapeHTML(file.id)}"${file.packageType ? " checked" : " disabled"}>
          <span class="package-file-info"><strong>${escapeHTML(file.name)}</strong><small>${escapeHTML(file.documentType)} · ${formatFileSize(file.size)}</small></span>
          <span class="package-file-type">${file.packageType ? file.packageType.toUpperCase() : "Not supported"}</span>
        </label>`).join("")
      : '<div class="empty-items"><span>▤</span><strong>No files attached</strong><p>You can still create a report-only PDF by keeping the report option selected.</p></div>';
    const supported = manifest.filter((file) => file.packageType).length;
    const unsupported = manifest.length - supported;
    document.querySelector("#packageFileCount").textContent =
      `${supported} supported${unsupported ? ` · ${unsupported} unsupported` : ""}`;
    status.textContent = unsupported ? `${unsupported} attachment${unsupported === 1 ? "" : "s"} will be skipped because the format can’t be merged here.` : "";
    updatePackageButton();
  } catch (error) {
    console.error("Could not load attachments for PDF package.", error);
    list.innerHTML = '<p class="package-error">Could not load attachments for this order.</p>';
    status.textContent = error.message;
    updatePackageButton();
  }
}

function updatePackageButton() {
  const includeReport = document.querySelector("#includePackageReport").checked;
  const selectedFiles = document.querySelectorAll('#packageFilesList input[name="packageAttachment"]:checked').length;
  document.querySelector("#buildPdfPackage").disabled = !includeReport && !selectedFiles;
}

function pdfSafeText(value) {
  return String(value ?? "")
    .replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-").replace(/…/g, "...")
    .replace(/[^\x20-\x7E]/g, " ");
}

function commitmentItemsForPackage(items) {
  const values = Array.isArray(items) ? items : String(items || "").split(/\r?\n/).map((text) => ({ text }));
  return values.filter((item) => String(item.text || "").trim())
    .map((item, index) => `${index + 1}. ${item.category ? `${item.category}: ` : ""}${item.text}`);
}

async function addCommitmentReportToPdf(pdf, order, library) {
  const { StandardFonts, rgb } = library;
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pageSize = [612, 792];
  const margin = 52;
  let page;
  let y;

  const newPage = () => {
    page = pdf.addPage(pageSize);
    y = pageSize[1] - margin;
    return page;
  };
  const ensureRoom = (height) => {
    if (!page || y - height < margin) newPage();
  };
  const wrap = (text, font, size, maxWidth) => {
    const words = pdfSafeText(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !line) line = candidate;
      else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
    return lines;
  };
  const drawParagraph = (text, { font = regular, size = 10, indent = 0, color = rgb(0.16, 0.23, 0.26), gap = 3 } = {}) => {
    const maxWidth = pageSize[0] - margin * 2 - indent;
    const lines = pdfSafeText(text).split(/\r?\n/).flatMap((line) => wrap(line, font, size, maxWidth));
    for (const line of lines) {
      ensureRoom(size + gap);
      page.drawText(line, { x: margin + indent, y, size, font, color });
      y -= size + gap;
    }
  };
  const drawSection = (title, lines) => {
    ensureRoom(34);
    y -= 8;
    drawParagraph(title.toUpperCase(), { font: bold, size: 10, color: rgb(0.09, 0.37, 0.34), gap: 5 });
    const content = lines.length ? lines : ["Not provided"];
    for (const line of content) drawParagraph(line, { indent: 8 });
  };
  const reportItems = (items) => commitmentItemsForPackage(items);

  newPage();
  page.drawText("TITLE DESK", {
    x: margin, y, size: 19, font: bold, color: rgb(0.09, 0.26, 0.29)
  });
  y -= 26;
  drawParagraph("SAMPLE TITLE COMMITMENT REPORT", { font: bold, size: 13, color: rgb(0.09, 0.26, 0.29), gap: 12 });
  for (const [label, value] of [
    ["Commitment", order.commitmentNumber], ["Effective date", order.effectiveDate],
    ["Transaction", order.transactionType], ["Order status", order.searchStatus],
    ["Property", order.property], ["City / County / State", [order.city, order.county, order.state].filter(Boolean).join(", ")],
    ["Parcel / tax ID", order.parcel], ["Client", order.client]
  ]) drawParagraph(`${label}: ${value || "—"}`, { size: 9, gap: 4 });

  drawSection("Schedule A · Current vesting / record owner", order.owner ? [order.owner] : []);
  drawSection("Schedule A · Proposed owner-policy insured / amount", [[order.buyer, order.ownerPolicyAmount].filter((value) => value && value !== "—").join(" · ")].filter(Boolean));
  drawSection("Schedule A · Proposed lender-policy insured / amount", [[order.lender, order.loanAmount].filter((value) => value && value !== "—").join(" · ")].filter(Boolean));
  drawSection("Schedule A · Legal description", order.legalDescription ? [order.legalDescription] : []);
  drawSection("Schedule B · Part I · Requirements", reportItems(order.requirements));
  drawSection("Schedule B · Part II · Exceptions", reportItems(order.exceptions));
  drawSection("Schedule C · Additional provisions", reportItems(order.scheduleC));
  const labels = documentFieldLabels();
  const docLines = (order.searchDocuments || []).map((record, index) => {
    const details = Object.entries(record)
      .filter(([name, value]) => !["id", "type", "category"].includes(name) && String(value || "").trim())
      .map(([name, value]) => `${labels[name] || name}: ${value}`).join(" | ");
    const files = (order.attachmentFiles?.[record.id] || []).map((file) => file.name).join("; ");
    return `${index + 1}. ${record.type}${details ? ` - ${details}` : ""}${files ? ` [Files: ${files}]` : ""}`;
  });
  drawSection("Search documents", docLines);
  y -= 10;
  drawParagraph("Sample only. This is not an insurance commitment, legal instrument, or substitute for an approved underwriter form.", { font: bold, size: 8 });
}

async function addAttachmentToPdf(pdf, attachment, library) {
  const bytes = await attachment.blob.arrayBuffer();
  const type = packageFileType(attachment.name);
  if (type === "pdf") {
    let source;
    try {
      source = await library.PDFDocument.load(bytes);
    } catch (error) {
      throw new Error(`Could not read ${attachment.name} as a PDF: ${error.message}`);
    }
    const copiedPages = await pdf.copyPages(source, source.getPageIndices());
    copiedPages.forEach((page) => pdf.addPage(page));
    return;
  }

  let image;
  try {
    image = type === "jpg" ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
  } catch (error) {
    throw new Error(`Could not read ${attachment.name} as an image: ${error.message}`);
  }
  const page = pdf.addPage([612, 792]);
  const margin = 42;
  const heading = `${attachment.documentType}: ${pdfSafeText(attachment.name)}`;
  const nameFont = await pdf.embedFont(library.StandardFonts.HelveticaBold);
  const name = heading.length > 95 ? `${heading.slice(0, 92)}...` : heading;
  page.drawText(name, { x: margin, y: 752, size: 9, font: nameFont, maxWidth: 528 });
  const bounds = image.scale(1);
  const scale = Math.min((612 - margin * 2) / bounds.width, (720 - margin * 2) / bounds.height);
  const width = bounds.width * scale;
  const height = bounds.height * scale;
  page.drawImage(image, {
    x: (612 - width) / 2,
    y: margin + (700 - height) / 2,
    width,
    height
  });
}

async function loadPdfLibrary() {
  if (window.PDFLib) return window.PDFLib;
  if (!window.pdfLibPromise) {
    const sources = [
      "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js",
      "https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js"
    ];
    window.pdfLibPromise = (async () => {
      for (const source of sources) {
        try {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = source;
            script.async = true;
            script.onload = () => window.PDFLib ? resolve() : reject(new Error("PDF library did not initialize."));
            script.onerror = () => reject(new Error("PDF library source could not be reached."));
            document.head.append(script);
          });
          return window.PDFLib;
        } catch {
          document.querySelectorAll('script[src^="https://cdn.jsdelivr.net/npm/pdf-lib"], script[src^="https://unpkg.com/pdf-lib"]')
            .forEach((script) => script.remove());
        }
      }
      throw new Error("Could not load the PDF library from the available sources. Check your internet connection and try again.");
    })();
  }
  try {
    return await window.pdfLibPromise;
  } catch (error) {
    window.pdfLibPromise = null;
    throw error;
  }
}

async function createPdfPackage(event) {
  event.preventDefault();
  const order = selectedOrder();
  if (!order) return;
  const includeReport = document.querySelector("#includePackageReport").checked;
  const selectedIds = new Set([...document.querySelectorAll('#packageFilesList input[name="packageAttachment"]:checked')].map((input) => input.value));
  if (!includeReport && !selectedIds.size) {
    updatePackageButton();
    return;
  }
  const button = document.querySelector("#buildPdfPackage");
  const status = document.querySelector("#packageStatus");
  button.disabled = true;
  button.textContent = "Building package…";
  status.textContent = "Preparing the selected files in your browser…";
  try {
    const library = await loadPdfLibrary();
    const pdf = await library.PDFDocument.create();
    pdf.setTitle(`Title package ${order.id}`);
    pdf.setSubject(`${order.property} - sample title commitment and selected documents`);
    if (includeReport) await addCommitmentReportToPdf(pdf, order, library);
    for (const record of order.searchDocuments ?? []) {
      const attachments = await getDocumentAttachments(record.id);
      for (const attachment of attachments.sort((first, second) => first.uploadedAt.localeCompare(second.uploadedAt))) {
        if (selectedIds.has(attachment.id)) {
          await addAttachmentToPdf(pdf, { ...attachment, documentType: record.type }, library);
        }
      }
    }
    const bytes = await pdf.save();
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `title-package-${order.id.toLowerCase()}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    document.querySelector("#pdfPackageDialog").close();
    showToast("PDF package created and downloaded");
  } catch (error) {
    console.error("Could not create the PDF package.", error);
    status.textContent = error.message || "Could not create the PDF package.";
    showToast("PDF package could not be created; review the message in the package dialog.");
  } finally {
    button.textContent = "Create PDF package";
    updatePackageButton();
  }
}

function addLineItem(key) {
  const categories = key === "requirements" ? requirementCategories : key === "exceptions" ? exceptionCategories : scheduleCCategories;
  const order = selectedOrder();
  if (!order) return;
  const item = makeItem("", categories[0]);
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
      id: draftDocumentId || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      category: documentCategory(type),
      ...fields
    });
  }
  editingDocumentId = null;
  draftDocumentId = null;
  draftDocumentValues = {};
  selectedDocumentType = "";
  persistOrders();
  renderOrders();
  renderCommitment();
  showToast(wasEditing ? `${type} updated` : `${type} added to search record`);
}

const baseDocumentLabels = { recordingNumber: "Instrument #", recordingDate: "Recording date", county: "County", state: "State", notes: "Search notes" };

function documentFieldLabels() {
  const labels = { ...baseDocumentLabels };
  for (const fields of Object.values(documentFields)) for (const [name, label] of fields) labels[name] = label;
  return labels;
}

function currentDraftDocument() {
  if (activeCommitmentSection !== "documents" || editingDocumentId) return null;
  if (!draftDocumentId || !documentTypes.some((group) => group.types.includes(selectedDocumentType))) return null;
  const fields = Object.fromEntries([...document.querySelectorAll("#commitmentFields [name^='document-']")]
    .map((field) => [field.name.replace(/^document-/, ""), field.value.trim()]));
  return { id: draftDocumentId, type: selectedDocumentType, ...fields };
}

function reportOrder(order) {
  return { ...order, draftDocument: currentDraftDocument(), documentFieldLabels: documentFieldLabels() };
}

function renderPreview(order) {
  const view = reportOrder(order);
  const markup = TitleDeskReport.markup(view);
  document.querySelector("#reportPreview").innerHTML = markup;
  document.querySelector("#printReport").innerHTML = markup;
  previewChannel?.postMessage({ type: "update", order: view });
}

let persistTimer;
function persistSoon() {
  window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(persistOrders, 250);
}

async function syncAttachmentMeta(order) {
  if (TitleDeskSync.serverMode) return; // the server keeps attachmentFiles current and pushes changes
  try {
    const database = await openAttachmentDatabase();
    const transaction = database.transaction(ATTACHMENT_STORE, "readonly");
    const all = await attachmentRequest(transaction.objectStore(ATTACHMENT_STORE).index("orderId").getAll(order.id));
    const map = {};
    for (const file of all.sort((first, second) => first.uploadedAt.localeCompare(second.uploadedAt))) {
      (map[file.documentId] ||= []).push({ name: file.name, size: file.size });
    }
    if (JSON.stringify(map) !== JSON.stringify(order.attachmentFiles || {})) {
      order.attachmentFiles = map;
      persistOrders();
      if (selectedOrderId === order.id) renderPreview(order);
    }
  } catch (error) {
    console.error("Could not read attachment list for the report.", error);
  }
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
  if (editingOrderId) {
    const order = orders.find((record) => record.id === editingOrderId);
    if (!order) {
      showToast("That order no longer exists.");
      return;
    }
    Object.assign(order, values, { updated: "Just now" });
    persistOrders();
    form.reset();
    editingOrderId = null;
    document.querySelector("#newOrderDialog").close();
    setOrderDialogMode(false);
    renderOrders();
    showToast(`${order.id} updated`);
    return;
  }
  const nextNumber = Math.max(1048, ...orders.map((order) => Number(order.id.replace(/\D/g, "")) || 0)) + 1;
  const order = {
    id: `TD-${nextNumber}`, ...values, city: "", parcel: "", buyer: "", lender: "—", loanAmount: "—", ownerPolicyAmount: "—",
    effectiveDate: new Date().toISOString().slice(0, 10), commitmentNumber: `TD-${nextNumber}-C`,
    transactionType: "Purchase", searchStatus: "Search in progress", updated: "Just now", legalDescription: "",
    requirements: [], exceptions: [], scheduleC: [], searchDocuments: []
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

function setOrderDialogMode(editing) {
  document.querySelector("#orderDialogEyebrow").textContent = editing ? "EDIT ORDER" : "NEW WORK";
  document.querySelector("#orderDialogTitle").textContent = editing ? "Edit title order" : "Create title order";
  document.querySelector("#orderDialogDescription").textContent = editing
    ? "Update the basic order details. Use the commitment workspace for all other order fields."
    : "Add a sample order to your local workspace.";
  document.querySelector("#createOrderSubmit").textContent = editing ? "Save order" : "Create order";
}

function openOrderEditor(orderId) {
  const order = orders.find((record) => record.id === orderId);
  if (!order) return;
  editingOrderId = orderId;
  setOrderDialogMode(true);
  const form = document.querySelector("#newOrderForm");
  for (const name of ["property", "county", "state", "client", "owner"]) {
    form.elements.namedItem(name).value = order[name] ?? "";
  }
  document.querySelector("#newOrderDialog").showModal();
}

function requestOrderDelete(orderId) {
  const order = orders.find((record) => record.id === orderId);
  if (!order) return;
  pendingDeleteOrderId = orderId;
  document.querySelector("#deleteOrderDescription").textContent =
    `Delete ${order.id} · ${order.property}? Its locally stored attachments will also be removed from this browser.`;
  document.querySelector("#deleteOrderDialog").showModal();
}

async function deletePendingOrder() {
  const order = orders.find((record) => record.id === pendingDeleteOrderId);
  if (!order) {
    document.querySelector("#deleteOrderDialog").close();
    return;
  }
  try {
    await deleteAttachmentsByIndex("orderId", order.id);
  } catch (error) {
    console.error("Could not remove attachments for deleted order.", error);
    showToast(`Could not delete order: ${error.message}`);
    return;
  }
  orders = orders.filter((record) => record.id !== order.id);
  if (selectedOrderId === order.id) selectedOrderId = orders[0]?.id ?? null;
  pendingDeleteOrderId = null;
  persistOrders();
  document.querySelector("#deleteOrderDialog").close();
  renderOrders();
  if (activeView === "commitment") renderCommitment();
  showToast(`${order.id} deleted`);
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
function openNewOrderDialog() {
  editingOrderId = null;
  document.querySelector("#newOrderForm").reset();
  setOrderDialogMode(false);
  document.querySelector("#newOrderDialog").showModal();
}

document.querySelector("#newOrderButton").addEventListener("click", openNewOrderDialog);
document.querySelector("#newOrderButton2").addEventListener("click", openNewOrderDialog);
document.querySelector("#orderSearch").addEventListener("input", renderOrders);
document.querySelector("#commitmentForm").addEventListener("submit", saveCommitment);
document.querySelector("#newOrderForm").addEventListener("submit", createOrder);
document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => {
  document.querySelector("#newOrderDialog").close();
  editingOrderId = null;
  document.querySelector("#newOrderForm").reset();
  setOrderDialogMode(false);
}));
document.querySelectorAll("[data-close-delete]").forEach((button) => button.addEventListener("click", () => {
  pendingDeleteOrderId = null;
  document.querySelector("#deleteOrderDialog").close();
}));
document.querySelector("#confirmDeleteOrder").addEventListener("click", deletePendingOrder);
document.querySelector("#commitmentFields").addEventListener("input", (event) => {
  if (event.target.id === "documentTypeSelect") {
    updateDocumentTypeSuggestions(event.target.value);
    return;
  }
  const order = selectedOrder();
  const itemField = event.target.dataset.itemField;
  if (itemField) {
    const itemId = event.target.dataset.itemId;
    const key = event.target.dataset.itemKey;
    for (const itemKey of key ? [key] : ["requirements", "exceptions", "scheduleC"]) {
      const item = order?.[itemKey]?.find((record) => record.id === itemId);
      if (item) item[itemField] = event.target.value;
    }
    if (itemField === "text") { renderPreview(order); persistSoon(); }
    return;
  }
  if (event.target.name?.startsWith("document-")) {
    draftDocumentValues[event.target.name.replace(/^document-/, "")] = event.target.value;
    updateDocumentEntrySummary();
    if (order) renderPreview(order);
    return;
  }
  if (!order || !event.target.name) return;
  order[event.target.name] = event.target.value;
  renderPreview(order);
  persistSoon();
});
document.querySelector("#commitmentFields").addEventListener("change", (event) => {
  if (event.target.id === "documentTypeSelect") {
    const order = selectedOrder();
    if (editingDocumentId && order?.searchDocuments.find((record) => record.id === editingDocumentId)?.type !== event.target.value) {
      editingDocumentId = null;
      draftDocumentId = null;
    }
    if (event.target.value.trim() !== selectedDocumentType) draftDocumentValues = {};
    selectedDocumentType = event.target.value.trim();
    if (selectedDocumentType && !editingDocumentId && documentTypes.some((group) => group.types.includes(selectedDocumentType))) {
      draftDocumentId ||= `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    } else if (!selectedDocumentType) {
      draftDocumentId = null;
    }
    window.setTimeout(renderCommitment, 0);
    return;
  }
  if (event.target.dataset.itemField === "category") {
    const order = selectedOrder();
    const itemId = event.target.dataset.itemId;
    const key = event.target.dataset.itemKey;
    for (const itemKey of key ? [key] : ["requirements", "exceptions", "scheduleC"]) {
      const item = order?.[itemKey]?.find((record) => record.id === itemId);
      if (item) item.category = event.target.value;
    }
    persistOrders();
    renderCommitment();
    return;
  }
  if (event.target.name?.startsWith("document-")) return;
  if (event.target.name) {
    const order = selectedOrder();
    if (order) {
      order[event.target.name] = event.target.value;
      renderPreview(order);
      persistOrders();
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
  const packageButton = event.target.closest("[data-open-package]");
  if (packageButton) openPdfPackageDialog();
  const editOrderButton = event.target.closest("[data-edit-order]");
  if (editOrderButton) openOrderEditor(editOrderButton.dataset.editOrder);
  const deleteOrderButton = event.target.closest("[data-delete-order]");
  if (deleteOrderButton) requestOrderDelete(deleteOrderButton.dataset.deleteOrder);
  const addItemButton = event.target.closest("[data-add-item]");
  if (addItemButton) addLineItem(addItemButton.dataset.addItem);
  const useExampleButton = event.target.closest("[data-insert-example]");
  if (useExampleButton) {
    const order = selectedOrder();
    const key = useExampleButton.dataset.exampleKey;
    const item = order?.[key]?.find((record) => record.id === useExampleButton.dataset.insertExample);
    if (item) {
      const categoryExamples = lineItemExamples[key] ?? {};
      const categories = key === "requirements" ? requirementCategories : key === "exceptions" ? exceptionCategories : scheduleCCategories;
      item.text = categoryExamples[item.category] || categoryExamples[categories[0]] || "";
      persistOrders();
      renderCommitment();
      showToast("Sample wording inserted; review and edit before use");
    }
  }
  const documentExampleButton = event.target.closest("[data-insert-document-example]");
  if (documentExampleButton) {
    const notes = document.querySelector('[name="document-notes"]');
    const category = documentCategory(documentExampleButton.dataset.insertDocumentExample);
    if (notes) {
      notes.value = documentExamples[category] || documentExamples.other;
      notes.dispatchEvent(new Event("input", { bubbles: true }));
      notes.focus();
    }
  }
  const removeItemButton = event.target.closest("[data-remove-item]");
  if (removeItemButton) {
    const order = selectedOrder();
    const key = removeItemButton.dataset.removeKey;
    if (order && key) order[key] = order[key].filter((item) => item.id !== removeItemButton.dataset.removeItem);
    if (order) persistOrders();
    renderCommitment();
  }
  const saveDocumentButton = event.target.closest("[data-save-document]");
  if (saveDocumentButton) saveSearchDocument(saveDocumentButton.dataset.saveDocument);
  const editDocumentButton = event.target.closest("[data-edit-document]");
  if (editDocumentButton) {
    const record = selectedOrder()?.searchDocuments.find((item) => item.id === editDocumentButton.dataset.editDocument);
    if (record) {
      editingDocumentId = record.id;
      draftDocumentId = null;
      selectedDocumentType = record.type;
      draftDocumentValues = {};
      renderCommitment();
    }
  }
  const cancelDocumentEditButton = event.target.closest("[data-cancel-document-edit]");
  if (cancelDocumentEditButton) {
    editingDocumentId = null;
    draftDocumentId = null;
    draftDocumentValues = {};
    selectedDocumentType = "";
    renderCommitment();
  }
  const removeDocumentButton = event.target.closest("[data-remove-document]");
  if (removeDocumentButton) {
    const order = selectedOrder();
    deleteAttachmentsByIndex("documentId", removeDocumentButton.dataset.removeDocument).then(() => {
      order.searchDocuments = order.searchDocuments.filter((item) => item.id !== removeDocumentButton.dataset.removeDocument);
      if (editingDocumentId === removeDocumentButton.dataset.removeDocument) {
        editingDocumentId = null;
        draftDocumentId = null;
        selectedDocumentType = "";
      }
      persistOrders();
      renderCommitment();
    }).catch((error) => {
      console.error("Could not remove attachments for document.", error);
      showToast(`Could not remove document attachments: ${error.message}`);
    });
  }
  const uploadButton = event.target.closest("[data-choose-upload]");
  if (uploadButton) {
    const input = [...document.querySelectorAll("[data-upload-for]")]
      .find((element) => element.dataset.uploadFor === uploadButton.dataset.chooseUpload);
    input?.click();
  }
  const removeAttachmentButton = event.target.closest("[data-remove-attachment]");
  if (removeAttachmentButton) {
    deleteAttachment(removeAttachmentButton.dataset.removeAttachment).catch((error) => {
      console.error("Could not remove the attachment.", error);
      showToast(`Could not remove attachment: ${error.message}`);
    }).then(() => {
      attachmentUrls.forEach((url) => URL.revokeObjectURL(url));
      attachmentUrls.clear();
      renderCommitment();
    });
  }
});
document.querySelector("#commitmentFields").addEventListener("change", (event) => {
  if (event.target.matches("[data-upload-for]")) uploadDocumentFiles(event.target);
});
document.querySelector("#pdfPackageForm").addEventListener("submit", createPdfPackage);
document.querySelector("#packageFilesList").addEventListener("change", updatePackageButton);
document.querySelector("#includePackageReport").addEventListener("change", updatePackageButton);
document.querySelectorAll("[data-close-package]").forEach((button) => button.addEventListener("click", () => {
  document.querySelector("#pdfPackageDialog").close();
}));

renderOrders();
setSyncStatus("local");
startSharedMode();
previewChannel?.addEventListener("message", (event) => {
  if (event.data?.type === "preview-ready") {
    const order = orders.find((record) => record.id === event.data.orderId);
    if (order) previewChannel.postMessage({ type: "update", order: reportOrder(order) });
  }
});
