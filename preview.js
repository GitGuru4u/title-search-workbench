const PREVIEW_STORAGE_KEY = "title-desk-orders-v1";
const previewChannel = "BroadcastChannel" in window ? new BroadcastChannel("title-desk-live-preview") : null;
const requestedOrderId = decodeURIComponent(window.location.hash.slice(1));
const documentContainer = document.querySelector("#previewDocument");
const syncStatus = document.querySelector("#syncStatus");
const previewState = document.querySelector("#previewState");

let showOrder = function (order, live) {
  if (!order) return;
  documentContainer.innerHTML = TitleDeskReport.markup(order);
  syncStatus.innerHTML = `<span class="live-dot"></span> ${live ? "Live · synced" : "Saved preview"}`;
  previewState.textContent = `${order.id} · ${order.property}`;
};

function loadSavedOrder() {
  const records = JSON.parse(localStorage.getItem(PREVIEW_STORAGE_KEY) || "[]");
  return records.find((order) => order.id === requestedOrderId) ?? null;
}

let lastChannelUpdate = 0;
let currentOrder = null;
const baseShowOrder = showOrder;
showOrder = (order, live) => { currentOrder = order; baseShowOrder(order, live); };

try {
  const savedOrder = loadSavedOrder();
  if (savedOrder) showOrder(savedOrder, false);
} catch (error) {
  console.error("Could not load the saved preview.", error);
  previewState.textContent = "Could not load saved preview";
}

// Shared mode: show the order from the server (works on any device) and follow live changes from other people.
(async () => {
  if (!(await TitleDeskSync.init())) return;
  try {
    showOrder(await TitleDeskSync.fetchOrder(requestedOrderId), true);
  } catch (error) {
    if (error.status === 404) previewState.textContent = "This order was not found on the shared server";
    else console.error("Could not load the shared order.", error);
  }
  TitleDeskSync.subscribe({
    order: (order) => {
      // The editor in this same browser sends faster updates (including its in-progress document); prefer those.
      if (order.id === requestedOrderId && Date.now() - lastChannelUpdate > 3000) showOrder(order, true);
    },
    files: (orderId, attachmentFiles) => {
      if (orderId === requestedOrderId && currentOrder) showOrder({ ...currentOrder, attachmentFiles }, true);
    },
    delete: (id) => { if (id === requestedOrderId) previewState.textContent = "This order was deleted"; },
    status: (state) => { if (state === "offline") syncStatus.innerHTML = '<span class="live-dot"></span> Reconnecting…'; },
    reconnect: async () => { try { showOrder(await TitleDeskSync.fetchOrder(requestedOrderId), true); } catch { /* keep current view */ } }
  });
})();

if (previewChannel) {
  previewChannel.addEventListener("message", (event) => {
    if (event.data?.type === "update" && event.data.order?.id === requestedOrderId) {
      lastChannelUpdate = Date.now();
      showOrder(event.data.order, true);
    }
  });
  previewChannel.postMessage({ type: "preview-ready", orderId: requestedOrderId });
} else {
  syncStatus.innerHTML = '<span class="live-dot"></span> Live updates unavailable';
  previewState.textContent = "Your browser does not support live tab sync";
}

window.addEventListener("storage", (event) => {
  if (event.key !== PREVIEW_STORAGE_KEY || !event.newValue) return;
  try {
    const order = JSON.parse(event.newValue).find((record) => record.id === requestedOrderId);
    if (order) showOrder(order, true);
  } catch (error) {
    console.error("Could not read the updated preview.", error);
    previewState.textContent = "Could not read the latest saved data";
  }
});

document.querySelector("#previewPrint").addEventListener("click", () => window.print());
