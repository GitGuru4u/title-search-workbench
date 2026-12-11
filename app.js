const STORAGE_KEY = "title-desk-orders-v1";
const previewChannel = "BroadcastChannel" in window ? new BroadcastChannel("title-desk-live-preview") : null;

const sampleOrders = [
  {
    id: "TD-1048", property: "214 Cedar Avenue", city: "Lakeview", county: "King", state: "WA",
    client: "Northstar Closing", owner: "Morgan Ellis", buyer: "Taylor Reed", lender: "Evergreen Credit Union",
    parcel: "092304-1170", loanAmount: "$385,000", effectiveDate: "2026-12-10", commitmentNumber: "TD-1048-C",
    ownerPolicyAmount: "$450,000", transactionType: "Purchase", searchStatus: "Search in progress", updated: "Today", legalDescription: "Lot 12, Block 4, Cedar Heights, according to the plat recorded in Volume 18 of Plats, Page 42.",
    requirements: "1. Provide evidence of authority for the current vested owner.\n2. Record deed conveying the estate to the proposed insured.",
    exceptions: "1. Taxes and assessments not yet due and payable.\n2. Easements and restrictions shown on the recorded plat."
  },
  {
    id: "TD-1047", property: "88 Willow Creek Road", city: "Fairmont", county: "Pierce", state: "WA",
    client: "Summit Property Group", owner: "Willow Creek Holdings LLC", buyer: "Sample Buyer LLC", lender: "—",
    parcel: "560812-0042", loanAmount: "—", effectiveDate: "2026-12-09", commitmentNumber: "TD-1047-C",
    ownerPolicyAmount: "—", transactionType: "Purchase", searchStatus: "Needs review", updated: "Yesterday", legalDescription: "A portion of the Northeast quarter of Section 8, Township 20 North, Range 4 East, W.M., Pierce County, Washington.",
    requirements: "1. Confirm entity status and signing authority for the vested owner.",
    exceptions: "1. General taxes for the current year, not yet due.\n2. Rights of parties in possession, if any."
  },
  {
    id: "TD-1046", property: "603 Harbor Street", city: "Bayside", county: "Snohomish", state: "WA",
    client: "Harbor Home Lending", owner: "Avery Chen", buyer: "Avery Chen", lender: "Harbor Home Lending",
    parcel: "004921-0088", loanAmount: "$512,500", effectiveDate: "2026-12-08", commitmentNumber: "TD-1046-C",
    ownerPolicyAmount: "—", transactionType: "Refinance", searchStatus: "Commitment ready", updated: "Dec 8", legalDescription: "Lot 7, Harbor View Addition, as recorded in Volume 31 of Plats, Page 15, records of Snohomish County, Washington.",
    requirements: "1. Obtain and record satisfaction of the existing deed of trust.",
    exceptions: "1. Easements, covenants, conditions and restrictions of record.\n2. Matters disclosed by an accurate survey."
  }
];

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
    fields: [["requirements", "Requirements — one item per line", "textarea", "span-2"]]
  },
  {
    key: "exceptions",
    title: "Schedule B · Exceptions (Part II)",
    fields: [["exceptions", "Exceptions — one item per line", "textarea", "span-2"]]
  }
];

let orders = loadOrders();
let activeView = "dashboard";
let activeCommitmentSection = "schedule-a";
let selectedOrderId = orders[0]?.id ?? null;
let toastTimer;

function loadOrders() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return structuredClone(sampleOrders);
  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError("Saved title orders must be a list.");
    return parsed;
  } catch (error) {
    console.error("Could not read saved title orders; using sample data.", error);
    return structuredClone(sampleOrders);
  }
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
    requirements: ["Schedule B · Requirements", "Add each requirement as a separate line item."],
    exceptions: ["Schedule B · Exceptions", "Add each exception as a separate line item."]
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
  container.innerHTML = `<div class="commitment-fields">${visibleSections.map((section) => `<section><h3 class="section-title">${section.title}</h3><div class="form-grid">${section.fields.map(fieldMarkup).join("")}</div></section>`).join("")}</div>`;
  renderPreview(order);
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
  for (const [key, value] of new FormData(event.currentTarget).entries()) order[key] = String(value).trim();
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
    transactionType: "Purchase", searchStatus: "Search in progress", updated: "Just now", legalDescription: "", requirements: "", exceptions: ""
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
  if (!order || !event.target.name) return;
  order[event.target.name] = event.target.value;
  renderPreview(order);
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
});

renderOrders();
previewChannel?.addEventListener("message", (event) => {
  if (event.data?.type === "preview-ready") {
    const order = orders.find((record) => record.id === event.data.orderId);
    if (order) previewChannel.postMessage({ type: "update", order });
  }
});
