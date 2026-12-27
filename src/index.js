export const DEFAULT_BASE_URL = 'https://ugcflix.com';

function normalizeBaseUrl(baseUrl) {
  const raw = (baseUrl || process.env.UGCFLIX_BASE_URL || DEFAULT_BASE_URL).trim();
  const parsed = new URL(raw);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('baseUrl must use http:// or https://');
  }
  return parsed.origin;
}

function validateHttpUrl(value, label = 'url') {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${label} is required.`);
  }
  const parsed = new URL(value.trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`${label} must start with http:// or https://`);
  }
  return parsed.href;
}

async function requestJson(path, body, options = {}) {
  const origin = normalizeBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? 20_000;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'ugcflix-cli/0.1.0',
  };
  const apiKey = options.apiKey || process.env.UGCFLIX_API_KEY;
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const res = await fetch(`${origin}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Unexpected non-JSON response (${res.status}) from ${path}`);
  }

  if (!res.ok || (typeof json?.code === 'number' && json.code !== 0)) {
    const msg =
      json?.message || json?.error || `Request failed with status ${res.status}`;
    throw new Error(msg);
  }

  return json?.data ?? json;
}

async function requestText(path, options = {}) {
  const origin = normalizeBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? 15_000;
  const res = await fetch(`${origin}${path}`, {
    method: 'GET',
    headers: {
      Accept: 'text/plain, text/markdown',
      'User-Agent': 'ugcflix-cli/0.1.0',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${path} (${res.status})`);
  }
  return res.text();
}

/**
 * Extract structured Product DNA (title, description, image URL, talking points)
 * from a public Shopify, Amazon, or DTC product URL.
 */
export async function parseProductUrl(url, options = {}) {
  const validUrl = validateHttpUrl(url, 'Product URL');
  return requestJson('/api/ugc/parse-url', { url: validUrl }, options);
}

/**
 * Draft a spoken-pace Hook-Body-CTA UGC video ad script (5s–60s) with
 * pacing, lip-sync pronunciation, and FTC/TikTok compliance checks.
 */
export async function draftUgcScript(params = {}, options = {}) {
  const payload = {
    productName: params.productName || 'this product',
    duration: Number(params.duration ?? 15),
    benefits: Array.isArray(params.benefits) ? params.benefits : [],
    ...(params.angle ? { angle: String(params.angle) } : {}),
    ...(params.framework ? { framework: String(params.framework) } : {}),
    ...(params.actorName ? { actorName: String(params.actorName) } : {}),
    ...(params.environment ? { environment: String(params.environment) } : {}),
    ...(params.accent ? { accent: String(params.accent) } : {}),
  };
  return requestJson('/api/ugc/script', payload, options);
}

/**
 * Build a UGCFlix Studio deep link that pre-fills the product URL in the workbench.
 */
export function buildStudioUrl(productUrl, options = {}) {
  const origin = normalizeBaseUrl(options.baseUrl);
  const validUrl = validateHttpUrl(productUrl, 'Product URL');
  const qs = new URLSearchParams({ url: validUrl });
  return `${origin}/?${qs.toString()}#studio`;
}

/**
 * Fetch the authoritative 9-engine credit pricing & limits table (/pricing.md).
 */
export async function getPricingSpecs(options = {}) {
  return requestText('/pricing.md', options);
}

/**
 * Fetch the concise machine-readable UGCFlix overview (/llms.txt).
 */
export async function getLlmsSummary(options = {}) {
  return requestText('/llms.txt', options);
}
