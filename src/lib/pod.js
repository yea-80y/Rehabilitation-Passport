/**
 * POD (Provable Object Data) utilities
 * 
 * Each credential is a signed data object that the tenant owns.
 * - Ed25519 signatures via tweetnacl
 * - No central server - everything is local
 * - Portable & verifiable by anyone with the public key
 */
import nacl from 'tweetnacl';

// --- Base64 helpers (no extra dependency needed) ---
function encodeBase64(uint8Array) {
  let binary = '';
  for (let i = 0; i < uint8Array.length; i++) {
    binary += String.fromCharCode(uint8Array[i]);
  }
  return btoa(binary);
}

function decodeBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// --- Key Management ---

/** Generate a new Ed25519 keypair for a tenant */
export function generateKeyPair() {
  const kp = nacl.sign.keyPair();
  return {
    publicKey: encodeBase64(kp.publicKey),
    secretKey: encodeBase64(kp.secretKey),
  };
}

// --- Credential (POD) Operations ---

/**
 * Create and sign a credential.
 * In POD terms: a signed object with typed entries.
 */
export function createSignedCredential({ task, points, tenantId, issuer }, secretKeyBase64) {
  const entries = {
    type: 'rehab.credential.v1',
    task,
    points,
    tenantId,
    issuer,
    timestamp: new Date().toISOString(),
    id: crypto.randomUUID(),
  };

  const secretKey = decodeBase64(secretKeyBase64);
  const message = new TextEncoder().encode(JSON.stringify(entries));
  const signature = nacl.sign.detached(message, secretKey);

  return {
    entries,
    signature: encodeBase64(signature),
  };
}

/**
 * Verify a credential's signature against a public key.
 * Returns true if the signature is valid.
 */
export function verifyCredential(credential, publicKeyBase64) {
  try {
    const publicKey = decodeBase64(publicKeyBase64);
    const message = new TextEncoder().encode(JSON.stringify(credential.entries));
    const signature = decodeBase64(credential.signature);
    return nacl.sign.detached.verify(message, signature, publicKey);
  } catch {
    return false;
  }
}

/**
 * Create and sign a campaign/task definition POD.
 * This defines a new task that others can earn credits from.
 */
export function createCampaignPod({ label, points, icon, creatorPubKey }, secretKeyBase64) {
  const entries = {
    type: 'rehab.campaign.v1',
    label,
    points,
    icon,
    creatorPubKey,
    timestamp: new Date().toISOString(),
    id: crypto.randomUUID(),
  };

  const secretKey = decodeBase64(secretKeyBase64);
  const message = new TextEncoder().encode(JSON.stringify(entries));
  const signature = nacl.sign.detached(message, secretKey);

  return {
    entries,
    signature: encodeBase64(signature),
  };
}

/**
 * Build an exportable passport bundle.
 * This is the tenant's portable proof of their achievements.
 */
export function buildPassportExport(credentials, tenantId, publicKey) {
  return {
    type: 'rehab.passport.v1',
    version: '1.0',
    tenantId,
    publicKey,
    exportedAt: new Date().toISOString(),
    summary: {
      totalCredentials: credentials.length,
      totalPoints: credentials.reduce((sum, c) => sum + c.entries.points, 0),
    },
    credentials,
  };
}
