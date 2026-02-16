<script>
  let { credentials, onVerify, onExport } = $props();

  let verifyResults = $state({});

  function verify(cred) {
    const result = onVerify(cred);
    verifyResults = { ...verifyResults, [cred.entries.id]: result };
  }

  function formatTime(iso) {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  }
</script>

<div class="passport">
  {#if credentials.length === 0}
    <div class="empty">
      <div class="empty-icon">🏅</div>
      <p class="empty-title">No credits yet</p>
      <p class="empty-sub">Start recording achievements to build your passport</p>
    </div>
  {:else}
    <!-- Header bar -->
    <div class="passport-bar">
      <span class="count">{credentials.length} credential{credentials.length !== 1 ? 's' : ''} earned</span>
      <button class="export-btn" onclick={onExport}>
        📄 Export Passport
      </button>
    </div>

    <!-- Info callout -->
    <div class="info-callout">
      <span class="info-icon">🔐</span>
      <p>Each credit is cryptographically signed and stored only on your device. You own this data.</p>
    </div>

    <!-- Credential list -->
    <div class="cred-list">
      {#each credentials as cred, i (cred.entries.id)}
        <div class="cred-card" style="animation-delay: {i * 0.05}s">
          <div class="cred-top">
            <span class="cred-task">{cred.entries.task}</span>
            <span class="cred-points">+{cred.entries.points}</span>
          </div>

          <div class="cred-meta">
            <span>Issued by {cred.entries.issuer}</span>
            <span>{formatTime(cred.entries.timestamp)}</span>
          </div>

          <div class="cred-footer">
            <button class="verify-btn" onclick={() => verify(cred)}>
              {#if verifyResults[cred.entries.id] === true}
                <span class="verified">✓ Signature valid</span>
              {:else if verifyResults[cred.entries.id] === false}
                <span class="invalid">✗ Invalid</span>
              {:else}
                🔍 Verify
              {/if}
            </button>
            <code class="sig" title={cred.signature}>
              {cred.signature.substring(0, 20)}…
            </code>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .passport {
    animation: fadeIn 0.3s ease;
  }

  /* --- Empty State --- */
  .empty {
    text-align: center;
    padding: 3rem 1rem;
  }

  .empty-icon {
    font-size: 3rem;
    margin-bottom: 0.75rem;
  }

  .empty-title {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 0.25rem;
  }

  .empty-sub {
    font-size: 0.88rem;
    color: var(--text-muted);
  }

  /* --- Header Bar --- */
  .passport-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.75rem;
  }

  .count {
    font-size: 0.85rem;
    font-weight: 500;
    color: var(--text-secondary);
  }

  .export-btn {
    background: var(--primary);
    color: white;
    font-size: 0.82rem;
    font-weight: 600;
    padding: 0.5rem 1rem;
    border-radius: var(--radius-sm);
  }

  .export-btn:hover {
    background: #245a42;
  }

  /* --- Info Callout --- */
  .info-callout {
    display: flex;
    align-items: flex-start;
    gap: 0.6rem;
    background: var(--primary-bg);
    border-radius: var(--radius-sm);
    padding: 0.75rem 1rem;
    margin-bottom: 1rem;
  }

  .info-icon {
    font-size: 1.1rem;
    flex-shrink: 0;
    margin-top: 0.1rem;
  }

  .info-callout p {
    font-size: 0.78rem;
    color: var(--primary);
    line-height: 1.5;
    font-weight: 500;
  }

  /* --- Credential Cards --- */
  .cred-list {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .cred-card {
    background: var(--card);
    border: 1.5px solid var(--border);
    border-radius: var(--radius);
    padding: 0.9rem 1rem;
    animation: slideDown 0.3s ease both;
  }

  .cred-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.35rem;
  }

  .cred-task {
    font-weight: 600;
    font-size: 0.92rem;
  }

  .cred-points {
    font-weight: 700;
    font-size: 0.9rem;
    color: var(--primary);
    background: var(--primary-bg);
    padding: 0.1rem 0.55rem;
    border-radius: 20px;
  }

  .cred-meta {
    display: flex;
    justify-content: space-between;
    font-size: 0.76rem;
    color: var(--text-muted);
    margin-bottom: 0.5rem;
  }

  .cred-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 0.5rem;
    border-top: 1px solid var(--border);
  }

  .verify-btn {
    font-size: 0.78rem;
    font-weight: 500;
    color: var(--text-secondary);
    background: none;
    padding: 0.3rem 0.6rem;
    border-radius: 6px;
  }

  .verify-btn:hover {
    background: var(--primary-bg);
    color: var(--primary);
  }

  .verified {
    color: var(--success);
    font-weight: 600;
  }

  .invalid {
    color: #e03131;
    font-weight: 600;
  }

  .sig {
    font-size: 0.65rem;
    color: var(--text-muted);
    background: var(--bg);
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    font-family: 'SF Mono', 'Fira Code', monospace;
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
