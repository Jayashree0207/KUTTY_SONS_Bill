const API_BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchServices() {
  return request("/api/services");
}

export function createService(service) {
  return request("/api/services", {
    method: "POST",
    body: JSON.stringify(service),
  });
}

export function updateService(id, service) {
  return request(`/api/services/${id}`, {
    method: "PUT",
    body: JSON.stringify(service),
  });
}

export function deleteService(id) {
  return request(`/api/services/${id}`, {
    method: "DELETE",
  });
}

export function fetchBills(query = "") {
  const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  return request(`/api/bills${qs}`);
}

export function saveBill(bill) {
  return request("/api/bills", {
    method: "POST",
    body: JSON.stringify(bill),
  });
}

export function deleteBill(billNumberOrId) {
  return request(`/api/bills/${encodeURIComponent(billNumberOrId)}`, {
    method: "DELETE",
  });
}
