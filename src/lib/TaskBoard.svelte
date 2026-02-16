<script>
  let { tasks, onEarn } = $props();

  let scanning = $state(false);
  let scanResult = $state(null);
  let lastEarned = $state(null);

  function earn(task) {
    onEarn(task.label, task.points);
    lastEarned = task.id;
    setTimeout(() => { lastEarned = null; }, 700);
  }

  async function simulateScan() {
    if (scanning) return;
    scanning = true;
    scanResult = null;

    // Simulate camera scanning delay
    await new Promise(r => setTimeout(r, 1800));

    // "Detect" a random task QR code
    const task = tasks[Math.floor(Math.random() * tasks.length)];
    scanResult = task;
    scanning = false;

    // Auto-award after brief display
    setTimeout(() => {
      onEarn(task.label, task.points);
      setTimeout(() => { scanResult = null; }, 600);
    }, 1200);
  }
</script>

<div class="board">
  <!-- QR Scan Section -->
  <div class="scan-section">
    <button class="scan-btn" onclick={simulateScan} disabled={scanning}>
      {#if scanning}
        <span class="scan-icon pulsing">📡</span>
        <span>Scanning...</span>
      {:else}
        <span class="scan-icon">📷</span>
        <span>Scan QR Code</span>
      {/if}
    </button>

    {#if scanResult}
      <div class="scan-result">
        <span class="check">✓</span> Found: {scanResult.label}
        <span class="points-badge">+{scanResult.points}</span>
      </div>
    {/if}

    <p class="scan-hint">QR codes are placed near each task area</p>
  </div>

  <!-- Divider -->
  <div class="divider">
    <span>or record manually</span>
  </div>

  <!-- Task Grid -->
  <div class="task-grid">
    {#each tasks as task (task.id)}
      <button
        class="task-card"
        class:earned={lastEarned === task.id}
        onclick={() => earn(task)}
      >
        <span class="task-icon">{task.icon}</span>
        <span class="task-label">{task.label}</span>
        <span class="task-points">+{task.points} credit{task.points !== 1 ? 's' : ''}</span>
      </button>
    {/each}
  </div>
</div>

<style>
  .board {
    animation: fadeIn 0.3s ease;
  }

  /* --- QR Scan --- */
  .scan-section {
    text-align: center;
    margin-bottom: 1.25rem;
  }

  .scan-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    background: var(--primary);
    color: white;
    font-size: 1.05rem;
    font-weight: 600;
    padding: 0.9rem 2rem;
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    width: 100%;
    justify-content: center;
  }

  .scan-btn:hover:not(:disabled) {
    background: #245a42;
    box-shadow: var(--shadow-lg);
  }

  .scan-btn:disabled {
    opacity: 0.85;
    cursor: wait;
  }

  .scan-icon {
    font-size: 1.3rem;
  }

  .pulsing {
    animation: pulse 0.8s ease infinite;
  }

  .scan-result {
    margin-top: 0.75rem;
    padding: 0.65rem 1rem;
    background: var(--primary-bg);
    color: var(--primary);
    border-radius: var(--radius-sm);
    font-weight: 600;
    font-size: 0.95rem;
    animation: slideDown 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  .check {
    font-size: 1.1rem;
  }

  .points-badge {
    background: var(--primary);
    color: white;
    padding: 0.15rem 0.55rem;
    border-radius: 20px;
    font-size: 0.8rem;
    font-weight: 700;
  }

  .scan-hint {
    margin-top: 0.5rem;
    font-size: 0.78rem;
    color: var(--text-muted);
  }

  /* --- Divider --- */
  .divider {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin: 1.25rem 0;
    color: var(--text-muted);
    font-size: 0.82rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .divider::before,
  .divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--border);
  }

  /* --- Task Grid --- */
  .task-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  .task-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
    padding: 1.1rem 0.75rem;
    background: var(--card);
    border-radius: var(--radius);
    box-shadow: var(--shadow-sm);
    border: 1.5px solid var(--border);
    transition: all 0.2s ease;
  }

  .task-card:hover {
    border-color: var(--primary-lighter);
    box-shadow: var(--shadow);
    background: #fafffe;
  }

  .task-card.earned {
    animation: pop 0.4s ease;
    background: var(--primary-bg);
    border-color: var(--primary-light);
  }

  .task-icon {
    font-size: 1.6rem;
  }

  .task-label {
    font-size: 0.82rem;
    font-weight: 500;
    color: var(--text);
    text-align: center;
    line-height: 1.3;
  }

  .task-points {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--primary);
    background: var(--primary-bg);
    padding: 0.15rem 0.55rem;
    border-radius: 20px;
  }
</style>
