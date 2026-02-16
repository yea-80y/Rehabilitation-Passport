<script>
  import { writeProfileField, writeProfileImage, readProfileField, getTopicHex } from './swarm.js';

  let { userPubKey, showToast, onProfileSaved } = $props();

  // Saved state (from Swarm)
  let savedNickname = $state('');
  let savedImageUrl = $state(null);
  let imageSwarmRef = $state(null);

  // Staged state (local edits, not yet uploaded)
  let nickname = $state('');
  let stagedFile = $state(null);
  let stagedPreview = $state(null);

  let loading = $state(true);
  let uploading = $state(false);
  let uploadSuccess = $state(false);

  // Has the user changed anything?
  let hasChanges = $derived(
    (nickname.trim() && nickname.trim() !== savedNickname) ||
    stagedFile !== null
  );

  // Load profile from Swarm on mount
  $effect(() => {
    if (userPubKey) {
      loadFromSwarm();
    }
  });

  async function loadFromSwarm() {
    loading = true;
    try {
      const [nick, imgRef] = await Promise.all([
        readProfileField(userPubKey, 'nickname'),
        readProfileField(userPubKey, 'profile-image'),
      ]);

      if (nick) {
        nickname = nick;
        savedNickname = nick;
      }

      if (imgRef) {
        imageSwarmRef = imgRef;
        savedImageUrl = `https://gateway.woco-net.com/bytes/${imgRef}`;
      }
    } catch (e) {
      console.warn('Could not load profile from Swarm:', e);
    }
    loading = false;
  }

  function handleFileSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    stagedFile = file;
    // Show local preview
    if (stagedPreview) URL.revokeObjectURL(stagedPreview);
    stagedPreview = URL.createObjectURL(file);
    uploadSuccess = false;
  }

  // The preview to display: staged local file > saved Swarm image > nothing
  let displayImage = $derived(stagedPreview || savedImageUrl);

  async function saveProfile() {
    if (!hasChanges || uploading) return;
    uploading = true;
    uploadSuccess = false;

    try {
      const tasks = [];

      // Upload nickname if changed
      if (nickname.trim() && nickname.trim() !== savedNickname) {
        tasks.push(
          writeProfileField(userPubKey, 'nickname', nickname.trim())
        );
      }

      // Upload image if a new file was selected
      if (stagedFile) {
        const arrayBuffer = await stagedFile.arrayBuffer();
        const data = new Uint8Array(arrayBuffer);
        tasks.push(
          writeProfileImage(userPubKey, data, stagedFile.type).then(ref => {
            imageSwarmRef = ref;
            savedImageUrl = `https://gateway.woco-net.com/bytes/${ref}`;
          })
        );
      }

      await Promise.all(tasks);

      // Update saved state
      savedNickname = nickname.trim();
      stagedFile = null;
      if (stagedPreview) {
        URL.revokeObjectURL(stagedPreview);
        stagedPreview = null;
      }

      uploadSuccess = true;
      showToast('Profile saved to Swarm!');

      // Notify parent so the header updates
      onProfileSaved({ nickname: savedNickname, imageUrl: savedImageUrl });

      // Hide success after a few seconds
      setTimeout(() => { uploadSuccess = false; }, 4000);
    } catch (e) {
      console.error('Failed to save profile:', e);
      showToast('Upload failed - check connection');
    }
    uploading = false;
  }
</script>

