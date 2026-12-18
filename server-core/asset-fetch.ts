import dns from 'node:dns/promises';
import net from 'node:net';

export const MAX_IMPORT_BYTES = 35 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 20_000;
const MAX_REDIRECTS = 3;

function isBlockedIPv4(octets: number[]): boolean {
  const a = octets[0] ?? 0;
  const b = octets[1] ?? 0;
  const c = octets[2] ?? 0;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
  if (a === 169 && b === 254) return true; // link-local, cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true; // multicast and reserved
  return false;
}

function ipv6ToBytes(ip: string): number[] | null {
  let addr = ip.split('%')[0].toLowerCase();
  const lastColon = addr.lastIndexOf(':');
  const tail = addr.slice(lastColon + 1);
  if (tail.includes('.')) {
    const v4 = tail.split('.').map(Number);
    if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
    const hi = (v4[0] << 8) | v4[1];
    const lo = (v4[2] << 8) | v4[3];
    addr = `${addr.slice(0, lastColon + 1)}${hi.toString(16)}:${lo.toString(16)}`;
  }
  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  let groups: string[];
  if (halves.length === 2) {
    const missing = 8 - head.length - rest.length;
    if (missing < 1) return null;
    groups = [...head, ...Array<string>(missing).fill('0'), ...rest];
  } else {
    groups = head;
  }
  if (groups.length !== 8) return null;
  const bytes: number[] = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
    const n = Number.parseInt(group, 16);
    bytes.push(n >> 8, n & 255);
  }
  return bytes;
}

export function isBlockedAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isBlockedIPv4(ip.split('.').map(Number));
  if (family !== 6) return true;

  const b = ipv6ToBytes(ip);
  if (!b) return true;
  const first10Zero = b.slice(0, 10).every((x) => x === 0);
  if (first10Zero && b[10] === 0xff && b[11] === 0xff) return isBlockedIPv4(b.slice(12)); // IPv4-mapped
  if (b.slice(0, 15).every((x) => x === 0)) return true; // :: and ::1
  if ((b[0] & 0xfe) === 0xfc) return true; // fc00::/7 unique local
  if (b[0] === 0xfe && (b[1] & 0xc0) >= 0x80) return true; // fe80::/10 link-local, fec0::/10 site-local
  if (b[0] === 0xff) return true; // multicast
  if (b[0] === 0x00 && b[1] === 0x64 && b[2] === 0xff && b[3] === 0x9b) return true; // 64:ff9b::/96 NAT64
  if (b[0] === 0x20 && b[1] === 0x02) return true; // 2002::/16 6to4
  return false;
}

function allowedHosts(): string[] | null {
  const raw = process.env.IMPORT_ALLOWED_HOSTS?.trim();
  if (!raw) return null;
  const list = raw.split(',').map((h) => h.trim().toLowerCase()).filter(Boolean);
  return list.length > 0 ? list : null;
}

async function assertPublicHost(rawHostname: string): Promise<void> {
  const host = rawHostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Refusing to fetch from a local address.');
  }
  const allow = allowedHosts();
  if (allow && !allow.some((entry) => host === entry || host.endsWith(`.${entry}`))) {
    throw new Error(`Host ${host} is not in IMPORT_ALLOWED_HOSTS.`);
  }
  const addresses = net.isIP(host)
    ? [{ address: host }]
    : await dns.lookup(host, { all: true, verbatim: true });
  if (addresses.length === 0 || addresses.some((entry) => isBlockedAddress(entry.address))) {
    throw new Error('Refusing to fetch from a private or local address.');
  }
}

async function readLimited(response: Response, maxBytes: number): Promise<Uint8Array> {
  if (!response.body) throw new Error('The download had an empty body.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(`Asset exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB import limit.`);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Downloads a model over https with SSRF guards: https only, no credentials in the URL,
 * public addresses only (re-checked on every redirect), a size cap and a timeout.
 *
 * Known limitation: the hostname is resolved for the check and again by fetch(), so a
 * DNS-rebinding attacker could still race the two lookups. Set IMPORT_ALLOWED_HOSTS to
 * restrict imports to hosts you trust.
 */
export async function fetchRemoteAsset(
  rawUrl: string,
  maxBytes: number = MAX_IMPORT_BYTES
): Promise<{ bytes: Uint8Array; finalUrl: string }> {
  let current: URL;
  try {
    current = new URL(rawUrl);
  } catch {
    throw new Error('That is not a valid URL.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (current.protocol !== 'https:') throw new Error('Only https:// URLs can be imported.');
      if (current.username || current.password) throw new Error('URLs with embedded credentials are not allowed.');
      await assertPublicHost(current.hostname);

      const response = await fetch(current, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'model/gltf-binary, model/gltf+json, application/octet-stream;q=0.9, */*;q=0.5',
          'User-Agent': 'lily3dworkshop-importer',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        try {
          await response.body?.cancel();
        } catch {
          // Ignore body cancellation errors on redirects
        }
        if (!location) throw new Error('The server sent a redirect without a Location header.');
        current = new URL(location, current);
        continue;
      }
      if (!response.ok) throw new Error(`Download failed with HTTP ${response.status}.`);

      const declared = Number(response.headers.get('content-length') ?? 0);
      if (Number.isFinite(declared) && declared > maxBytes) {
        throw new Error(`Asset exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB import limit.`);
      }
      return { bytes: await readLimited(response, maxBytes), finalUrl: current.toString() };
    }
    throw new Error('Too many redirects.');
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Download timed out after ${FETCH_TIMEOUT_MS / 1000} seconds.`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
