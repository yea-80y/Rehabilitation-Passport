<script>
  import { createCampaignPod } from './pod.js';
  import { publishCampaignToSwarm, saveCampaignList, loadCampaignList } from './swarm.js';

  let { userPubKey, secretKey, showToast, onTaskCreated } = $props();

  const ICONS = ['🧹','🗑️','👕','🤝','💬','🎯','🏃','📚','🎨','🌱','❤️','🍳','🧘','🎵','🔧','🏠'];

  let label = $state('');
  let points = $state(1);
  let selectedIcon = $state('🌱');
  let publishing = $state(false);
  let publishedPod = $state(null);
  let swarmRef = $state(null);

  let isValid = $derived(label.trim().length >= 3 && points >= 1 && points <= 10);

  async function publishTask() {
    if (!isValid || publishing) return;
    publishing = true;
    publishedPod = null;
    swarmRef = null;

    try {
      // 1. Create and sign the campaign POD
      const pod = createCampaignPod(
        { label: label.trim(), points, icon: selectedIcon, creatorPubKey: userPubKey },
        secretKey
      );

      // 2. Publish to Swarm
      const ref = await publishCampaignToSwarm(pod);

      // 3. Update the campaign list feed
      const existing = await loadCampaignList(userPubKey);
      const updated = [...existing, ref];
      await saveCampaignList(userPubKey, updated);

      publishedPod = pod;
      swarmRef = ref;

      // 4. Notify parent
      onTaskCreated({
        id: pod.entries.id,
        icon: selectedIcon,
        label: label.trim(),
        points,
        swarmRef: ref,
        pod,
      });

      showToast('Campaign published to Swarm!');

      // Reset form
      label = '';
      points = 1;
      selectedIcon = '🌱';
    } catch (e) {
      console.error('Failed to publish:', e);
      showToast('Failed to publish - check connection');
    }
    publishing = false;
  }
</script>

