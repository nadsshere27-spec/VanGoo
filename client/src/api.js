// Calls the backend; a failed call throws an error carrying the status code
export async function api(path, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(`/api/auth/${path}`, {
    method,
    // undefined is skipped by fetch, but null throws before anything is sent
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw Object.assign(new Error('Request failed'), { status: res.status });
  return res.status === 204 ? null : res.json();
}