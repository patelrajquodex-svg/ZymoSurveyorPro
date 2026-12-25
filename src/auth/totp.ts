// Google Authenticator (TOTP, RFC 6238) for the Super Admin login.
//
// This portal has no backend yet, so the setup key is kept in this browser and checked here.
// That proves the flow but is not real protection: a new browser can enrol a new phone.
// Before connecting real data, keep the key and verifyTotp on the server.

export const TOTP_DIGITS = 6;
const STEP_SECONDS = 30;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
// Deliberately without the "zymo_" prefix, so "Reset demo data" does not remove the enrolled phone.
const storageKey = (email: string) => `zymoAuth.totp.${email}`;

export function generateSecret(): string {
  // 32 base32 characters = 160 bits. 256 is a multiple of 32, so the modulo is unbiased.
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => ALPHABET[b % 32]).join('');
}

export function loadSecret(email: string): string | null {
  try {
    return localStorage.getItem(storageKey(email));
  } catch {
    return null;
  }
}

export function saveSecret(email: string, secret: string): void {
  localStorage.setItem(storageKey(email), secret);
}

export function otpauthUri(email: string, secret: string): string {
  return `otpauth://totp/${encodeURIComponent('Zymo Portal')}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent('Zymo Portal')}`;
}

function decodeBase32(secret: string): Uint8Array<ArrayBuffer> {
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of secret) {
    buffer = ((buffer << 5) | ALPHABET.indexOf(char)) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

async function totpAt(secret: string, counter: number): Promise<string> {
  const message = new DataView(new ArrayBuffer(8));
  message.setUint32(0, Math.floor(counter / 2 ** 32));
  message.setUint32(4, counter % 2 ** 32);
  const key = await crypto.subtle.importKey('raw', decodeBase32(secret), { name: 'HMAC', hash: 'SHA-1' }, false, [
    'sign',
  ]);
  const hash = new DataView(await crypto.subtle.sign('HMAC', key, message.buffer));
  const offset = hash.getUint8(19) & 0x0f;
  const value = (hash.getUint32(offset) & 0x7fffffff) % 10 ** TOTP_DIGITS;
  return String(value).padStart(TOTP_DIGITS, '0');
}

/** Accepts the current code and the ones 30 seconds either side, for small clock differences. */
export async function verifyTotp(secret: string, code: string): Promise<boolean> {
  const counter = Math.floor(Date.now() / 1000 / STEP_SECONDS);
  const valid = await Promise.all([-1, 0, 1].map((drift) => totpAt(secret, counter + drift)));
  return valid.includes(code);
}
