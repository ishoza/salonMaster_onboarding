export const baseUrl = 'https://backend.thesalonmaster.com/api/v1';

async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  let res;
  try {
    res = await fetch(baseUrl + path, { ...options, headers: { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) } });
  } catch {
    throw new Error('Network problem. Internet check karke dobara try karein.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    const err = new Error(body.message || body.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return body;
}
export const getJson = (path) => request(path);
export const postJson = (path, data) => request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
// Objects/arrays are sent as JSON strings inside multipart. Change here if backend expects another format.
export function postMultipart(path, data, files) {
  const fd = new FormData();
  Object.entries(data).forEach(([k, v]) => fd.append(k, typeof v === 'object' ? JSON.stringify(v) : v));
  files.forEach(([k, f]) => f && fd.append(k, f));
  return request(path, { method: 'POST', body: fd });
}
export const listOf = (r) => [r?.data, r?.data?.skills, r?.data?.data, r?.data?.items, r?.skills, r].find(Array.isArray) || [];
export const fileUrl = (p) => (!p || typeof p !== 'string' ? '' : p.startsWith('http') ? p : `https://backend.thesalonmaster.com/${p.replace(/^\//, '')}`);
