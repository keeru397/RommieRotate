import config from './config.json';

const base = (import.meta.env.VITE_API_URL || config.apiUrl).replace(/\/+$/, '');

export async function request(path = '', method = 'GET', data) {
  let response;
  try {
    response = await fetch(base + path, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(18000)
    });
  } catch {
    throw new Error('Could not reach the chore board. Check the API address and your connection.');
  }
  if (response.status === 204) return;
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) {
    throw Object.assign(new Error(result?.error || 'The API returned an unexpected response.'), { status: response.status });
  }
  return result;
}
