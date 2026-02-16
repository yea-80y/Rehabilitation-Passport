<script>
  import { createSignedCredential, verifyCredential, buildPassportExport, generateKeyPair } from './lib/pod.js';
  import TaskBoard from './lib/TaskBoard.svelte';
  import Passport from './lib/Passport.svelte';
  import Profile from './lib/Profile.svelte';
  import CreateTask from './lib/CreateTask.svelte';

  // --- Predefined Tasks ---
  const DEFAULT_TASKS = [
    { id: 'kitchen',  icon: '🧹', label: 'Cleaned shared kitchen', points: 2 },
    { id: 'bins',     icon: '🗑️', label: 'Took bins out',          points: 1 },
    { id: 'laundry',  icon: '👕', label: 'Did laundry',            points: 1 },
    { id: 'checkin',  icon: '🤝', label: 'Attended support check-in', points: 3 },
    { id: 'neighbour',icon: '💬', label: 'Helped a neighbour',     points: 2 },
    { id: 'activity', icon: '🎯', label: 'Attended group activity', points: 2 },
  ];

  // Custom tasks created by users (loaded from localStorage + Swarm)
  let customTasks = $state(loadJSON('rp_customTasks', []));

  // All tasks combined
  let allTasks = $derived([...DEFAULT_TASKS, ...customTasks]);

  function handleTaskCreated(task) {
    customTasks = [...customTasks, { id: task.id, icon: task.icon, label: task.label, points: task.points, swarmRef: task.swarmRef }];
    localStorage.setItem('rp_customTasks', JSON.stringify(customTasks));
  }

  // --- Helpers ---
  function loadJSON(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : fallback;
    } catch { return fallback; }
  }

  // --- State ---
  let tenantId = $state(localStorage.getItem('rp_tenantId') || 'Tenant-' + crypto.randomUUID().substring(0, 6));
  let credentials = $state(loadJSON('rp_credentials', []));
  let keyPair = $state(loadJSON('rp_keyPair', null) || generateKeyPair());
  let activeTab = $state('earn');
  let toast = $state(null);

  // --- Profile (loaded from Swarm) ---
  let profileNickname = $state(localStorage.getItem('rp_profileNickname') || '');
  let profileImageUrl = $state(localStorage.getItem('rp_profileImageUrl') || '');
  let profileLoading = $state(true);

  // Load profile from Swarm on init
  import { readProfileField } from './lib/swarm.js';

  $effect(() => {
    if (keyPair?.publicKey) {
      loadProfile();
    }
  });

  async function loadProfile() {
    profileLoading = true;
    try {
      const [nick, imgRef] = await Promise.all([
        readProfileField(keyPair.publicKey, 'nickname'),
        readProfileField(keyPair.publicKey, 'profile-image'),
      ]);
      if (nick) profileNickname = nick;
      if (imgRef) profileImageUrl = `https://gateway.woco-net.com/bytes/${imgRef}`;
    } catch (e) {
      console.warn('Could not load profile:', e);
    }
    profileLoading = false;
  }

  // Cache profile locally for fast re-render
  $effect(() => {
    if (profileNickname) localStorage.setItem('rp_profileNickname', profileNickname);
    if (profileImageUrl) localStorage.setItem('rp_profileImageUrl', profileImageUrl);
  });

  function handleProfileSaved({ nickname, imageUrl }) {
    if (nickname) profileNickname = nickname;
    if (imageUrl) profileImageUrl = imageUrl;
  }

  // --- Derived ---
  let totalPoints = $derived(credentials.reduce((sum, c) => sum + c.entries.points, 0));

  let level = $derived(
    totalPoints >= 30 ? { name: 'Community Champion', emoji: '🏆' } :
    totalPoints >= 15 ? { name: 'Making Progress',   emoji: '⭐' } :
    totalPoints >= 5  ? { name: 'Building Momentum',  emoji: '🌱' } :
                        { name: 'Getting Started',     emoji: '👋' }
  );

  // --- Persist ---
  $effect(() => {
    localStorage.setItem('rp_tenantId', tenantId);
    localStorage.setItem('rp_credentials', JSON.stringify(credentials));
    localStorage.setItem('rp_keyPair', JSON.stringify(keyPair));
  });

  // --- Actions ---
  function earnCredential(taskLabel, points) {
    const signed = createSignedCredential(
      { task: taskLabel, points, tenantId, issuer: 'Assisted Living Trust' },
      keyPair.secretKey
    );
    credentials = [signed, ...credentials];
    showToast(`+${points} credit${points !== 1 ? 's' : ''}: ${taskLabel}`);
  }

  function handleVerify(credential) {
    return verifyCredential(credential, keyPair.publicKey);
  }

  function handleExport() {
    const passport = buildPassportExport(credentials, tenantId, keyPair.publicKey);
    const blob = new Blob([JSON.stringify(passport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rehab-passport-${tenantId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Passport exported!');
  }

  function handleReset() {
    if (confirm('Clear all your data? This cannot be undone.')) {
      credentials = [];
      keyPair = generateKeyPair();
      showToast('Data cleared');
    }
  }

  function showToast(message) {
    toast = message;
    setTimeout(() => { toast = null; }, 2500);
  }
</script>

<!-- Toast -->
{#if toast}
  <div class="toast">{toast}</div>
{/if}

<!-- Header -->
<header class="header">
  <div class="header-top">
    <div class="title-row">
      {#if profileImageUrl || profileNickname}
        <button class="profile-badge" onclick={() => activeTab = 'profile'}>
          {#if profileImageUrl}
            <img src={profileImageUrl} alt="" class="profile-badge-img" />
          {:else}
            <div class="profile-badge-placeholder">👤</div>
          {/if}
        </button>
      {/if}
      <div>
        <h1 class="app-title">Rehab Passport</h1>
        {#if profileNickname}
          <p class="app-subtitle">Welcome back, <strong>{profileNickname}</strong></p>
        {:else}
          <p class="app-subtitle">Your achievements. Your data. Your control.</p>
        {/if}
      </div>
    </div>
  </div>

  <div class="stats-row">
    <div class="stat-card points-card">
      <span class="stat-value">{totalPoints}</span>
      <span class="stat-label">Credits</span>
    </div>
    <div class="stat-card level-card">
      <span class="stat-emoji">{level.emoji}</span>
      <span class="stat-level">{level.name}</span>
    </div>
    <div class="stat-card count-card">
      <span class="stat-value">{credentials.length}</span>
      <span class="stat-label">Earned</span>
    </div>
  </div>

  <div class="tenant-row">
    <label class="tenant-label">
      Tenant ID
      <input
        type="text"
        bind:value={tenantId}
        placeholder="Your ID"
        class="tenant-input"
      />
    </label>
  </div>
</header>

<!-- Tabs -->
<nav class="tabs">
  <button
    class="tab"
    class:active={activeTab === 'earn'}
    onclick={() => activeTab = 'earn'}
  >
    Record Achievement
  </button>
  <button
    class="tab"
    class:active={activeTab === 'passport'}
    onclick={() => activeTab = 'passport'}
  >
    My Passport
  </button>
  <button
    class="tab"
    class:active={activeTab === 'create'}
    onclick={() => activeTab = 'create'}
  >
    Create
  </button>
  <button
    class="tab"
    class:active={activeTab === 'profile'}
    onclick={() => activeTab = 'profile'}
  >
    Profile
  </button>
</nav>

<!-- Content -->
<main class="content">
  {#if activeTab === 'earn'}
    <TaskBoard tasks={allTasks} onEarn={earnCredential} />
  {:else if activeTab === 'passport'}
    <Passport
      {credentials}
      onVerify={handleVerify}
      onExport={handleExport}
    />
  {:else if activeTab === 'create'}
    <CreateTask
      userPubKey={keyPair.publicKey}
      secretKey={keyPair.secretKey}
      {showToast}
      onTaskCreated={handleTaskCreated}
    />
  {:else if activeTab === 'profile'}
    <Profile userPubKey={keyPair.publicKey} {showToast} onProfileSaved={handleProfileSaved} />
  {/if}
</main>

<!-- Footer -->
<footer class="footer">
  <p class="footer-note">No tracking. Only positive actions you choose to record.</p>
  <button class="reset-btn" onclick={handleReset}>Clear all data</button>
</footer>

<style>
  /* --- Toast --- */
  .toast {
    position: fixed;
    top: 16px;
    left: 50%;
    transform: translateX(-50%);
    background: var(--primary);
    color: white;
    padding: 0.6rem 1.4rem;
    border-radius: 40px;
    font-size: 0.88rem;
    font-weight: 600;
    box-shadow: var(--shadow-lg);
    z-index: 100;
    animation: slideDown 0.3s ease;
    white-space: nowrap;
  }

  /* --- Header --- */
  .header {
    padding-top: 2rem;
    margin-bottom: 1.25rem;
  }

  .header-top {
    margin-bottom: 1.25rem;
  }

  .title-row {
    display: flex;
    align-items: center;
    gap: 0.85rem;
  }

  .profile-badge {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    overflow: hidden;
    border: 2.5px solid var(--primary-lighter);
    background: var(--primary-bg);
    padding: 0;
    box-shadow: var(--shadow-sm);
  }

  .profile-badge:hover {
    border-color: var(--primary);
    transform: scale(1.05);
  }

  .profile-badge-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .profile-badge-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.2rem;
  }

  .app-title {
    font-size: 1.6rem;
    font-weight: 700;
    color: var(--text);
    letter-spacing: -0.02em;
  }

  .app-subtitle {
    font-size: 0.82rem;
    color: var(--text-muted);
    margin-top: 0.15rem;
  }

  .app-subtitle strong {
    color: var(--primary);
    font-weight: 600;
  }

  /* --- Stats Row --- */
  .stats-row {
    display: grid;
    grid-template-columns: 1fr 1.3fr 1fr;
    gap: 0.6rem;
    margin-bottom: 1rem;
  }

  .stat-card {
    background: var(--card);
    border: 1.5px solid var(--border);
    border-radius: var(--radius);
    padding: 0.75rem;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
  }

  .points-card {
    background: var(--primary);
    border-color: var(--primary);
    color: white;
  }

  .points-card .stat-label {
    color: rgba(255, 255, 255, 0.8);
  }

  .stat-value {
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .stat-label {
    font-size: 0.72rem;
    font-weight: 500;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .stat-emoji {
    font-size: 1.3rem;
  }

  .stat-level {
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--primary);
  }

  /* --- Tenant --- */
  .tenant-row {
    margin-bottom: 0.25rem;
  }

  .tenant-label {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 0.78rem;
    font-weight: 500;
    color: var(--text-muted);
  }

  .tenant-input {
    flex: 1;
    font-size: 0.82rem;
    padding: 0.4rem 0.65rem;
  }

  /* --- Tabs --- */
  .tabs {
    display: flex;
    background: var(--card);
    border-radius: var(--radius);
    padding: 0.3rem;
    margin-bottom: 1.25rem;
    box-shadow: var(--shadow-sm);
    border: 1.5px solid var(--border);
  }

  .tab {
    flex: 1;
    padding: 0.55rem 0.3rem;
    font-size: 0.78rem;
    font-weight: 500;
    background: transparent;
    color: var(--text-muted);
    border-radius: var(--radius-sm);
    white-space: nowrap;
  }

  .tab.active {
    background: var(--primary);
    color: white;
    font-weight: 600;
    box-shadow: var(--shadow-sm);
  }

  .tab:not(.active):hover {
    color: var(--text);
    background: var(--bg);
  }

  /* --- Content --- */
  .content {
    min-height: 300px;
  }

  /* --- Footer --- */
  .footer {
    margin-top: 2.5rem;
    text-align: center;
    padding-top: 1.5rem;
    border-top: 1px solid var(--border);
  }

  .footer-note {
    font-size: 0.78rem;
    color: var(--text-muted);
    font-style: italic;
    margin-bottom: 0.75rem;
  }

  .reset-btn {
    font-size: 0.75rem;
    color: var(--text-muted);
    background: none;
    padding: 0.35rem 0.75rem;
    border-radius: 6px;
  }

  .reset-btn:hover {
    color: #e03131;
    background: #fff5f5;
  }
</style>
