<script lang="ts">
  import { onMount } from 'svelte';
  import {
    PORTFOLIO_META,
    RESUME_SECTION_ORDER,
    SECTIONS,
    buildResumePlainText,
    type PortfolioSection,
  } from '../data/portfolio';
  import {
    mountSandScene,
    type SandSceneController,
    type SelectedCardPayload,
  } from '../lib/sandScene';

  let canvasHost: HTMLDivElement | undefined = $state();
  let labelsLayer: HTMLDivElement | undefined = $state();

  let activeSection = $state<PortfolioSection | null>(null);
  let selectedCard = $state<SelectedCardPayload | null>(null);
  let orbitHandMode = $state(true);
  let moonMode = $state(false);
  let tideRising = $state(false);
  let resumeOpen = $state(false);
  let copyLabel = $state('COPY TEXT');
  let bottomHint = $state(
    'DRAG TO TILT / ORBIT · SWITCH TO DRAG SAND TO CARVE · CLICK ANY WORD TO BUILD'
  );

  let controller: SandSceneController | null = null;

  const resumeSections = $derived(
    RESUME_SECTION_ORDER.map((id) => SECTIONS.find((s) => s.id === id)).filter(
      (s): s is PortfolioSection => Boolean(s)
    )
  );

  onMount(() => {
    if (!canvasHost || !labelsLayer) return;

    controller = mountSandScene(canvasHost, labelsLayer, SECTIONS, {
      onSectionChange: (sec) => {
        activeSection = sec;
      },
      onCardSelect: (payload) => {
        selectedCard = payload;
      },
      onHintChange: (hint) => {
        bottomHint = hint;
      },
      onTideChange: (rising) => {
        tideRising = rising;
      },
      onMoonChange: (moon) => {
        moonMode = moon;
      },
      onResumeRequest: () => {
        resumeOpen = true;
      },
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && resumeOpen) {
        resumeOpen = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      controller?.destroy();
      controller = null;
    };
  });

  function toggleOrbitMode() {
    orbitHandMode = !orbitHandMode;
    controller?.setOrbitMode(orbitHandMode);
  }

  function handleSendTide() {
    controller?.triggerTide();
  }

  function toggleLightMode() {
    moonMode = !moonMode;
    controller?.setMoonMode(moonMode);
  }

  function handleCollapse() {
    controller?.collapseBackToShore();
  }

  function closeCard() {
    selectedCard = null;
    controller?.clearSelectedSign();
  }

  async function copyResumeText() {
    try {
      await navigator.clipboard.writeText(buildResumePlainText(SECTIONS));
      copyLabel = 'COPIED';
    } catch {
      copyLabel = 'COPY FAILED';
    }
    setTimeout(() => {
      copyLabel = 'COPY TEXT';
    }, 1600);
  }
</script>

<div class:moonlit-root={moonMode}>
<div id="canvas-host" bind:this={canvasHost}></div>
<div class="frame-chrome"></div>
<div id="labels-layer" bind:this={labelsLayer}></div>

<div class="top-bar">
  <div>
    {#if !activeSection}
      <div class="brand">
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <h1 onclick={handleCollapse}>{PORTFOLIO_META.name}</h1>
        <div class="sub">{PORTFOLIO_META.roleLine}</div>
      </div>
    {:else}
      <button class="back-btn visible" onclick={handleCollapse}>← COLLAPSE BACK TO SHORE</button>
    {/if}
  </div>

  <div class="top-right">
    <button
      class="hud-chip"
      class:active={orbitHandMode}
      onclick={toggleOrbitMode}
      title="Switch between orbiting camera and dragging sand"
    >
      {orbitHandMode ? 'HAND: ORBIT' : 'HAND: DRAG SAND'}
    </button>
    <button
      class="hud-chip"
      class:active={tideRising}
      onclick={handleSendTide}
      title="Send a gentle tide wave across the beach to smooth sand drawings"
    >
      {tideRising ? 'TIDE RISING…' : 'SEND TIDE'}
    </button>
    <button
      class="hud-chip"
      onclick={toggleLightMode}
      title="Switch between Paper & Ink and Night Ink"
    >
      {moonMode ? 'LIGHT: NIGHT INK' : 'LIGHT: PAPER & INK'}
    </button>
    <button
      class="hud-chip"
      onclick={() => (resumeOpen = true)}
      title="Open clean plain-text resume view"
    >
      RESUME
    </button>
  </div>
</div>

<div class="detail-card" class:open={Boolean(selectedCard)} aria-hidden={!selectedCard}>
  {#if selectedCard}
    <div class="detail-kicker">
      {selectedCard.parentLabel} // {selectedCard.child.label}
    </div>
    <div class="detail-head">
      <h2>{selectedCard.child.title}</h2>
      <button class="detail-close" onclick={closeCard} aria-label="Close">×</button>
    </div>
    {#if selectedCard.child.meta}
      <div class="detail-meta">{selectedCard.child.meta}</div>
    {/if}
    <p class="detail-desc">{selectedCard.child.desc}</p>
    {#if selectedCard.child.tags.length > 0}
      <div class="detail-tags">
        {#each selectedCard.child.tags as tag}
          <span class="detail-tag">{tag}</span>
        {/each}
      </div>
    {/if}
    {#if selectedCard.child.linkUrl && selectedCard.child.linkText}
      <a class="detail-link" href={selectedCard.child.linkUrl} target="_blank" rel="noopener">
        {selectedCard.child.linkText}
      </a>
    {/if}
  {/if}
</div>

<div class="bottom-strip">
  <span>{bottomHint}</span>
  <span class="coord-right">{PORTFOLIO_META.siteTag}</span>
</div>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="resume-backdrop"
  class:open={resumeOpen}
  aria-hidden={!resumeOpen}
  onclick={(e) => {
    if (e.target === e.currentTarget) resumeOpen = false;
  }}
>
  <div class="resume-sheet" role="dialog" aria-modal="true" aria-label="Sabrina Reyes Plain-Text Resume">
    <div class="resume-top">
      <div>
        <h2>{PORTFOLIO_META.name}</h2>
        <div class="resume-sub">{PORTFOLIO_META.resumeSub}</div>
      </div>
      <div class="resume-actions">
        <button class="hud-chip" onclick={copyResumeText}>{copyLabel}</button>
        <button class="hud-chip" onclick={() => (resumeOpen = false)}>CLOSE</button>
      </div>
    </div>

    <div>
      {#each resumeSections as sec}
        <div class="resume-section">
          <h3>{sec.label}</h3>
          {#each sec.children as ch}
            <div class="resume-item">
              <div class="resume-item-head">
                <span class="resume-item-title">{ch.title}</span>
                {#if ch.meta}
                  <span class="resume-item-meta">{ch.meta}</span>
                {/if}
              </div>
              <p class="resume-item-desc">{ch.desc}</p>
              {#if ch.linkUrl}
                <a class="resume-item-link" href={ch.linkUrl} target="_blank" rel="noopener">
                  {ch.linkText || ch.linkUrl}
                </a>
              {/if}
            </div>
          {/each}
        </div>
      {/each}
    </div>
  </div>
</div>
</div>
