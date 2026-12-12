/*
 * TitleDeskSync — talks to server.js when it is available.
 * When the page is opened from file:// or a static host (e.g. GitHub Pages) there is no API,
 * so `TitleDeskSync.serverMode` stays false and the app keeps working in browser-only mode.
 */
(() => {
  const CODE_KEY = "title-desk-access-code";
  const clientId = (window.crypto?.randomUUID?.() || `c-${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 60);
  let accessCode = "";
  try { accessCode = localStorage.getItem(CODE_KEY) || ""; } catch { /* storage unavailable */ }

  const sync = {
    serverMode: false,
    clientId,

    async init() {
      if (!/^https?:$/.test(location.protocol)) return false;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const response = await fetch("api/health", { cache: "no-store", signal: controller.signal });
        clearTimeout(timer);
        const info = response.ok ? await response.json() : null;
        sync.serverMode = Boolean(info?.ok);
      } catch {
        sync.serverMode = false;
      }
      return sync.serverMode;
    },

    async request(path, options = {}, retry = true) {
      const headers = { "X-Client-Id": clientId, ...(accessCode ? { "X-Access-Code": accessCode } : {}), ...(options.headers || {}) };
      const response = await fetch(path, { cache: "no-store", ...options, headers });
      if (response.status === 401 && retry) {
        const entered = window.prompt("This workspace needs an access code:");
        if (!entered) throw Object.assign(new Error("Access code required."), { status: 401 });
        accessCode = entered.trim();
        try { localStorage.setItem(CODE_KEY, accessCode); } catch { /* ignore */ }
        return sync.request(path, options, false);
      }
      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try { message = (await response.json()).error || message; } catch { /* not JSON */ }
        throw Object.assign(new Error(message), { status: response.status });
      }
      return response.status === 204 ? null : response.json();
    },

    fetchOrders: () => sync.request("api/orders"),
    fetchOrder: (id) => sync.request(`api/orders/${encodeURIComponent(id)}`),
    putOrder: (order, { createOnly = false } = {}) => sync.request(`api/orders/${encodeURIComponent(order.id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(createOnly ? { "If-None-Match": "*" } : {}) },
      body: JSON.stringify(order)
    }),
    deleteOrder: (id) => sync.request(`api/orders/${encodeURIComponent(id)}`, { method: "DELETE" }),

    listFiles: ({ documentId, orderId }) => sync.request(`api/files?${documentId ? `documentId=${encodeURIComponent(documentId)}` : `orderId=${encodeURIComponent(orderId)}`}`),
    uploadFile: (orderId, documentId, file) => sync.request(
      `api/files?orderId=${encodeURIComponent(orderId)}&documentId=${encodeURIComponent(documentId)}&name=${encodeURIComponent(file.name)}`,
      { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file }
    ),
    deleteFile: (id) => sync.request(`api/files/${encodeURIComponent(id)}`, { method: "DELETE" }),
    deleteFiles: ({ documentId, orderId }) => sync.request(`api/files?${documentId ? `documentId=${encodeURIComponent(documentId)}` : `orderId=${encodeURIComponent(orderId)}`}`, { method: "DELETE" }),
    fileUrl: (id) => `api/files/${encodeURIComponent(id)}${accessCode ? `?code=${encodeURIComponent(accessCode)}` : ""}`,

    /** handlers: { order(order, by), delete(id), files(orderId, attachmentFiles), status("live"|"offline"), reconnect() } */
    subscribe(handlers) {
      if (!sync.serverMode || !("EventSource" in window)) return;
      const url = `api/events?client=${encodeURIComponent(clientId)}${accessCode ? `&code=${encodeURIComponent(accessCode)}` : ""}`;
      const source = new EventSource(url);
      let wasOffline = false;
      source.onopen = () => {
        handlers.status?.("live");
        if (wasOffline) handlers.reconnect?.();
        wasOffline = false;
      };
      source.onerror = () => { wasOffline = true; handlers.status?.("offline"); };
      source.onmessage = (message) => {
        let event;
        try { event = JSON.parse(message.data); } catch { return; }
        if (event.type === "order" && event.by !== clientId) handlers.order?.(event.order, event.by);
        else if (event.type === "delete") handlers.delete?.(event.id, event.by);
        else if (event.type === "files") handlers.files?.(event.orderId, event.attachmentFiles);
      };
    }
  };

  window.TitleDeskSync = sync;
})();
