/* Antigravity ChatGPT-style model intelligence slider. Zero dependencies, 100% local. */
;(() => {
  'use strict';
  if (typeof window === 'undefined' || window.self !== window.top) return;
  if (window.__agyModelSliderInstalled) return;
  window.__agyModelSliderInstalled = true;

  const TIER_ORDER = [
    { match: /^(light|minimal|low|fast)$/i, key: 'Light', desc: 'fastest' },
    { match: /^(medium|balanced|standard)$/i, key: 'Medium', desc: 'balanced' },
    { match: /^(high|thinking)$/i, key: 'High', desc: 'smarter' },
    { match: /^(extra\s*high|xhigh|very\s*high)$/i, key: 'Extra High', desc: 'much smarter' },
    { match: /^(ultra|max)$/i, key: 'Ultra', desc: 'smartest, consumes usage limits faster' }
  ];

  const DEFAULT_TIERS = [
    { key: 'Light', rawTier: 'Light', valuetext: 'Light — fastest' },
    { key: 'Medium', rawTier: 'Medium', valuetext: 'Medium — balanced' },
    { key: 'High', rawTier: 'High', valuetext: 'High — smarter' },
    { key: 'Extra High', rawTier: 'Extra High', valuetext: 'Extra High — much smarter' },
    { key: 'Ultra', rawTier: 'Ultra', valuetext: 'Ultra — smartest, consumes usage limits faster' }
  ];

  const MODEL_NAME_RE = /\b(gemini|claude|gpt|opus|sonnet|haiku|flash|pro|argon|o[134](?:\b|-)|deepseek|llama|qwen)\b/i;
  const TIER_SUFFIX_RE = /(?:\s*\((Light|Minimal|Low|Fast|Medium|Balanced|High|Thinking|Extra\s+High|XHigh|Very\s+High|Ultra|Max)\)|\s+(Light|Minimal|Low|Fast|Medium|Balanced|High|Thinking|Extra\s+High|XHigh|Very\s+High|Ultra|Max))$/i;

  function tierRank(name) {
    const s = String(name || '').trim();
    const idx = TIER_ORDER.findIndex(t => t.match.test(s));
    return idx >= 0 ? idx : 1;
  }

  function tierDesc(name) {
    const s = String(name || '').trim();
    const hit = TIER_ORDER.find(t => t.match.test(s));
    return hit ? `${s} — ${hit.desc}` : s;
  }

  function parseModelLabel(raw) {
    const clean = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!clean) return { baseName: '', tierLabel: '', rawLabel: '' };
    const m = clean.match(TIER_SUFFIX_RE);
    if (!m) return { baseName: clean, tierLabel: '', rawLabel: clean };
    const tierLabel = (m[1] || m[2] || '').replace(/\s+/g, ' ').trim();
    const baseName = clean.slice(0, m.index).trim();
    return { baseName: baseName || clean, tierLabel, rawLabel: clean };
  }

  function groupModelConfigs(labels) {
    const map = new Map();
    for (const raw of labels || []) {
      const text = typeof raw === 'string' ? raw : raw?.label;
      if (!text) continue;
      const parsed = parseModelLabel(text);
      if (!parsed.baseName) continue;
      let group = map.get(parsed.baseName);
      if (!group) {
        group = { baseName: parsed.baseName, variants: [] };
        map.set(parsed.baseName, group);
      }
      const key = parsed.tierLabel || 'Default';
      if (!group.variants.some(v => v.key.toLowerCase() === key.toLowerCase())) {
        group.variants.push({
          key,
          rawLabel: parsed.rawLabel,
          rank: parsed.tierLabel ? tierRank(parsed.tierLabel) : 1,
          valuetext: parsed.tierLabel ? tierDesc(parsed.tierLabel) : parsed.rawLabel
        });
      }
    }
    for (const g of map.values()) {
      g.variants.sort((a, b) => a.rank - b.rank || a.key.localeCompare(b.key));
    }
    return [...map.values()];
  }

  if (typeof HTMLElement !== 'undefined' && typeof customElements !== 'undefined' && !customElements.get('antigravity-model-selector')) {
    class AntigravityModelSelector extends HTMLElement {
      static observedAttributes = ['value', 'model-name', 'theme-mode'];

      #tiers = DEFAULT_TIERS.map(t => ({ ...t }));
      #models = [];
      #index = 1;
      #dragPos = null;
      #open = false;
      #view = 'menu'; // 'menu' | 'advanced' | 'models'
      #dragging = false;
      #activePointer = null;
      #dragGeom = null;
      #hoveringSlider = false;
      #bound = false;
      #particles = [];
      #raf = 0;
      #sparkLast = 0;
      #sparkBox = null;
      #confettiParts = [];
      #confettiRaf = 0;
      #confettiLast = 0;
      #confettiBox = null;
      #lastBurst = 0;
      #burstFiredThisGesture = false;
      #snapSettleCb = null;
      #resizeObserver = null;
      #closeTimer = 0;
      #snapTimer = 0;
      #reducedMotion = typeof matchMedia === 'function'
        ? matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };

      #onDocPointerDown = (e) => {
        if (applyingNative) return;
        if (!e.composedPath().includes(this)) this.#close();
      };
      #onMotionPrefChange = () => {
        if (this.#open && this.#view === 'advanced') this.#startSparkles();
        if (this.#reducedMotion.matches) this.#stopConfetti();
      };

      constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.innerHTML = `
        <style>
          :host {
            --blue: #0371DD;
            --violet: #A278FB;
            --ultra-text: #7C3AED;
            --ink: #1A1D21;
            --ink-2: #757982;
            --ink-3: #B6B8BE;
            --track: #E1E1E4;
            --pill-bg: rgba(241, 242, 243, 0.92);
            --pill-bg-hover: rgba(232, 233, 235, 0.98);
            --pill-border: rgba(26, 29, 33, 0.08);
            --card: #FFFFFF;
            --card-shadow: 0 0 0 0.5px rgba(26, 29, 33, 0.06), 0 2px 6px rgba(26, 29, 33, 0.08), 0 12px 32px rgba(26, 29, 33, 0.16);
            --row-hover: #F3F4F6;
            --hairline: #ECECEE;
            --r-card: 16px;
            --r-row: 10px;
            --ease-out: cubic-bezier(0.32, 0.72, 0, 1);
            --ease-swap: cubic-bezier(0.2, 0, 0, 1);
            --spring: linear(0, 0.062 3.4%, 0.24 7.5%, 0.51 12.5%, 0.76 17.9%, 0.905 22.4%,
              0.997 27.2%, 1.038 32.4%, 1.05 37.4%, 1.044 42.7%, 1.028 49.2%,
              1.012 56.9%, 1.003 65.7%, 0.999 76%, 1);
            display: inline-block;
            position: relative;
            font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
            -webkit-font-smoothing: antialiased;
            font-variant-numeric: tabular-nums;
            user-select: none;
            -webkit-user-select: none;
          }
          :host([theme-mode="dark"]) {
            --ultra-text: #C4B5FD;
            --ink: #F3F4F6;
            --ink-2: #A1A6B2;
            --ink-3: #6C7280;
            --track: #2D323E;
            --pill-bg: rgba(34, 38, 48, 0.86);
            --pill-bg-hover: rgba(46, 51, 64, 0.95);
            --pill-border: rgba(255, 255, 255, 0.12);
            --card: #1C2029;
            --card-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1), 0 4px 12px rgba(0, 0, 0, 0.35), 0 16px 36px rgba(0, 0, 0, 0.45);
            --row-hover: rgba(255, 255, 255, 0.07);
            --hairline: rgba(255, 255, 255, 0.09);
          }
          * { box-sizing: border-box; }
          button {
            font: inherit;
            border: 0;
            background: none;
            padding: 0;
            cursor: pointer;
            color: inherit;
            -webkit-tap-highlight-color: transparent;
          }
          svg { display: block; }
          .visually-hidden {
            position: absolute;
            width: 1px; height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
          }

          /* ============ trigger pill ============ */
          .pill {
            min-width: 150px;
            max-width: 260px;
            height: 28px;
            border-radius: 999px;
            background: var(--pill-bg);
            border: 1px solid var(--pill-border);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            position: relative;
            padding: 0 28px 0 11px;
            transition: background-color 140ms var(--ease-out), scale 140ms var(--ease-out);
          }
          .pill:hover { background: var(--pill-bg-hover); }
          .pill:active { scale: 0.98; }
          .pill:focus-visible {
            outline: 2px solid var(--blue);
            outline-offset: 2px;
          }
          .pill .bolt { color: var(--ink); margin-right: 5px; flex: none; }
          .pill .label {
            font-size: 12.5px;
            font-weight: 600;
            color: var(--ink);
            letter-spacing: -0.01em;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .pill .tier {
            font-weight: 400;
            color: var(--ink-2);
            margin-left: 5px;
            display: inline-block;
            transition: color 220ms var(--ease-out);
          }
          .pill .tier:empty { display: none; }
          .pill .tier.is-ultra { color: var(--ultra-text); font-weight: 500; }
          .pill .chev {
            position: absolute;
            right: 10px;
            top: 50%;
            translate: 0 -50%;
            color: var(--ink-2);
            transition: rotate 200ms var(--ease-out);
          }
          .pill[aria-expanded="true"] .chev { rotate: 180deg; }

          /* ============ Popover ============ */
          .popover {
            position: absolute;
            bottom: calc(100% + 8px);
            left: 0;
            width: 256px;
            background: var(--card);
            border-radius: var(--r-card);
            box-shadow: var(--card-shadow);
            transform-origin: 20% calc(100% + 16px);
            overflow: hidden;
            z-index: 10;
            display: none;
            opacity: 0;
            scale: 0.96;
            translate: 0 4px;
            transition:
              opacity 150ms cubic-bezier(0.4, 0, 1, 1),
              scale 150ms cubic-bezier(0.4, 0, 1, 1),
              translate 150ms cubic-bezier(0.4, 0, 1, 1),
              height 260ms var(--ease-out);
          }
          .popover.is-open {
            opacity: 1;
            scale: 1;
            translate: 0 0;
            transition:
              opacity 220ms var(--ease-out),
              scale 220ms var(--ease-out),
              translate 220ms var(--ease-out),
              height 260ms var(--ease-out);
          }

          .view {
            width: 100%;
            transition: opacity 180ms var(--ease-swap), translate 180ms var(--ease-swap), filter 180ms var(--ease-swap);
          }
          .view.is-hidden {
            position: absolute;
            inset: 0 0 auto 0;
            opacity: 0;
            pointer-events: none;
            filter: blur(4px);
          }
          .view-menu.is-hidden { translate: -10px 0; }
          .view-advanced.is-hidden, .view-models.is-hidden { translate: 10px 0; }

          /* ---- menu view ---- */
          .view-menu { padding: 8px 8px 6px; }
          .row {
            width: 100%;
            height: 36px;
            border-radius: var(--r-row);
            display: flex;
            align-items: center;
            padding: 0 10px 0 12px;
            gap: 8px;
            text-align: left;
            transition: background-color 120ms var(--ease-out);
          }
          .row:hover { background: var(--row-hover); }
          .row:focus-visible, .adv-chip:focus-visible, .back-btn:focus-visible, .model-opt:focus-visible {
            outline: 2px solid var(--blue);
            outline-offset: 2px;
          }
          .row .k { font-size: 13.5px; font-weight: 600; color: var(--ink); letter-spacing: -0.01em; flex: 1; }
          .row .v { font-size: 13px; color: var(--ink-2); max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          .row .c { color: var(--ink-3); flex: none; }
          .menu-stagger .row {
            animation: row-in 260ms var(--ease-out) backwards;
          }
          .menu-stagger .row:nth-child(2) { animation-delay: 30ms; }
          .menu-stagger .adv-chip-wrap { animation: row-in 260ms var(--ease-out) 60ms backwards; }
          @keyframes row-in {
            from { opacity: 0; translate: 0 5px; }
            to   { opacity: 1; translate: 0 0; }
          }
          .divider {
            height: 1px;
            background: var(--hairline);
            margin: 5px 3px;
          }
          .adv-chip {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            height: 32px;
            padding: 0 12px;
            border-radius: var(--r-row);
            font-size: 13.5px;
            color: var(--ink-2);
            transition: background-color 120ms var(--ease-out), color 120ms var(--ease-out);
          }
          .adv-chip:hover { background: var(--row-hover); color: var(--ink); }
          .adv-chip svg { translate: 0 1px; }

          /* ---- models list view ---- */
          .view-models { padding: 10px 8px 8px; }
          .models-hdr {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 4px 6px;
          }
          .models-list {
            max-height: 210px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 2px;
            scrollbar-width: thin;
          }
          .model-opt {
            width: 100%;
            min-height: 34px;
            border-radius: var(--r-row);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 6px 10px;
            font-size: 13px;
            color: var(--ink);
            text-align: left;
            transition: background-color 120ms var(--ease-out);
          }
          .model-opt:hover { background: var(--row-hover); }
          .model-opt[aria-selected="true"] { font-weight: 600; background: var(--row-hover); }
          .model-opt .check { color: var(--blue); font-size: 12px; flex: none; }
          .model-opt .tiers-hint { font-size: 11px; color: var(--ink-2); font-weight: 400; }

          /* ---- advanced view ---- */
          .view-advanced { padding: 13px 16px 15px; }
          .adv-header {
            position: relative;
            height: 22px;
            margin-bottom: 13px;
          }
          .hdr-layer {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            opacity: 0;
            translate: 0 3px;
            filter: blur(3px);
            pointer-events: none;
            transition: opacity 200ms var(--ease-swap), translate 200ms var(--ease-swap), filter 200ms var(--ease-swap);
          }
          .hdr-layer.is-active {
            opacity: 1;
            translate: 0 0;
            filter: blur(0);
            pointer-events: auto;
          }
          .hdr-adv { justify-content: space-between; }
          .back-btn {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 13.5px;
            color: var(--ink-2);
            border-radius: 7px;
            min-height: 30px;
            padding: 0 8px;
            margin-left: -8px;
            transition: color 140ms var(--ease-out), background-color 140ms var(--ease-out);
          }
          .back-btn:hover { color: var(--ink); background: var(--row-hover); }
          .back-btn .c { color: var(--ink-3); transition: translate 160ms var(--ease-out); }
          .back-btn:hover .c { translate: 2px 0; }
          .hdr-adv .bolt-badge { color: var(--blue); margin-right: 1px; }
          .hdr-labels { justify-content: space-between; }
          .hdr-labels span { font-size: 13.5px; color: var(--ink-2); }
          .hdr-warning { justify-content: center; }
          .hdr-warning span {
            font-size: 13px;
            font-weight: 600;
            letter-spacing: -0.01em;
            background: linear-gradient(90deg, #7C3AED, #9333EA);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
          }
          :host([theme-mode="dark"]) .hdr-warning span {
            background: linear-gradient(90deg, #A78BFA, #C084FC);
            -webkit-background-clip: text;
            background-clip: text;
          }

          /* ---- slider ---- */
          .slider {
            position: relative;
            height: 38px;
            touch-action: none;
            cursor: grab;
            outline: none;
          }
          .slider.is-dragging { cursor: grabbing; }
          .slider:focus-visible::after {
            content: "";
            position: absolute;
            inset: -4px;
            border-radius: 999px;
            border: 2px solid var(--blue);
            pointer-events: none;
          }
          .track {
            position: absolute;
            left: 0; right: 0;
            top: 50%;
            translate: 0 -50%;
            height: 28px;
            border-radius: 999px;
            background: var(--track);
            overflow: hidden;
          }
          .ticks {
            position: absolute;
            inset: 0;
            pointer-events: none;
          }
          .tick {
            position: absolute;
            top: 50%;
            width: 5px;
            height: 5px;
            border-radius: 999px;
            background: var(--ink-3);
            translate: -50% -50%;
          }
          .fill {
            position: absolute;
            left: 0; top: 0; bottom: 0;
            border-radius: 999px;
            background: var(--blue);
            overflow: hidden;
            width: 50%;
          }
          .fill::after {
            content: "";
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg, #2E61D4 0%, #A57BFD 65%, #8B73F3 100%);
            opacity: 0;
            transition: opacity 300ms var(--ease-out);
          }
          .slider.is-ultra .fill::after { opacity: 1; }
          .sparkles {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: 1;
          }
          .confetti {
            position: absolute;
            left: -32px;
            top: -40px;
            pointer-events: none;
            z-index: 3;
          }
          .knob {
            position: absolute;
            top: 50%;
            width: 34px;
            height: 34px;
            border-radius: 999px;
            background: #fff;
            translate: -50% -50%;
            left: 50%;
            box-shadow:
              0 0 0 0.5px rgba(26, 29, 33, 0.03),
              0 1px 2px rgba(26, 29, 33, 0.10),
              0 2px 6px rgba(26, 29, 33, 0.14);
            transition: scale 140ms var(--ease-out);
          }
          .knob::after {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: 999px;
            box-shadow:
              0 2px 3px rgba(26, 29, 33, 0.10),
              0 4px 10px rgba(26, 29, 33, 0.14);
            opacity: 0;
            transition: opacity 140ms var(--ease-out);
          }
          .slider.is-snapping .fill { transition: width 380ms var(--spring); }
          .slider.is-snapping .knob { transition: left 380ms var(--spring), scale 140ms var(--ease-out); }
          .slider.is-dragging .knob { scale: 1.04; }
          .slider.is-dragging .knob::after { opacity: 1; }

          .tier-footer {
            display: flex;
            justify-content: space-between;
            margin-top: 8px;
            font-size: 11px;
            color: var(--ink-2);
          }
          .tier-footer .active-tier { font-weight: 600; color: var(--ink); }
          .slider.is-ultra + .tier-footer .active-tier { color: var(--ultra-text); }

          @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
          }
        </style>

        <button class="pill" type="button" aria-haspopup="dialog" aria-expanded="false">
          <svg class="bolt" width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M11.983 1.907a.75.75 0 0 0-1.292-.657l-8.5 9.5A.75.75 0 0 0 2.75 12h6.572l-1.305 6.093a.75.75 0 0 0 1.292.657l8.5-9.5A.75.75 0 0 0 17.25 8h-6.572l1.305-6.093Z"/>
          </svg>
          <span class="label"><span class="model-name">Gemini</span><span class="tier">Medium</span></span>
          <svg class="chev" width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2.5 4.25 6 7.75l3.5-3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <div class="popover" role="dialog" aria-label="Model settings">
          <div class="view view-menu">
            <button class="row" type="button" data-row="model">
              <span class="k">Model</span><span class="v model-v">Gemini</span>
              <svg class="c" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M4.25 2.5 7.75 6l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button class="row" type="button" data-row="effort">
              <span class="k">Effort</span><span class="v effort-v">Medium</span>
              <svg class="c" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M4.25 2.5 7.75 6l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <div class="divider" role="separator"></div>
            <div class="adv-chip-wrap">
              <button class="adv-chip" type="button">
                Advanced
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M2.5 7.75 6 4.25l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </button>
            </div>
          </div>

          <div class="view view-models is-hidden">
            <div class="models-hdr">
              <button class="back-btn models-back" type="button">
                <svg class="c" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M7.75 2.5 4.25 6l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Model
              </button>
            </div>
            <div class="models-list" role="listbox" aria-label="Available models"></div>
          </div>

          <div class="view view-advanced is-hidden">
            <div class="adv-header">
              <div class="hdr-layer hdr-adv is-active">
                <button class="back-btn adv-back" type="button">
                  Advanced
                  <svg class="c" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M4.25 2.5 7.75 6l-3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </button>
                <svg class="bolt-badge" width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M11.983 1.907a.75.75 0 0 0-1.292-.657l-8.5 9.5A.75.75 0 0 0 2.75 12h6.572l-1.305 6.093a.75.75 0 0 0 1.292.657l8.5-9.5A.75.75 0 0 0 17.25 8h-6.572l1.305-6.093Z"/>
                </svg>
              </div>
              <div class="hdr-layer hdr-labels">
                <span>Faster</span><span>Smarter</span>
              </div>
              <div class="hdr-layer hdr-warning">
                <span>Consumes usage limits faster</span>
              </div>
            </div>

            <div class="slider" role="slider" tabindex="0"
                 aria-orientation="horizontal"
                 aria-label="Model intelligence"
                 aria-describedby="slider-desc"
                 aria-valuemin="0" aria-valuemax="4">
              <span class="visually-hidden" id="slider-desc">Left for faster responses, right for smarter responses.</span>
              <div class="track">
                <div class="ticks"></div>
                <div class="fill">
                  <canvas class="sparkles" aria-hidden="true"></canvas>
                </div>
              </div>
              <div class="knob"></div>
              <canvas class="confetti" aria-hidden="true"></canvas>
            </div>
            <div class="tier-footer">
              <span class="active-tier">Medium</span>
              <span class="tier-count"></span>
            </div>
          </div>
        </div>
        `;
      }

      connectedCallback() {
        const $ = (s) => this.shadowRoot.querySelector(s);
        this.$pill = $('.pill');
        this.$tier = $('.tier');
        this.$modelName = $('.model-name');
        this.$popover = $('.popover');
        this.$menu = $('.view-menu');
        this.$modelsView = $('.view-models');
        this.$modelsList = $('.models-list');
        this.$advanced = $('.view-advanced');
        this.$modelRow = $('[data-row="model"]');
        this.$effortRow = $('[data-row="effort"]');
        this.$advChip = $('.adv-chip');
        this.$backBtn = $('.adv-back');
        this.$modelsBack = $('.models-back');
        this.$hdrAdv = $('.hdr-adv');
        this.$hdrLabels = $('.hdr-labels');
        this.$hdrWarning = $('.hdr-warning');
        this.$slider = $('.slider');
        this.$track = $('.track');
        this.$ticks = $('.ticks');
        this.$fill = $('.fill');
        this.$knob = $('.knob');
        this.$canvas = $('.sparkles');
        this.$confetti = $('.confetti');
        this.$effortV = $('.effort-v');
        this.$modelV = $('.model-v');
        this.$activeTier = $('.active-tier');
        this.$tierCount = $('.tier-count');

        if (this.hasAttribute('value')) {
          this.#index = this.#clampIndex(parseInt(this.getAttribute('value'), 10));
        }
        if (this.hasAttribute('model-name')) {
          const name = this.getAttribute('model-name');
          this.$modelName.textContent = name;
          this.$modelV.textContent = name;
        }

        if (!this.#bound) {
          this.#bound = true;
          this.#buildTicks();
          this.#bind();
        }
        this.#reducedMotion.addEventListener?.('change', this.#onMotionPrefChange);
        this.#renderState({ animateTier: false });

        if (typeof ResizeObserver !== 'undefined') {
          this.#resizeObserver = new ResizeObserver(() => {
            this.#layoutSlider();
            this.#sizeCanvas();
            if (this.#dragging) {
              this.#dragGeom = { rect: this.$track.getBoundingClientRect(), ...this.#metrics() };
            }
            if (this.#open && this.#view === 'advanced') this.#startSparkles();
          });
          this.#resizeObserver.observe(this.$track);
        }
      }

      disconnectedCallback() {
        this.#resizeObserver?.disconnect();
        this.#resizeObserver = null;
        this.#reducedMotion.removeEventListener?.('change', this.#onMotionPrefChange);
        document.removeEventListener('pointerdown', this.#onDocPointerDown, true);
        cancelAnimationFrame(this.#raf);
        this.#raf = 0;
        this.#stopConfetti();
        this.#snapSettleCb = null;
        clearTimeout(this.#closeTimer);
        clearTimeout(this.#snapTimer);
        this.#open = false;
        this.#dragging = false;
        this.#activePointer = null;
        this.#dragGeom = null;
        this.#dragPos = null;
        this.#hoveringSlider = false;
        this.$pill?.setAttribute('aria-expanded', 'false');
        this.$popover?.classList.remove('is-open');
        if (this.$popover) this.$popover.style.display = 'none';
        this.$slider?.classList.remove('is-dragging', 'is-snapping');
      }

      attributeChangedCallback(name, _old, val) {
        if (!this.$pill) return;
        if (name === 'value') {
          const i = this.#clampIndex(parseInt(val, 10));
          if (i !== this.#index) {
            this.#index = i;
            const max = this.#maxIndex();
            this.#snapSettleCb = i === max && max > 0 ? () => { if (this.#index === this.#maxIndex()) this.#fireConfetti(); } : null;
            this.#renderState({ snap: true });
            if (i === max && this.#reducedMotion.matches) this.#snapSettleCb = null;
          }
        }
        if (name === 'model-name' && val) {
          this.$modelName.textContent = val;
          this.$modelV.textContent = val;
        }
      }

      get value() { return this.#index; }
      set value(v) { this.setAttribute('value', String(this.#clampIndex(v))); }
      get tier() { return this.#tiers[this.#index]?.key || ''; }
      get isOpen() { return this.#open; }

      setCatalog(groups, activeRawLabel) {
        this.#models = Array.isArray(groups) ? groups : [];
        this.#syncActiveFromLabel(activeRawLabel);
        this.#renderModelsList();
      }

      syncActiveLabel(rawLabel) {
        this.#syncActiveFromLabel(rawLabel);
      }

      #syncActiveFromLabel(rawLabel) {
        const parsed = parseModelLabel(rawLabel);
        if (!parsed.baseName) return;
        const group = this.#models.find(g => g.baseName.toLowerCase() === parsed.baseName.toLowerCase());
        const nextTiers = group && group.variants.length
          ? group.variants.map(v => ({ key: v.key === 'Default' ? '' : v.key, rawLabel: v.rawLabel, valuetext: v.valuetext }))
          : (parsed.tierLabel ? DEFAULT_TIERS.map(t => ({ ...t, rawLabel: `${parsed.baseName} ${t.key}` })) : [{ key: '', rawLabel: parsed.rawLabel, valuetext: parsed.rawLabel }]);

        this.#tiers = nextTiers;
        let idx = 0;
        if (parsed.tierLabel) {
          const exact = nextTiers.findIndex(t => t.key.toLowerCase() === parsed.tierLabel.toLowerCase());
          if (exact >= 0) idx = exact;
          else {
            const r = tierRank(parsed.tierLabel);
            idx = Math.min(nextTiers.length - 1, Math.max(0, r));
          }
        }
        this.#index = this.#clampIndex(idx);
        if (this.$modelName) {
          this.$modelName.textContent = parsed.baseName;
          this.$modelV.textContent = parsed.baseName;
          this.#buildTicks();
          this.#renderState({ animateTier: false });
          this.#layoutSlider();
          this.#renderModelsList();
        }
      }

      #maxIndex() { return Math.max(0, this.#tiers.length - 1); }
      #clampIndex(v) { return Math.min(this.#maxIndex(), Math.max(0, Number.isFinite(v) ? Math.round(v) : 0)); }
      #posOf(i) { const m = this.#maxIndex(); return m > 0 ? i / m : 1; }

      #renderModelsList() {
        if (!this.$modelsList) return;
        const activeBase = (this.$modelName?.textContent || '').toLowerCase();
        this.$modelsList.replaceChildren(...this.#models.map(g => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'model-opt';
          const selected = g.baseName.toLowerCase() === activeBase;
          btn.setAttribute('role', 'option');
          btn.setAttribute('aria-selected', String(selected));
          const left = document.createElement('span');
          left.textContent = g.baseName;
          const right = document.createElement('span');
          right.className = selected ? 'check' : 'tiers-hint';
          right.textContent = selected ? '✓' : (g.variants.length > 1 ? `${g.variants.length} levels` : '');
          btn.append(left, right);
          btn.addEventListener('click', () => {
            const preferredTier = this.#tiers[this.#index]?.key;
            const match = preferredTier
              ? g.variants.find(v => v.key.toLowerCase() === preferredTier.toLowerCase())
              : null;
            const picked = match || g.variants[Math.min(1, g.variants.length - 1)] || g.variants[0];
            if (picked) {
              this.#syncActiveFromLabel(picked.rawLabel);
              this.#emit();
              if (g.variants.length > 1) this.#switchView('advanced');
              else this.#close();
            }
          });
          return btn;
        }));
      }

      #bind() {
        this.$pill.addEventListener('click', () => {
          if (this.#open) this.#close();
          else {
            this.dispatchEvent(new CustomEvent('before-open', { bubbles: true }));
            this.#openPopover();
          }
        });
        this.$modelRow.addEventListener('click', () => {
          if (this.#models.length > 0) this.#switchView('models');
          else this.dispatchEvent(new CustomEvent('open-native', { bubbles: true }));
        });
        this.$effortRow.addEventListener('click', () => this.#switchView('advanced'));
        this.$advChip.addEventListener('click', () => this.#switchView('advanced'));
        this.$backBtn.addEventListener('click', () => this.#switchView('menu'));
        this.$modelsBack.addEventListener('click', () => this.#switchView('menu'));

        this.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && this.#open) {
            e.stopPropagation();
            this.#close();
            this.$pill.focus();
          }
        });

        this.$slider.addEventListener('pointerenter', () => { this.#hoveringSlider = true; this.#syncHeader(); });
        this.$slider.addEventListener('pointerleave', () => { this.#hoveringSlider = false; this.#syncHeader(); });

        this.$slider.addEventListener('pointerdown', (e) => {
          if (this.#activePointer !== null || this.#maxIndex() === 0) return;
          this.#activePointer = e.pointerId;
          e.preventDefault();
          this.$slider.focus({ preventScroll: true });
          try { this.$slider.setPointerCapture(e.pointerId); } catch {}
          this.#dragging = true;
          this.#burstFiredThisGesture = false;
          this.#dragGeom = { rect: this.$track.getBoundingClientRect(), ...this.#metrics() };
          this.$slider.classList.add('is-dragging');
          this.#stopSnap();
          this.#dragTo(e);
        });
        this.$slider.addEventListener('pointermove', (e) => {
          if (this.#dragging && e.pointerId === this.#activePointer) this.#dragTo(e);
        });
        const release = (e) => {
          if (!this.#dragging || e.pointerId !== this.#activePointer) return;
          this.#dragging = false;
          this.#activePointer = null;
          this.#dragGeom = null;
          this.$slider.classList.remove('is-dragging');
          const max = this.#maxIndex();
          const pos = this.#dragPos ?? this.#posOf(this.#index);
          this.#dragPos = null;
          const target = max > 0 ? Math.round(pos * max) : 0;
          const celebrate = max > 0 && target === max && !this.#burstFiredThisGesture;
          if (celebrate) this.#burstFiredThisGesture = true;
          const farFromStop = max > 0 && Math.abs(pos * max - target) * (this.#metrics().span / max) > 2;
          if (celebrate && farFromStop) {
            this.#snapSettleCb = () => { if (this.#index === this.#maxIndex()) this.#fireConfetti(); };
          }
          this.#commit(target, { snap: true });
          if (celebrate && !farFromStop) this.#fireConfetti();
        };
        this.$slider.addEventListener('pointerup', release);
        this.$slider.addEventListener('pointercancel', release);

        this.$slider.addEventListener('keydown', (e) => {
          const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (step !== undefined) {
            e.preventDefault();
            this.#commit(this.#index + step, { snap: false });
          } else if (e.key === 'Home') { e.preventDefault(); this.#commit(0, { snap: false }); }
          else if (e.key === 'End') { e.preventDefault(); this.#commit(this.#maxIndex(), { snap: false }); }
        });

        this.$menu.addEventListener('keydown', (e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
          e.preventDefault();
          const items = [...this.$menu.querySelectorAll('button')];
          const i = items.indexOf(this.shadowRoot.activeElement);
          const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
          next?.focus();
        });
      }

      #openPopover() {
        this.#open = true;
        this.#view = 'menu';
        this.$pill.setAttribute('aria-expanded', 'true');
        const pop = this.$popover;
        pop.style.display = 'block';
        pop.style.height = 'auto';
        this.#showView('menu', { instant: true });
        this.$menu.classList.add('menu-stagger');
        const h = this.$menu.offsetHeight;
        if (h > 0) pop.style.height = h + 'px';
        requestAnimationFrame(() => pop.classList.add('is-open'));
        document.addEventListener('pointerdown', this.#onDocPointerDown, true);
        this.#layoutSlider();
        this.#sizeCanvas();
        this.$advChip.focus({ preventScroll: true });
      }

      close() { this.#close(); }

      #close() {
        if (!this.#open) return;
        this.#open = false;
        this.$pill.setAttribute('aria-expanded', 'false');
        const active = this.shadowRoot.activeElement;
        if (active && this.$popover.contains(active)) this.$pill.focus();
        const pop = this.$popover;
        pop.classList.remove('is-open');
        this.$menu.classList.remove('menu-stagger');
        document.removeEventListener('pointerdown', this.#onDocPointerDown, true);
        cancelAnimationFrame(this.#raf);
        this.#raf = 0;
        this.#stopConfetti();
        const hide = () => {
          pop.removeEventListener('transitionend', onEnd);
          clearTimeout(this.#closeTimer);
          if (!this.#open) pop.style.display = 'none';
        };
        const onEnd = (e) => {
          if (e.target !== pop || e.propertyName !== 'opacity') return;
          hide();
        };
        pop.addEventListener('transitionend', onEnd);
        this.#closeTimer = setTimeout(hide, 240);
      }

      #switchView(view) {
        if (this.#view === view) return;
        this.#view = view;
        this.$menu.classList.remove('menu-stagger');
        const incoming = view === 'menu' ? this.$menu : view === 'models' ? this.$modelsView : this.$advanced;
        this.#showView(view);
        const pop = this.$popover;
        pop.style.height = pop.offsetHeight + 'px';
        requestAnimationFrame(() => {
          const h = incoming.offsetHeight;
          if (h > 0) pop.style.height = h + 'px';
        });
        if (view === 'advanced') {
          this.#layoutSlider();
          this.#sizeCanvas();
          this.#startSparkles();
          this.$slider.focus({ preventScroll: true });
        } else {
          cancelAnimationFrame(this.#raf);
          this.#raf = 0;
          if (view === 'models') this.$modelsList.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
          else this.$advChip.focus({ preventScroll: true });
        }
        this.#syncHeader();
      }

      #showView(view, { instant = false } = {}) {
        const map = { menu: this.$menu, models: this.$modelsView, advanced: this.$advanced };
        const views = Object.values(map);
        if (instant) {
          for (const v of views) v.style.transitionDuration = '0ms';
          requestAnimationFrame(() => { for (const v of views) v.style.transitionDuration = ''; });
        }
        for (const [k, el] of Object.entries(map)) {
          const active = k === view;
          el.classList.toggle('is-hidden', !active);
          if (active) el.removeAttribute('inert');
          else el.setAttribute('inert', '');
        }
      }

      #buildTicks() {
        if (!this.$ticks) return;
        this.$ticks.replaceChildren();
        for (let i = 0; i < this.#tiers.length; i++) {
          const dot = document.createElement('div');
          dot.className = 'tick';
          this.$ticks.appendChild(dot);
        }
      }

      #metrics() {
        const w = this.$track.clientWidth || 224;
        const K = 34;
        const min = K / 2;
        const max = w - K / 2;
        return { w, K, min, max, span: Math.max(0, max - min) };
      }

      #layoutSlider() {
        if (!this.$track) return;
        const { min, span } = this.#metrics();
        if (span <= 0) return;
        const dots = this.$ticks.children;
        const m = this.#maxIndex();
        for (let i = 0; i < dots.length; i++) {
          dots[i].style.left = (min + (m > 0 ? i / m : 1) * span) + 'px';
        }
        this.#positionKnob(this.#dragPos ?? this.#posOf(this.#index));
      }

      #positionKnob(pos) {
        const { min, span, K } = this.#metrics();
        if (span <= 0) return;
        const cx = min + pos * span;
        this.$knob.style.left = cx + 'px';
        this.$fill.style.width = (cx + K / 2) + 'px';
      }

      #stopSnap() {
        if (this.$slider.classList.contains('is-snapping')) {
          this.$knob.style.left = getComputedStyle(this.$knob).left;
          this.$fill.style.width = getComputedStyle(this.$fill).width;
          this.$slider.classList.remove('is-snapping');
        }
        this.#snapSettleCb = null;
        clearTimeout(this.#snapTimer);
      }

      #dragTo(e) {
        if (this.$slider.classList.contains('is-snapping')) this.#stopSnap();
        const { rect, w, K } = this.#dragGeom ?? { rect: this.$track.getBoundingClientRect(), ...this.#metrics() };
        if (!rect.width || w <= K) return;
        const frac = (e.clientX - rect.left) / rect.width;
        const pos = Math.min(1, Math.max(0, (frac * w - K / 2) / (w - K)));
        this.#dragPos = pos;
        this.#positionKnob(pos);
        const max = this.#maxIndex();
        const nearest = max > 0 ? Math.round(pos * max) : 0;
        if (nearest !== this.#index) {
          this.#index = nearest;
          this.#renderState({ position: false });
          this.#emit();
        }
      }

      #beginSnap() {
        const settle = this.#snapSettleCb;
        this.#snapSettleCb = null;
        if (this.#reducedMotion.matches || this.#dragging) return;
        this.$slider.classList.add('is-snapping');
        const clear = () => {
          this.$slider.classList.remove('is-snapping');
          this.$knob.removeEventListener('transitionend', onEnd);
          clearTimeout(this.#snapTimer);
          settle?.();
        };
        const onEnd = (e) => { if (e.propertyName === 'left') clear(); };
        this.$knob.addEventListener('transitionend', onEnd);
        clearTimeout(this.#snapTimer);
        this.#snapTimer = setTimeout(clear, 460);
      }

      #commit(i, { snap }) {
        i = this.#clampIndex(i);
        const changed = i !== this.#index;
        this.#index = i;
        if (snap) this.#beginSnap();
        this.#renderState();
        if (changed) this.#emit();
        const max = this.#maxIndex();
        if (changed && max > 0 && i === max && !snap) this.#fireConfetti();
      }

      #renderState({ position = true, animateTier = true, snap = false } = {}) {
        const t = this.#tiers[this.#index] || { key: '', rawLabel: this.$modelName.textContent, valuetext: '' };
        const max = this.#maxIndex();
        const isUltra = max > 0 && this.#index === max;

        if (position) {
          if (snap) this.#beginSnap();
          this.#positionKnob(this.#posOf(this.#index));
        }
        this.$slider.classList.toggle('is-ultra', isUltra);
        this.$slider.setAttribute('aria-valuemin', '0');
        this.$slider.setAttribute('aria-valuemax', String(max));
        this.$slider.setAttribute('aria-valuenow', String(this.#index));
        this.$slider.setAttribute('aria-valuetext', t.valuetext || t.key || this.$modelName.textContent);

        if (this.$tier.textContent !== t.key) this.#swapText(this.$tier, t.key, animateTier);
        this.$tier.classList.toggle('is-ultra', isUltra);
        this.$effortV.textContent = t.key || 'Standard';
        this.$activeTier.textContent = t.key || 'Standard';
        this.$tierCount.textContent = max > 0 ? `${this.#index + 1} / ${max + 1}` : '';
        this.$effortRow.disabled = max === 0;
        this.$advChip.disabled = max === 0;

        this.#syncHeader();
      }

      #swapText(el, text, animate) {
        el.textContent = text;
        if (!animate || this.#reducedMotion.matches || !el.animate) return;
        el.getAnimations?.().forEach(a => a.cancel());
        el.animate(
          [{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 130, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
        );
      }

      #syncHeader() {
        const max = this.#maxIndex();
        const isUltra = max > 0 && this.#index === max;
        const showLabels = !isUltra && (this.#hoveringSlider || this.#dragging);
        const states = [
          [this.$hdrWarning, isUltra],
          [this.$hdrLabels, showLabels],
          [this.$hdrAdv, !isUltra && !showLabels]
        ];
        for (const [layer, active] of states) {
          layer.classList.toggle('is-active', active);
          layer.setAttribute('aria-hidden', String(!active));
          if (active) layer.removeAttribute('inert');
          else layer.setAttribute('inert', '');
        }
      }

      #emit() {
        const t = this.#tiers[this.#index] || {};
        this.dispatchEvent(new CustomEvent('change', {
          bubbles: true,
          detail: {
            index: this.#index,
            tier: t.key || '',
            model: this.$modelName.textContent,
            rawLabel: t.rawLabel || (t.key ? `${this.$modelName.textContent} ${t.key}` : this.$modelName.textContent)
          }
        }));
      }

      #fireConfetti() {
        if (this.#reducedMotion.matches || !this.#open || this.#view !== 'advanced') return;
        const now = performance.now();
        if (now - this.#lastBurst < 350) return;
        this.#lastBurst = now;

        const MX = 32, MY = 40;
        const sw = this.$slider.offsetWidth, sh = this.$slider.offsetHeight;
        if (!sw) return;
        const dpr = Math.min(2, devicePixelRatio || 1);
        const w = sw + MX * 2, h = sh + MY * 2;
        if (!this.#confettiBox || this.#confettiBox.w !== w || this.#confettiBox.h !== h || this.#confettiBox.dpr !== dpr) {
          this.$confetti.width = w * dpr;
          this.$confetti.height = h * dpr;
          this.$confetti.style.width = w + 'px';
          this.$confetti.style.height = h + 'px';
          this.#confettiBox = { w, h, dpr };
        }

        const cx = (parseFloat(getComputedStyle(this.$knob).left) || sw / 2) + MX;
        const cy = sh / 2 + MY;
        const COLORS = ['#C9B0F0', '#BFA5F2', '#D4C3F7', '#B79EF5'];
        const R = 17, N = 14;
        for (let i = 0; i < N; i++) {
          const ang = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
          const sp = 105 + Math.random() * 45;
          this.#confettiParts.push({
            x: cx + Math.cos(ang) * R,
            y: cy + Math.sin(ang) * R,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp - 25,
            size: 4.5 + Math.random() * 1,
            life: 0,
            ttl: 0.2 + Math.random() * 0.08,
            color: COLORS[i % COLORS.length]
          });
        }
        if (!this.#confettiRaf) {
          this.#confettiLast = now;
          this.#confettiRaf = requestAnimationFrame(this.#confettiTick);
        }
        if (!this.#dragging && this.$knob.animate) {
          this.$knob.animate(
            [{ scale: '1' }, { scale: '1.05' }, { scale: '1' }],
            { duration: 180, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
          );
        }
      }

      #confettiTick = (t) => {
        const dt = Math.min(0.032, Math.max(0, (t - this.#confettiLast) / 1000));
        this.#confettiLast = t;
        const box = this.#confettiBox;
        const ctx = this.$confetti.getContext('2d');
        if (!box || !ctx) { this.#confettiRaf = 0; return; }
        ctx.setTransform(box.dpr, 0, 0, box.dpr, 0, 0);
        ctx.clearRect(0, 0, box.w, box.h);

        this.#confettiParts = this.#confettiParts.filter((p) => {
          p.life += dt;
          if (p.life >= p.ttl) return false;
          const damp = Math.exp(-6 * dt);
          p.vx *= damp;
          p.vy = p.vy * damp - 20 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const k = p.life / p.ttl;
          ctx.globalAlpha = Math.pow(1 - k, 1.5);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
          return true;
        });
        ctx.globalAlpha = 1;

        if (this.#confettiParts.length) {
          this.#confettiRaf = requestAnimationFrame(this.#confettiTick);
        } else {
          this.#confettiRaf = 0;
          ctx.clearRect(0, 0, box.w, box.h);
        }
      };

      #stopConfetti() {
        cancelAnimationFrame(this.#confettiRaf);
        this.#confettiRaf = 0;
        this.#confettiParts = [];
        if (this.#confettiBox) {
          const ctx = this.$confetti.getContext('2d');
          if (ctx) {
            ctx.setTransform(this.#confettiBox.dpr, 0, 0, this.#confettiBox.dpr, 0, 0);
            ctx.clearRect(0, 0, this.#confettiBox.w, this.#confettiBox.h);
          }
        }
      }

      #sizeCanvas() {
        if (!this.$track) return;
        const dpr = Math.min(2, devicePixelRatio || 1);
        const w = this.$track.clientWidth;
        const h = this.$track.clientHeight;
        if (!w || !h) return;
        const b = this.#sparkBox;
        if (b && b.w === w && b.h === h && b.dpr === dpr) return;
        this.$canvas.width = w * dpr;
        this.$canvas.height = h * dpr;
        this.$canvas.style.width = w + 'px';
        this.$canvas.style.height = h + 'px';
        this.#sparkBox = { w, h, dpr };
        this.#seedParticles(w, h);
      }

      #seedParticles(w, h) {
        const count = Math.max(6, Math.round(w / 24));
        this.#particles = Array.from({ length: count }, () => ({
          x: Math.random() * w,
          y: 4 + Math.random() * (h - 8),
          r: 0.8 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
          twinkle: 2.5 + Math.random() * 4.5,
          flow: 85 + Math.random() * 50
        }));
      }

      #startSparkles() {
        cancelAnimationFrame(this.#raf);
        this.#raf = 0;
        if (this.#reducedMotion.matches) {
          this.#drawSparkles(performance.now(), true);
          return;
        }
        this.#sparkLast = performance.now();
        const loop = (t) => {
          this.#drawSparkles(t);
          this.#raf = requestAnimationFrame(loop);
        };
        this.#raf = requestAnimationFrame(loop);
      }

      #drawSparkles(t, staticFrame = false) {
        if (!this.#sparkBox) return;
        const ctx = this.$canvas.getContext('2d');
        if (!ctx) return;
        const { w, h, dpr } = this.#sparkBox;
        const dt = staticFrame ? 0 : Math.min(0.032, Math.max(0, (t - this.#sparkLast) / 1000));
        this.#sparkLast = t;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#fff';
        const sec = t / 1000;
        for (const p of this.#particles) {
          p.x -= p.flow * dt;
          if (p.x < -3) p.x += w + 6;
          const s = 0.5 + 0.5 * Math.sin(staticFrame ? p.phase * 3 : sec * p.twinkle + p.phase);
          ctx.globalAlpha = 0.06 + 0.74 * s * s;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    customElements.define('antigravity-model-selector', AntigravityModelSelector);
  }

  /* ======================= Antigravity Composer Bridge ======================= */

  let enabled = true;
  let themeLight = true;
  let nativeBtn = null;
  let overlay = null;
  let widget = null;
  let bridgeStyle = null;
  let knownConfigs = [];
  let applyingNative = false;
  let syncRaf = 0;
  let mutObserver = null;
  let resizeObserver = null;
  let lastNativeText = '';
  let alive = true;

  function ensureBridgeStyle() {
    if (bridgeStyle?.isConnected) return;
    bridgeStyle = document.createElement('style');
    bridgeStyle.id = 'agy-model-slider-style';
    bridgeStyle.textContent = `
      [data-aw-native-model-btn]{opacity:0!important;pointer-events:none!important}
      html[data-aw-silent-menu] [role="menu"],
      html[data-aw-silent-menu] [role="listbox"],
      html[data-aw-silent-menu] [data-radix-menu-content],
      html[data-aw-silent-menu] [data-radix-popper-content-wrapper]{opacity:0!important;pointer-events:none!important;transition:none!important;animation:none!important}
    `;
    document.head?.append(bridgeStyle);
  }

  function releaseNativeBtn() {
    if (nativeBtn) {
      nativeBtn.removeAttribute('data-aw-native-model-btn');
      nativeBtn = null;
    }
  }

  function looksLikeModelButton(el) {
    if (!el || el.closest?.('#agy-ascii-controls, #agy-model-slider-host')) return false;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text || text.length > 64) return false;
    const hitKnown = knownConfigs.some(c => {
      const p = parseModelLabel(c?.label);
      return p.baseName && text.toLowerCase().includes(p.baseName.toLowerCase());
    });
    if (!hitKnown && !MODEL_NAME_RE.test(text)) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 24 && r.height >= 14 && r.height <= 48;
  }

  function findNativeModelButton() {
    if (nativeBtn?.isConnected && looksLikeModelButton(nativeBtn)) return nativeBtn;
    const containers = [
      ...document.querySelectorAll('.surface-composer-card'),
      ...document.querySelectorAll('.surface-composer')
    ];
    for (const root of containers) {
      for (const btn of root.querySelectorAll('button, [role="button"]')) {
        if (looksLikeModelButton(btn)) return btn;
      }
    }
    return null;
  }

  function ensureOverlay() {
    if (overlay?.isConnected && widget?.isConnected) return;
    if (typeof customElements === 'undefined' || !customElements.get('antigravity-model-selector')) return;
    overlay = document.createElement('div');
    overlay.id = 'agy-model-slider-host';
    Object.assign(overlay.style, {
      position: 'fixed',
      left: '0',
      top: '0',
      zIndex: '2147482990',
      pointerEvents: 'auto',
      display: 'none'
    });
    widget = document.createElement('antigravity-model-selector');
    widget.setAttribute('theme-mode', themeLight ? 'light' : 'dark');
    widget.addEventListener('before-open', () => {
      if (!knownConfigs.length) probeNativeMenu();
    });
    widget.addEventListener('open-native', () => {
      widget.close();
      openNativeMenuVisible();
    });
    widget.addEventListener('change', (e) => {
      const target = e.detail?.rawLabel;
      if (target) applyNativeSelection(target);
    });
    overlay.append(widget);
    document.body?.append(overlay);
  }

  function openNativeMenuVisible() {
    if (!nativeBtn?.isConnected) return;
    nativeBtn.removeAttribute('data-aw-native-model-btn');
    triggerNativeClick(nativeBtn);
    setTimeout(() => {
      if (enabled && nativeBtn?.isConnected) nativeBtn.setAttribute('data-aw-native-model-btn', '');
    }, 60);
  }

  function triggerNativeClick(btn) {
    try {
      btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }));
      btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
      btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }));
      btn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, button: 0 }));
    } catch {}
    btn.click?.();
  }

  function findOpenMenuItems() {
    const menus = document.querySelectorAll('[role="menu"], [role="listbox"], [data-radix-menu-content], [data-radix-popper-content-wrapper]');
    const items = [];
    for (const m of menus) {
      if (m.closest?.('#agy-ascii-controls, #agy-model-slider-host')) continue;
      for (const el of m.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"], button')) {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt && txt.length < 80) items.push({ el, text: txt });
      }
    }
    return items;
  }

  function closeNativeMenus() {
    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
    } catch {}
  }

  function probeNativeMenu() {
    if (applyingNative || !nativeBtn?.isConnected) return;
    applyingNative = true;
    document.documentElement.setAttribute('data-aw-silent-menu', '1');
    triggerNativeClick(nativeBtn);
    setTimeout(() => {
      try {
        const items = findOpenMenuItems().filter(x => MODEL_NAME_RE.test(x.text));
        if (items.length) {
          knownConfigs = items.map(x => ({ label: x.text }));
          const groups = groupModelConfigs(knownConfigs);
          widget?.setCatalog(groups, lastNativeText);
        }
        closeNativeMenus();
      } finally {
        setTimeout(() => {
          document.documentElement.removeAttribute('data-aw-silent-menu');
          applyingNative = false;
        }, 40);
      }
    }, 35);
  }

  function applyNativeSelection(targetRawLabel) {
    if (applyingNative || !nativeBtn?.isConnected) return;
    const wanted = parseModelLabel(targetRawLabel);
    const wantedNorm = targetRawLabel.replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
    applyingNative = true;
    document.documentElement.setAttribute('data-aw-silent-menu', '1');
    triggerNativeClick(nativeBtn);

    let attempts = 0;
    const pick = () => {
      attempts++;
      const items = findOpenMenuItems();
      const match = items.find(x => x.text.toLowerCase() === targetRawLabel.toLowerCase())
        || items.find(x => x.text.replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase() === wantedNorm)
        || items.find(x => {
          const p = parseModelLabel(x.text);
          return p.baseName.toLowerCase() === wanted.baseName.toLowerCase()
            && p.tierLabel.toLowerCase() === wanted.tierLabel.toLowerCase();
        });
      if (match) {
        match.el.click?.();
        setTimeout(() => {
          document.documentElement.removeAttribute('data-aw-silent-menu');
          applyingNative = false;
          scheduleSync();
        }, 40);
      } else if (attempts < 4) {
        setTimeout(pick, 30);
      } else {
        closeNativeMenus();
        setTimeout(() => {
          document.documentElement.removeAttribute('data-aw-silent-menu');
          applyingNative = false;
        }, 40);
      }
    };
    setTimeout(pick, 30);
  }

  function sync() {
    if (!alive) return;
    if (!enabled) {
      releaseNativeBtn();
      if (overlay) overlay.style.display = 'none';
      return;
    }
    ensureBridgeStyle();
    ensureOverlay();
    if (!overlay || !widget) return;

    const btn = findNativeModelButton();
    if (!btn) {
      releaseNativeBtn();
      overlay.style.display = 'none';
      return;
    }
    if (nativeBtn !== btn) {
      releaseNativeBtn();
      nativeBtn = btn;
      nativeBtn.setAttribute('data-aw-native-model-btn', '');
      resizeObserver?.disconnect();
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => scheduleSync());
        resizeObserver.observe(nativeBtn);
        const card = nativeBtn.closest?.('.surface-composer-card') || nativeBtn.closest?.('.surface-composer');
        if (card) resizeObserver.observe(card);
      }
    }

    const r = nativeBtn.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      overlay.style.display = 'none';
      return;
    }
    overlay.style.display = 'block';
    const top = Math.round(r.top + (r.height - 28) / 2);
    overlay.style.left = Math.round(r.left) + 'px';
    overlay.style.top = Math.max(0, top) + 'px';

    const txt = (nativeBtn.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt && txt !== lastNativeText) {
      lastNativeText = txt;
      widget.syncActiveLabel(txt);
    }
  }

  function scheduleSync() {
    if (syncRaf || !alive) return;
    syncRaf = requestAnimationFrame(() => {
      syncRaf = 0;
      sync();
    });
  }

  function setConfigs(configs) {
    if (!Array.isArray(configs) || !configs.length) return;
    knownConfigs = configs;
    const groups = groupModelConfigs(configs);
    if (widget) widget.setCatalog(groups, lastNativeText || nativeBtn?.textContent || '');
    scheduleSync();
  }

  function setTheme(theme) {
    themeLight = theme ? Boolean(theme.light) : true;
    widget?.setAttribute('theme-mode', themeLight ? 'light' : 'dark');
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    if (!enabled) widget?.close?.();
    sync();
  }

  function dispose() {
    alive = false;
    cancelAnimationFrame(syncRaf);
    syncRaf = 0;
    mutObserver?.disconnect();
    resizeObserver?.disconnect();
    releaseNativeBtn();
    document.documentElement?.removeAttribute?.('data-aw-silent-menu');
    overlay?.remove();
    bridgeStyle?.remove();
    window.__agyModelSliderInstalled = false;
  }

  function init() {
    if (!document.body) return;
    mutObserver = new MutationObserver(() => scheduleSync());
    mutObserver.observe(document.getElementById('root') || document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', scheduleSync);
    window.addEventListener('scroll', scheduleSync, true);
    scheduleSync();
  }

  window.__agyModelSlider = {
    parseModelLabel,
    groupModelConfigs,
    setConfigs,
    setTheme,
    setEnabled,
    sync,
    dispose
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
  }
})();