<div class="create">
  <div class="create-header">
    <h3>Create a Campaign</h3>
    <p>Define a new positive action. It will be signed with your identity and published to the decentralised network.</p>
  </div>

  <!-- Icon Picker -->
  <div class="field">
    <span class="field-label">Choose an Icon</span>
    <div class="icon-grid">
      {#each ICONS as icon}
        <button
          class="icon-btn"
          class:selected={selectedIcon === icon}
          onclick={() => selectedIcon = icon}
        >
          {icon}
        </button>
      {/each}
    </div>
  </div>

  <!-- Task Name -->
  <div class="field">
    <label class="field-label" for="task-label">Task Name</label>
    <input
      id="task-label"
      type="text"
      bind:value={label}
      placeholder="e.g. Cooked dinner for housemates"
      class="field-input"
      maxlength="60"
    />
  </div>

  <!-- Points -->
  <div class="field">
    <label class="field-label" for="task-points">Credits Awarded</label>
    <div class="points-row">
      <button class="points-btn" onclick={() => points = Math.max(1, points - 1)}>-</button>
      <span class="points-display">{points}</span>
      <button class="points-btn" onclick={() => points = Math.min(10, points + 1)}>+</button>
      <span class="points-hint">credit{points !== 1 ? 's' : ''}</span>
    </div>
  </div>

  <!-- Preview -->
  {#if label.trim()}
    <div class="preview">
      <span class="preview-label">Preview</span>
      <div class="preview-card">
        <span class="preview-icon">{selectedIcon}</span>
        <span class="preview-task">{label.trim()}</span>
        <span class="preview-points">+{points} credit{points !== 1 ? 's' : ''}</span>
      </div>
    </div>
  {/if}

  <!-- Publish Button -->
  <button
    class="publish-btn"
    onclick={publishTask}
    disabled={!isValid || publishing}
  >
    {#if publishing}
      <span class="spinner-inline"></span>
      Publishing to Swarm...
    {:else}
      🐝 Sign & Publish Campaign
    {/if}
  </button>

  <!-- Published Confirmation -->
  {#if publishedPod && swarmRef}
    <div class="published">
      <div class="published-header">
        <span>✓</span> Campaign published!
      </div>
      <div class="published-details">
        <div class="detail-row">
          <span class="detail-label">Swarm Reference</span>
          <code class="detail-value">{swarmRef}</code>
        </div>
        <div class="detail-row">
          <span class="detail-label">POD Signature</span>
          <code class="detail-value">{publishedPod.signature.substring(0, 44)}...</code>
        </div>
        <div class="detail-row">
          <span class="detail-label">Signed By</span>
          <code class="detail-value">{publishedPod.entries.creatorPubKey.substring(0, 32)}...</code>
        </div>
      </div>
    </div>
  {/if}

  <!-- Info -->
  <div class="info-box">
    <span class="info-icon">🔍</span>
    <div>
      <p class="info-title">How it works</p>
      <p class="info-desc">Your campaign is signed as a POD (Provable Object Data) using your Ed25519 key, then published to Ethereum Swarm. Anyone can verify who created it, and no one can tamper with it.</p>
    </div>
  </div>
</div>

<style>
  .create {
    animation: fadeIn 0.3s ease;
  }

  .create-header {
    margin-bottom: 1.5rem;
  }

  .create-header h3 {
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--text);
    margin-bottom: 0.25rem;
  }

  .create-header p {
    font-size: 0.8rem;
    color: var(--text-muted);
    line-height: 1.5;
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
    font-size: 0.92rem;
  }

  /* --- Icon Grid --- */
  .icon-grid {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 0.35rem;
  }

  .icon-btn {
    width: 100%;
    aspect-ratio: 1;
    font-size: 1.2rem;
    background: var(--card);
    border: 1.5px solid var(--border);
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }

  .icon-btn:hover {
    border-color: var(--primary-lighter);
    background: var(--primary-bg);
  }

  .icon-btn.selected {
    border-color: var(--primary);
    background: var(--primary-bg);
    box-shadow: 0 0 0 2px var(--primary-lighter);
  }

  /* --- Points --- */
  .points-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .points-btn {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--card);
    border: 1.5px solid var(--border);
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--text);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .points-btn:hover {
    background: var(--primary-bg);
    border-color: var(--primary);
  }

  .points-display {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--primary);
    min-width: 2rem;
    text-align: center;
  }

  .points-hint {
    font-size: 0.82rem;
    color: var(--text-muted);
  }

  /* --- Preview --- */
  .preview {
    margin-bottom: 1.25rem;
  }

  .preview-label {
    display: block;
    font-size: 0.72rem;
    font-weight: 500;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin-bottom: 0.35rem;
  }

  .preview-card {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.75rem 1rem;
    background: var(--card);
    border: 1.5px solid var(--primary-lighter);
    border-radius: var(--radius);
    animation: fadeIn 0.2s ease;
  }

  .preview-icon {
    font-size: 1.4rem;
  }

  .preview-task {
    flex: 1;
    font-size: 0.88rem;
    font-weight: 500;
  }

  .preview-points {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--primary);
    background: var(--primary-bg);
    padding: 0.15rem 0.55rem;
    border-radius: 20px;
    white-space: nowrap;
  }

  /* --- Publish Button --- */
  .publish-btn {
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

  .publish-btn:hover:not(:disabled) {
    background: #245a42;
    box-shadow: var(--shadow-lg);
  }

  .publish-btn:disabled {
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

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  /* --- Published Confirmation --- */
  .published {
    background: #e6f9ed;
    border: 1.5px solid #a3e4b8;
    border-radius: var(--radius);
    padding: 0.85rem 1rem;
    margin-bottom: 1rem;
    animation: slideDown 0.3s ease;
  }

  .published-header {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    font-weight: 700;
    font-size: 0.92rem;
    color: #1b7a3d;
    margin-bottom: 0.6rem;
  }

  .published-header span {
    font-size: 1.1rem;
  }

  .published-details {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .detail-row {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  .detail-label {
    font-size: 0.68rem;
    font-weight: 500;
    color: #2d8a4e;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .detail-value {
    font-size: 0.62rem;
    color: #1b7a3d;
    background: rgba(27, 122, 61, 0.1);
    padding: 0.3rem 0.5rem;
    border-radius: 4px;
    font-family: 'SF Mono', 'Fira Code', monospace;
    word-break: break-all;
    line-height: 1.5;
  }

  /* --- Info Box --- */
  .info-box {
    display: flex;
    gap: 0.75rem;
    background: #fff8e1;
    border: 1.5px solid #ffe082;
    border-radius: var(--radius);
    padding: 0.85rem 1rem;
    margin-bottom: 1rem;
  }

  .info-icon {
    font-size: 1.2rem;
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
</style>
