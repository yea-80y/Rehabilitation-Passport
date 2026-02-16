/**
 * Swarm feed utilities
 *
 * Uses the platform's Ethereum key to write feeds on behalf of users.
 * Each user is identified by their Ed25519 public key.
 * Feed topic = hash( ed25519PubKey + ":" + fieldName )
 */
import { Bee, Topic } from '@ethersphere/bee-js';

const GATEWAY = import.meta.env.VITE_SWARM_GATEWAY;
const BATCH_ID = import.meta.env.VITE_SWARM_BATCH_ID;
const PLATFORM_SIGNER = import.meta.env.VITE_PLATFORM_SIGNER;

const bee = new Bee(GATEWAY);

/**
 * Build a deterministic feed topic for a user + field.
 * e.g. topicFor("abc123pubkey", "nickname")
 */
function topicFor(userPubKey, field) {
  return Topic.fromString(`${userPubKey}:${field}`);
}

/**
 * Get the platform feed writer for a given topic.
 */
function getWriter(topic) {
  return bee.makeFeedWriter(topic, PLATFORM_SIGNER);
}

/**
 * Get the platform feed reader for a given topic.
 */
function getReader(topic) {
  const writer = getWriter(topic);
  return bee.makeFeedReader(topic, writer.owner);
}

// --- Public API ---

/**
 * Write a profile field (e.g. nickname) to Swarm.
 * Small text data is stored directly as feed payload.
 */
export async function writeProfileField(userPubKey, field, value) {
  const topic = topicFor(userPubKey, field);
  const writer = getWriter(topic);
  const payload = new TextEncoder().encode(value);
  await writer.uploadPayload(BATCH_ID, payload);
}

/**
 * Read a profile field from Swarm.
 * Returns the string value, or null if not found.
 */
export async function readProfileField(userPubKey, field) {
  try {
    const topic = topicFor(userPubKey, field);
    const reader = getReader(topic);
    const result = await reader.downloadPayload();
    return new TextDecoder().decode(result.payload.bytes);
  } catch {
    return null;
  }
}

/**
 * Upload binary data (e.g. profile image) to Swarm.
 * Returns the Swarm reference hash.
 */
export async function uploadData(data, contentType) {
  const result = await bee.uploadData(BATCH_ID, data, { contentType });
  return result.reference.toHex();
}

/**
 * Download data from Swarm by reference.
 */
export async function downloadData(reference) {
  const result = await bee.downloadData(reference);
  return result;
}

/**
 * Write a profile image to Swarm:
 * 1. Upload the image data -> get reference
 * 2. Store the reference in a feed
 */
export async function writeProfileImage(userPubKey, imageData, contentType) {
  const ref = await uploadData(imageData, contentType);
  await writeProfileField(userPubKey, 'profile-image', ref);
  return ref;
}

/**
 * Read a profile image from Swarm:
 * 1. Read the reference from the feed
 * 2. Download the image data
 */
export async function readProfileImage(userPubKey) {
  const ref = await readProfileField(userPubKey, 'profile-image');
  if (!ref) return null;
  try {
    const data = await bee.downloadData(ref);
    return data;
  } catch {
    return null;
  }
}

/**
 * Load full profile (nickname + image ref) from Swarm.
 */
export async function loadProfile(userPubKey) {
  const [nickname, imageRef] = await Promise.all([
    readProfileField(userPubKey, 'nickname'),
    readProfileField(userPubKey, 'profile-image'),
  ]);
  return { nickname, imageRef };
}

/**
 * Get the topic hex for display / debugging.
 */
export function getTopicHex(userPubKey, field) {
  return topicFor(userPubKey, field).toHex();
}

/**
 * Get the platform owner address for display.
 */
export function getPlatformOwner() {
  const writer = getWriter(Topic.fromString('_'));
  return writer.owner;
}

// --- Campaign / Task PODs on Swarm ---

/**
 * Publish a signed campaign POD to Swarm.
 * Uploads the full POD JSON and returns the Swarm reference.
 */
export async function publishCampaignToSwarm(signedPod) {
  const json = JSON.stringify(signedPod);
  const ref = await uploadData(new TextEncoder().encode(json), 'application/json');
  return ref;
}

/**
 * Save the list of campaign references to a user's feed.
 */
export async function saveCampaignList(userPubKey, campaignRefs) {
  const json = JSON.stringify(campaignRefs);
  await writeProfileField(userPubKey, 'campaigns', json);
}

/**
 * Load the list of campaign references from a user's feed.
 */
export async function loadCampaignList(userPubKey) {
  const raw = await readProfileField(userPubKey, 'campaigns');
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/**
 * Download a campaign POD from Swarm by reference.
 */
export async function downloadCampaign(reference) {
  try {
    const data = await bee.downloadData(reference);
    const bytes = data.bytes || data;
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