<div class="profile">
  {#if loading}
    <div class="loading">
      <div class="spinner"></div>
      <p>Loading profile from Swarm...</p>
    </div>
  {:else}
    <!-- Avatar Section -->
    <div class="avatar-section">
      <label class="avatar-wrapper" for="avatar-upload">
        {#if displayImage}
          <img src={displayImage} alt="Profile" class="avatar-img" />
        {:else}
          <div class="avatar-placeholder">
            <span>👤</span>
          </div>
        {/if}
        <div class="avatar-edit">📷</div>
      </label>
      <input
        id="avatar-upload"
        type="file"
        accept="image/*"
        onchange={handleFileSelect}
        class="hidden-input"
      />
      {#if stagedFile}
        <p class="staged-hint">New photo selected - save to upload</p>
      {:else}
        <p class="avatar-hint">Tap to choose a photo</p>
      {/if}
    </div>

    <!-- Nickname -->
    <div class="field">
      <label class="field-label" for="nickname">Nickname</label>
      <input
        id="nickname"
        type="text"
        bind:value={nickname}
        placeholder="Choose a nickname..."
        class="field-input"
        maxlength="30"
      />
    </div>

    <!-- Upload Button -->
    <button
      class="upload-btn"
      onclick={saveProfile}
      disabled={!hasChanges || uploading}
    >
      {#if uploading}
        <span class="spinner-inline"></span>
        Uploading to Swarm...
      {:else}
        🐝 Save Profile to Swarm
      {/if}
    </button>

    <!-- Success Message -->
    {#if uploadSuccess}
      <div class="success-msg">
        <span>✓</span> Profile saved successfully to the decentralised network!
      </div>
    {/if}

    <!-- Info -->
    <div class="info-box">
      <span class="info-icon">🔐</span>
      <div>
        <p class="info-title">Stored on Ethereum Swarm</p>
        <p class="info-desc">Your profile is stored on a decentralised peer-to-peer network. No central server holds your data - you own it.</p>
      </div>
    </div>

    <!-- Swarm References -->
    {#if savedNickname || imageSwarmRef}
      <div class="refs-section">
        <h4 class="refs-title">Swarm References</h4>
        {#if savedNickname}
          <div class="ref-row">
            <span class="ref-label">Nickname Feed Topic</span>
            <code class="ref-hash">{getTopicHex(userPubKey, 'nickname')}</code>
          </div>
        {/if}
        {#if imageSwarmRef}
          <div class="ref-row">
            <span class="ref-label">Profile Image Reference</span>
            <code class="ref-hash">{imageSwarmRef}</code>
          </div>
          <div class="ref-row">
            <span class="ref-label">Image Feed Topic</span>
            <code class="ref-hash">{getTopicHex(userPubKey, 'profile-image')}</code>
          </div>
        {/if}
      </div>
    {/if}

    <!-- Identity -->
    <div class="identity-section">
      <p class="identity-label">Your Identity (Ed25519 Public Key)</p>
      <code class="identity-key">{userPubKey.substring(0, 32)}...</code>
    </div>
  {/if}
</div>

<style>
  .profile {
    animation: fadeIn 0.3s ease;
  }

  .loading {
    text-align: center;
    padding: 3rem 1rem;
    color: var(--text-muted);
  }

  .loading p {
    margin-top: 1rem;
    font-size: 0.88rem;
  }

  .spinner {
    width: 32px;
    height: 32px;
    border: 3px solid var(--border);
    border-top-color: var(--primary);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    margin: 0 auto;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  /* --- Avatar --- */
  .avatar-section {
    text-align: center;
    margin-bottom: 1.5rem;
  }

  .avatar-wrapper {
    display: inline-block;
    position: relative;
    width: 110px;
    height: 110px;
    border-radius: 50%;
    overflow: hidden;
    cursor: pointer;
    box-shadow: var(--shadow);
    border: 3px solid var(--primary-lighter);
    transition: transform 0.2s ease;
  }

  .avatar-wrapper:hover {
    transform: scale(1.05);
  }

  .avatar-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .avatar-placeholder {
    width: 100%;
    height: 100%;
    background: var(--primary-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2.5rem;
  }

  .avatar-edit {
    position: absolute;
    bottom: 4px;
    right: 4px;
    background: var(--primary);
    color: white;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.8rem;
    box-shadow: var(--shadow);
  }

  .avatar-hint {
    font-size: 0.75rem;
    color: var(--text-muted);
    margin-top: 0.5rem;
  }

  .staged-hint {
    font-size: 0.75rem;
    color: var(--primary);
    font-weight: 600;
    margin-top: 0.5rem;
    animation: fadeIn 0.3s ease;
  }

  .hidden-input {
    display: none;
  }

  /* --- Fields --- */
  .field {
    margin-bottom: 1.25rem;
  }

  .field-label {
    display: block;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text-secondary);
    margin-bottom: 0.4rem;
  }

  .field-input {
    width: 100%;
    padding: 0.65rem 0.85rem;
    font-size: 0.95rem;
  }

  /* --- Upload Button --- */
  .upload-btn {
    width: 100%;
    padding: 0.85rem;
    background: var(--primary);
    color: white;
    font-size: 0.95rem;
    font-weight: 600;
    border-radius: var(--radius);
    margin-bottom: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  .upload-btn:hover:not(:disabled) {
    background: #245a42;
    box-shadow: var(--shadow-lg);
  }

  .upload-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .spinner-inline {
    width: 18px;
    height: 18px;
    border: 2.5px solid rgba(255, 255, 255, 0.3);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    display: inline-block;
  }

  /* --- Success --- */
  .success-msg {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    background: #e6f9ed;
    color: #1b7a3d;
    border: 1.5px solid #a3e4b8;
    border-radius: var(--radius);
    font-size: 0.88rem;
    font-weight: 600;
    margin-bottom: 1rem;
    animation: slideDown 0.3s ease;
  }

  .success-msg span {
    font-size: 1.1rem;
  }

  /* --- Info Box --- */
  .info-box {
    display: flex;
    gap: 0.75rem;
    background: #fff8e1;
    border: 1.5px solid #ffe082;
    border-radius: var(--radius);
    padding: 0.85rem 1rem;
    margin-bottom: 1.25rem;
  }

  .info-icon {
    font-size: 1.3rem;
    flex-shrink: 0;
  }

  .info-title {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 0.15rem;
  }

  .info-desc {
    font-size: 0.76rem;
    color: var(--text-secondary);
    line-height: 1.45;
  }

  /* --- Swarm References --- */
  .refs-section {
    background: var(--card);
    border: 1.5px solid var(--border);
    border-radius: var(--radius);
    padding: 0.85rem 1rem;
    margin-bottom: 1.25rem;
  }

  .refs-title {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text-secondary);
    margin-bottom: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .ref-row {
    margin-bottom: 0.5rem;
  }

  .ref-row:last-child {
    margin-bottom: 0;
  }

  .ref-label {
    display: block;
    font-size: 0.7rem;
    font-weight: 500;
    color: var(--text-muted);
    margin-bottom: 0.15rem;
  }

  .ref-hash {
    display: block;
    font-size: 0.65rem;
    color: var(--primary);
    background: var(--primary-bg);
    padding: 0.35rem 0.55rem;
    border-radius: 6px;
    font-family: 'SF Mono', 'Fira Code', monospace;
    word-break: break-all;
    line-height: 1.5;
  }

  /* --- Identity --- */
  .identity-section {
    margin-bottom: 0.75rem;
  }

  .identity-label {
    font-size: 0.72rem;
    font-weight: 500;
    color: var(--text-muted);
    margin-bottom: 0.25rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .identity-key {
    display: block;
    font-size: 0.7rem;
    color: var(--text-secondary);
    background: var(--bg);
    padding: 0.45rem 0.65rem;
    border-radius: 6px;
    font-family: 'SF Mono', 'Fira Code', monospace;
    word-break: break-all;
  }
</style>
