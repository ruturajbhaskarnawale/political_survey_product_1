import assert from 'node:assert';
import crypto from 'node:crypto';

export const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8000';

export function createTestWavBytes(durationSeconds = 1) {
  const sampleRate = 16000;
  const numSamples = sampleRate * durationSeconds;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  return buffer;
}

export function computeSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export async function request(method, path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const headers = { ...(options.headers || {}) };

  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof Buffer) && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const response = await fetch(url, {
    method,
    headers,
    body
  });

  let data;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  return {
    status: response.status,
    headers: response.headers,
    data
  };
}

export function createSyntheticJwt(userId, tenantId, role, email) {
  // HS256 JWT Generator with default dev secret matching config.py
  const secret = process.env.JWT_SECRET_KEY || "dev_insecure_secret_key_must_be_changed_in_prod_64_bytes_len_12345678";
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    sub: userId,
    tenant_id: tenantId,
    role: role,
    email: email,
    exp: now + 3600,
    type: "access"
  })).toString('base64url');

  const signature = crypto.createHmac('sha256', secret).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
}

export function authHeader(userId, tenantId, role, email) {
  const token = createSyntheticJwt(userId, tenantId, role, email);
  return { 'Authorization': `Bearer ${token}` };
}

