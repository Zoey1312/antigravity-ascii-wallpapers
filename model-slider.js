/* Antigravity ChatGPT-style model intelligence slider. Zero dependencies, works in Electron isolated preload. */
;(() => {
  'use strict';
  try {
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
      { key: 'Light', rawLabel: '', valuetext: 'Light — fastest' },
      { key: 'Medium', rawLabel: '', valuetext: 'Medium — balanced' },
      { key: 'High', rawLabel: '', valuetext: 'High — smarter' },
      { key: 'Extra High', rawLabel: '', valuetext: 'Extra High — much smarter' },
      { key: 'Ultra', rawLabel: '', valuetext: 'Ultra — smartest, consumes usage limits faster' }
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

    /* ======================= Shadow DOM Selector Widget ======================= */
    /* Uses plain div + attachShadow (never customElements.define, which is disallowed in Electron isolated preloads). */

    let applyingNative = false;

    function createModelSelector(callbacks) {
      const host = document.createElement('div');
      host.id = 'agy-model-slider-widget';
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
      <style>
        :host {
          all: initial;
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
          --popover-border: rgba(26, 29, 33, 0.08);
          --card-shadow: 0 0 0 0.5px rgba(26, 29, 33, 0.06), 0 2px 6px rgba(26, 29, 33, 0.08), 0 12px 32px rgba(26, 29, 33, 0.16);
          --row-hover: #F3F4F6;
          --hairline: #ECECEE;
          --knob-bg: #FFFFFF;
          --ultra-grad: linear-gradient(90deg, #2E61D4 0%, #A57BFD 65%, #8B73F3 100%);
          --ultra-warn-grad: linear-gradient(90deg, #7C3AED, #9333EA);
          --r-card: 16px;
          --r-row: 10px;
          --ease-out: cubic-bezier(0.32, 0.72, 0, 1);
          --ease-swap: cubic-bezier(0.2, 0, 0, 1);
          --spring: linear(0, 0.062 3.4%, 0.24 7.5%, 0.51 12.5%, 0.76 17.9%, 0.905 22.4%,
            0.997 27.2%, 1.038 32.4%, 1.05 37.4%, 1.044 42.7%, 1.028 49.2%,
            1.012 56.9%, 1.003 65.7%, 0.999 76%, 1);
          display: inline-block;
          position: relative;
          color-scheme: light;
          font-family: var(--slider-font, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif);
          -webkit-font-smoothing: antialiased;
          font-variant-numeric: tabular-nums;
          user-select: none;
          -webkit-user-select: none;
        }
        :host([data-theme-mode="dark"]) {
          color-scheme: dark;
          --ultra-text: #C4B5FD;
          --ink: #F3F4F6;
          --ink-2: #A1A6B2;
          --ink-3: #6C7280;
          --track: #2D323E;
          --pill-bg: rgba(34, 38, 48, 0.86);
          --pill-bg-hover: rgba(46, 51, 64, 0.95);
          --pill-border: rgba(255, 255, 255, 0.12);
          --card: #1C2029;
          --popover-border: rgba(255, 255, 255, 0.12);
          --card-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1), 0 4px 12px rgba(0, 0, 0, 0.35), 0 16px 36px rgba(0, 0, 0, 0.45);
          --row-hover: rgba(255, 255, 255, 0.07);
          --hairline: rgba(255, 255, 255, 0.09);
          --knob-bg: #F8F9FA;
          --ultra-warn-grad: linear-gradient(90deg, #A78BFA, #C084FC);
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
        button:disabled { opacity: 0.45; cursor: default; }
        svg { display: block; }
        .visually-hidden {
          position: absolute;
          width: 1px; height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }

        .pill {
          min-width: 0;
          max-width: 260px;
          height: 28px;
          border-radius: 8px;
          background: transparent;
          border: 1px solid transparent;
          display: inline-flex;
          align-items: center;
          justify-content: flex-start;
          position: relative;
          padding: 0 24px 0 8px;
          transition: background-color 140ms var(--ease-out), scale 140ms var(--ease-out);
        }
        .pill:hover, .pill[aria-expanded="true"] { background: var(--row-hover); }
        .pill:active { scale: 0.98; }
        .pill:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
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

        .popover {
          position: absolute;
          bottom: calc(100% + 8px);
          left: 0;
          width: 256px;
          background: var(--card);
          border: 1px solid var(--popover-border);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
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
        .row:hover:not(:disabled) { background: var(--row-hover); }
        .row:focus-visible, .adv-chip:focus-visible, .back-btn:focus-visible, .model-opt:focus-visible {
          outline: 2px solid var(--blue);
          outline-offset: 2px;
        }
        .row .k { font-size: 13.5px; font-weight: 600; color: var(--ink); letter-spacing: -0.01em; flex: 1; }
        .row .v { font-size: 13px; color: var(--ink-2); max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .row .c { color: var(--ink-3); flex: none; }
        .menu-stagger .row { animation: row-in 260ms var(--ease-out) backwards; }
        .menu-stagger .row:nth-child(2) { animation-delay: 30ms; }
        .menu-stagger .adv-chip-wrap { animation: row-in 260ms var(--ease-out) 60ms backwards; }
        @keyframes row-in {
          from { opacity: 0; translate: 0 5px; }
          to   { opacity: 1; translate: 0 0; }
        }
        .divider { height: 1px; background: var(--hairline); margin: 5px 3px; }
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
        .adv-chip:hover:not(:disabled) { background: var(--row-hover); color: var(--ink); }
        .adv-chip svg { translate: 0 1px; }

        .view-models { padding: 10px 8px 8px; }
        .models-hdr { display: flex; align-items: center; justify-content: space-between; padding: 0 4px 6px; }
        .models-list { max-height: 210px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; scrollbar-width: none; -ms-overflow-style: none; }
        .models-list::-webkit-scrollbar { display: none; }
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

        .view-advanced { padding: 13px 16px 15px; }
        .adv-header { position: relative; height: 22px; margin-bottom: 13px; }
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
        .hdr-layer.is-active { opacity: 1; translate: 0 0; filter: blur(0); pointer-events: auto; }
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
          background: var(--ultra-warn-grad);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .slider { position: relative; height: 38px; touch-action: none; cursor: grab; outline: none; }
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
        .ticks { position: absolute; inset: 0; pointer-events: none; }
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
          background: var(--ultra-grad);
          opacity: 0;
          transition: opacity 300ms var(--ease-out);
        }
        .slider.is-ultra .fill::after { opacity: 1; }
        .sparkles { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
        .confetti { position: absolute; left: -32px; top: -40px; pointer-events: none; z-index: 3; }
        .knob {
          position: absolute;
          top: 50%;
          width: 34px;
          height: 34px;
          border-radius: 999px;
          background: var(--knob-bg);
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
          box-shadow: 0 2px 3px rgba(26, 29, 33, 0.10), 0 4px 10px rgba(26, 29, 33, 0.14);
          opacity: 0;
          transition: opacity 140ms var(--ease-out);
        }
        .slider.is-snapping .fill { transition: width 380ms var(--spring); }
        .slider.is-snapping .knob { transition: left 380ms var(--spring), scale 140ms var(--ease-out); }
        .slider.is-dragging .knob { scale: 1.04; }
        .slider.is-dragging .knob::after { opacity: 1; }

        .tier-footer { display: flex; justify-content: space-between; margin-top: 8px; font-size: 11px; color: var(--ink-2); }
        .tier-footer .active-tier { font-weight: 600; color: var(--ink); }
        .slider.is-ultra + .tier-footer .active-tier { color: var(--ultra-text); }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
        }
      </style>

      <button class="pill" type="button" aria-haspopup="dialog" aria-expanded="false">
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

      const $ = (s) => shadow.querySelector(s);
      const $pill = $('.pill');
      const $tier = $('.tier');
      const $modelName = $('.model-name');
      const $popover = $('.popover');
      const $menu = $('.view-menu');
      const $modelsView = $('.view-models');
      const $modelsList = $('.models-list');
      const $advanced = $('.view-advanced');
      const $modelRow = $('[data-row="model"]');
      const $effortRow = $('[data-row="effort"]');
      const $advChip = $('.adv-chip');
      const $backBtn = $('.adv-back');
      const $modelsBack = $('.models-back');
      const $hdrAdv = $('.hdr-adv');
      const $hdrLabels = $('.hdr-labels');
      const $hdrWarning = $('.hdr-warning');
      const $slider = $('.slider');
      const $track = $('.track');
      const $ticks = $('.ticks');
      const $fill = $('.fill');
      const $knob = $('.knob');
      const $canvas = $('.sparkles');
      const $confetti = $('.confetti');
      const $effortV = $('.effort-v');
      const $modelV = $('.model-v');
      const $activeTier = $('.active-tier');
      const $tierCount = $('.tier-count');

      let tiers = DEFAULT_TIERS.map(t => ({ ...t }));
      let models = [];
      let index = 1;
      let dragPos = null;
      let open = false;
      let view = 'menu';
      let dragging = false;
      let activePointer = null;
      let dragGeom = null;
      let hoveringSlider = false;
      let particles = [];
      let raf = 0;
      let sparkLast = 0;
      let sparkBox = null;
      let confettiParts = [];
      let confettiRaf = 0;
      let confettiLast = 0;
      let confettiBox = null;
      let lastBurst = 0;
      let burstFiredThisGesture = false;
      let snapSettleCb = null;
      let closeTimer = 0;
      let snapTimer = 0;
      let trackObserver = null;
      let activeAccent = '';
      const reducedMotion = typeof matchMedia === 'function'
        ? matchMedia('(prefers-reduced-motion: reduce)')
        : { matches: false };

      const maxIndex = () => Math.max(0, tiers.length - 1);
      const clampIndex = (v) => Math.min(maxIndex(), Math.max(0, Number.isFinite(v) ? Math.round(v) : 0));
      const posOf = (i) => { const m = maxIndex(); return m > 0 ? i / m : 1; };

      function metrics() {
        const w = $track.clientWidth || 224;
        const K = 34;
        const min = K / 2;
        const max = w - K / 2;
        return { w, K, min, max, span: Math.max(0, max - min) };
      }

      function buildTicks() {
        $ticks.replaceChildren();
        for (let i = 0; i < tiers.length; i++) {
          const dot = document.createElement('div');
          dot.className = 'tick';
          $ticks.appendChild(dot);
        }
      }

      function positionKnob(pos) {
        const { min, span, K } = metrics();
        if (span <= 0) return;
        const cx = min + pos * span;
        $knob.style.left = cx + 'px';
        $fill.style.width = (cx + K / 2) + 'px';
      }

      function layoutSlider() {
        const { min, span } = metrics();
        if (span <= 0) return;
        const dots = $ticks.children;
        const m = maxIndex();
        for (let i = 0; i < dots.length; i++) {
          dots[i].style.left = (min + (m > 0 ? i / m : 1) * span) + 'px';
        }
        positionKnob(dragPos ?? posOf(index));
      }

      function stopSnap() {
        if ($slider.classList.contains('is-snapping')) {
          $knob.style.left = getComputedStyle($knob).left;
          $fill.style.width = getComputedStyle($fill).width;
          $slider.classList.remove('is-snapping');
        }
        snapSettleCb = null;
        clearTimeout(snapTimer);
      }

      function beginSnap() {
        const settle = snapSettleCb;
        snapSettleCb = null;
        if (reducedMotion.matches || dragging) return;
        $slider.classList.add('is-snapping');
        const clear = () => {
          $slider.classList.remove('is-snapping');
          $knob.removeEventListener('transitionend', onEnd);
          clearTimeout(snapTimer);
          settle?.();
        };
        const onEnd = (e) => { if (e.propertyName === 'left') clear(); };
        $knob.addEventListener('transitionend', onEnd);
        clearTimeout(snapTimer);
        snapTimer = setTimeout(clear, 460);
      }

      function swapText(el, text, animate) {
        el.textContent = text;
        if (!animate || reducedMotion.matches || !el.animate) return;
        el.getAnimations?.().forEach(a => a.cancel());
        el.animate(
          [{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 130, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
        );
      }

      function syncHeader() {
        const m = maxIndex();
        const isUltra = m > 0 && index === m;
        const showLabels = !isUltra && (hoveringSlider || dragging);
        const states = [
          [$hdrWarning, isUltra],
          [$hdrLabels, showLabels],
          [$hdrAdv, !isUltra && !showLabels]
        ];
        for (const [layer, active] of states) {
          layer.classList.toggle('is-active', active);
          layer.setAttribute('aria-hidden', String(!active));
          if (active) layer.removeAttribute('inert');
          else layer.setAttribute('inert', '');
        }
      }

      function renderState({ position = true, animateTier = true, snap = false } = {}) {
        const t = tiers[index] || { key: '', rawLabel: $modelName.textContent, valuetext: '' };
        const m = maxIndex();
        const isUltra = m > 0 && index === m;

        if (position) {
          if (snap) beginSnap();
          positionKnob(posOf(index));
        }
        $slider.classList.toggle('is-ultra', isUltra);
        $slider.setAttribute('aria-valuemin', '0');
        $slider.setAttribute('aria-valuemax', String(m));
        $slider.setAttribute('aria-valuenow', String(index));
        $slider.setAttribute('aria-valuetext', t.valuetext || t.key || $modelName.textContent);

        if ($tier.textContent !== t.key) swapText($tier, t.key, animateTier);
        $tier.classList.toggle('is-ultra', isUltra);
        $effortV.textContent = t.key || 'Standard';
        $activeTier.textContent = t.key || 'Standard';
        $tierCount.textContent = m > 0 ? `${index + 1} / ${m + 1}` : '';
        $effortRow.disabled = m === 0;
        $advChip.disabled = m === 0;
        syncHeader();
      }

      function emitChange() {
        const t = tiers[index] || {};
        const rawLabel = t.rawLabel || (t.key ? `${$modelName.textContent} ${t.key}` : $modelName.textContent);
        callbacks.onChange?.({ index, tier: t.key || '', model: $modelName.textContent, rawLabel });
      }

      function commit(i, { snap }) {
        i = clampIndex(i);
        const changed = i !== index;
        index = i;
        if (snap) beginSnap();
        renderState();
        if (changed) emitChange();
        const m = maxIndex();
        if (changed && m > 0 && i === m) {
          window.__agyAsciiReact?.({ pulse: 1, surge: 1 });
          if (!snap) fireConfetti();
        }
      }

      function dragTo(e) {
        if ($slider.classList.contains('is-snapping')) stopSnap();
        const { rect, w, K } = dragGeom ?? { rect: $track.getBoundingClientRect(), ...metrics() };
        if (!rect.width || w <= K) return;
        const frac = (e.clientX - rect.left) / rect.width;
        const pos = Math.min(1, Math.max(0, (frac * w - K / 2) / (w - K)));
        dragPos = pos;
        positionKnob(pos);
        const m = maxIndex();
        const nearest = m > 0 ? Math.round(pos * m) : 0;
        if (nearest !== index) {
          index = nearest;
          renderState({ position: false });
          if (m > 0) {
            if (nearest === m) window.__agyAsciiReact?.({ pulse: 0.95, surge: 1 });
            else window.__agyAsciiReact?.({ surge: 0.2 + 0.35 * pos });
          }
        }
      }

      function stopConfetti() {
        cancelAnimationFrame(confettiRaf);
        confettiRaf = 0;
        confettiParts = [];
        if (confettiBox) {
          const ctx = $confetti.getContext('2d');
          if (ctx) {
            ctx.setTransform(confettiBox.dpr, 0, 0, confettiBox.dpr, 0, 0);
            ctx.clearRect(0, 0, confettiBox.w, confettiBox.h);
          }
        }
      }

      function confettiTick(t) {
        const dt = Math.min(0.032, Math.max(0, (t - confettiLast) / 1000));
        confettiLast = t;
        const ctx = $confetti.getContext('2d');
        if (!confettiBox || !ctx) { confettiRaf = 0; return; }
        ctx.setTransform(confettiBox.dpr, 0, 0, confettiBox.dpr, 0, 0);
        ctx.clearRect(0, 0, confettiBox.w, confettiBox.h);

        confettiParts = confettiParts.filter((p) => {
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

        if (confettiParts.length) confettiRaf = requestAnimationFrame(confettiTick);
        else { confettiRaf = 0; ctx.clearRect(0, 0, confettiBox.w, confettiBox.h); }
      }

      function fireConfetti() {
        if (reducedMotion.matches || !open || view !== 'advanced') return;
        const now = performance.now();
        if (now - lastBurst < 350) return;
        lastBurst = now;
        window.__agyAsciiReact?.({ pulse: 1, surge: 1 });

        const MX = 32, MY = 40;
        const sw = $slider.offsetWidth, sh = $slider.offsetHeight;
        if (!sw) return;
        const dpr = Math.min(2, devicePixelRatio || 1);
        const w = sw + MX * 2, h = sh + MY * 2;
        if (!confettiBox || confettiBox.w !== w || confettiBox.h !== h || confettiBox.dpr !== dpr) {
          $confetti.width = w * dpr;
          $confetti.height = h * dpr;
          $confetti.style.width = w + 'px';
          $confetti.style.height = h + 'px';
          confettiBox = { w, h, dpr };
        }

        const cx = (parseFloat(getComputedStyle($knob).left) || sw / 2) + MX;
        const cy = sh / 2 + MY;
        const COLORS = activeAccent
          ? [activeAccent, '#C9B0F0', '#BFA5F2', '#D4C3F7']
          : ['#C9B0F0', '#BFA5F2', '#D4C3F7', '#B79EF5'];
        const R = 17, N = 14;
        for (let i = 0; i < N; i++) {
          const ang = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
          const sp = 105 + Math.random() * 45;
          confettiParts.push({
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
        if (!confettiRaf) {
          confettiLast = now;
          confettiRaf = requestAnimationFrame(confettiTick);
        }
        if (!dragging && $knob.animate) {
          $knob.animate(
            [{ scale: '1' }, { scale: '1.05' }, { scale: '1' }],
            { duration: 180, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
          );
        }
      }

      function seedParticles(w, h) {
        const count = Math.max(6, Math.round(w / 24));
        particles = Array.from({ length: count }, () => ({
          x: Math.random() * w,
          y: 4 + Math.random() * (h - 8),
          r: 0.8 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
          twinkle: 2.5 + Math.random() * 4.5,
          flow: 85 + Math.random() * 50
        }));
      }

      function sizeCanvas() {
        const dpr = Math.min(2, devicePixelRatio || 1);
        const w = $track.clientWidth;
        const h = $track.clientHeight;
        if (!w || !h) return;
        if (sparkBox && sparkBox.w === w && sparkBox.h === h && sparkBox.dpr === dpr) return;
        $canvas.width = w * dpr;
        $canvas.height = h * dpr;
        $canvas.style.width = w + 'px';
        $canvas.style.height = h + 'px';
        sparkBox = { w, h, dpr };
        seedParticles(w, h);
      }

      function drawSparkles(t, staticFrame = false) {
        if (!sparkBox) return;
        const ctx = $canvas.getContext('2d');
        if (!ctx) return;
        const { w, h, dpr } = sparkBox;
        const dt = staticFrame ? 0 : Math.min(0.032, Math.max(0, (t - sparkLast) / 1000));
        sparkLast = t;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#fff';
        const sec = t / 1000;
        for (const p of particles) {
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

      function startSparkles() {
        cancelAnimationFrame(raf);
        raf = 0;
        if (reducedMotion.matches) {
          drawSparkles(performance.now(), true);
          return;
        }
        sparkLast = performance.now();
        const loop = (t) => {
          drawSparkles(t);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      }

      function showView(nextView, { instant = false } = {}) {
        const map = { menu: $menu, models: $modelsView, advanced: $advanced };
        const views = Object.values(map);
        if (instant) {
          for (const v of views) v.style.transitionDuration = '0ms';
          requestAnimationFrame(() => { for (const v of views) v.style.transitionDuration = ''; });
        }
        for (const [k, el] of Object.entries(map)) {
          const active = k === nextView;
          el.classList.toggle('is-hidden', !active);
          if (active) el.removeAttribute('inert');
          else el.setAttribute('inert', '');
        }
      }

      function switchView(nextView) {
        if (view === nextView) return;
        view = nextView;
        $menu.classList.remove('menu-stagger');
        const incoming = nextView === 'menu' ? $menu : nextView === 'models' ? $modelsView : $advanced;
        showView(nextView);
        $popover.style.height = $popover.offsetHeight + 'px';
        requestAnimationFrame(() => {
          const h = incoming.offsetHeight;
          if (h > 0) $popover.style.height = h + 'px';
        });
        if (nextView === 'advanced') {
          layoutSlider();
          sizeCanvas();
          startSparkles();
          $slider.focus({ preventScroll: true });
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
          if (nextView === 'models') $modelsList.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
          else $advChip.focus({ preventScroll: true });
        }
        syncHeader();
      }

      const onDocPointerDown = (e) => {
        if (applyingNative) return;
        if (!e.composedPath().includes(host)) close();
      };

      const onMotionPrefChange = () => {
        if (open && view === 'advanced') startSparkles();
        if (reducedMotion.matches) stopConfetti();
      };

      function openPopover() {
        open = true;
        view = 'menu';
        $pill.setAttribute('aria-expanded', 'true');
        $popover.style.display = 'block';
        $popover.style.height = 'auto';
        showView('menu', { instant: true });
        $menu.classList.add('menu-stagger');
        const h = $menu.offsetHeight;
        if (h > 0) $popover.style.height = h + 'px';
        requestAnimationFrame(() => $popover.classList.add('is-open'));
        document.addEventListener('pointerdown', onDocPointerDown, true);
        layoutSlider();
        sizeCanvas();
        $advChip.focus({ preventScroll: true });
      }

      function close() {
        if (!open) return;
        open = false;
        $pill.setAttribute('aria-expanded', 'false');
        const active = shadow.activeElement;
        if (active && $popover.contains(active)) $pill.focus();
        $popover.classList.remove('is-open');
        $menu.classList.remove('menu-stagger');
        document.removeEventListener('pointerdown', onDocPointerDown, true);
        cancelAnimationFrame(raf);
        raf = 0;
        stopConfetti();
        const hide = () => {
          $popover.removeEventListener('transitionend', onEnd);
          clearTimeout(closeTimer);
          if (!open) $popover.style.display = 'none';
        };
        const onEnd = (e) => {
          if (e.target !== $popover || e.propertyName !== 'opacity') return;
          hide();
        };
        $popover.addEventListener('transitionend', onEnd);
        closeTimer = setTimeout(hide, 240);
      }

      function renderModelsList() {
        const activeBase = ($modelName.textContent || '').toLowerCase();
        $modelsList.replaceChildren(...models.map(g => {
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
            const preferredTier = tiers[index]?.key;
            const match = preferredTier
              ? g.variants.find(v => v.key.toLowerCase() === preferredTier.toLowerCase())
              : null;
            const picked = match || g.variants[Math.min(1, g.variants.length - 1)] || g.variants[0];
            if (picked) {
              syncActiveLabel(picked.rawLabel);
              emitChange();
              if (g.variants.length > 1) switchView('advanced');
              else close();
            }
          });
          return btn;
        }));
      }

      function syncActiveLabel(rawLabel) {
        const parsed = parseModelLabel(rawLabel);
        if (!parsed.baseName) return;
        const group = models.find(g => g.baseName.toLowerCase() === parsed.baseName.toLowerCase());
        const nextTiers = group && group.variants.length
          ? group.variants.map(v => ({ key: v.key === 'Default' ? '' : v.key, rawLabel: v.rawLabel, valuetext: v.valuetext }))
          : (parsed.tierLabel ? DEFAULT_TIERS.map(t => ({ ...t, rawLabel: `${parsed.baseName} ${t.key}` })) : [{ key: '', rawLabel: parsed.rawLabel, valuetext: parsed.rawLabel }]);

        tiers = nextTiers;
        let idx = 0;
        if (parsed.tierLabel) {
          const exact = nextTiers.findIndex(t => t.key.toLowerCase() === parsed.tierLabel.toLowerCase());
          if (exact >= 0) idx = exact;
          else idx = Math.min(nextTiers.length - 1, Math.max(0, tierRank(parsed.tierLabel)));
        }
        index = clampIndex(idx);
        $modelName.textContent = parsed.baseName;
        $modelV.textContent = parsed.baseName;
        buildTicks();
        renderState({ animateTier: false });
        layoutSlider();
        renderModelsList();
      }

      function setCatalog(groups, activeRawLabel) {
        models = Array.isArray(groups) ? groups : [];
        if (activeRawLabel) syncActiveLabel(activeRawLabel);
        else renderModelsList();
      }

      const THEME_VARS = [
        '--blue', '--ink', '--ink-2', '--ink-3', '--track',
        '--pill-bg', '--pill-bg-hover', '--pill-border',
        '--card', '--popover-border', '--card-shadow',
        '--row-hover', '--hairline', '--knob-bg',
        '--ultra-text', '--ultra-grad', '--ultra-warn-grad'
      ];

      function setThemePalette(theme) {
        const isObj = theme && typeof theme === 'object';
        const light = isObj ? Boolean(theme.light) : theme !== 'dark';
        host.setAttribute('data-theme-mode', light ? 'light' : 'dark');
        if (isObj && theme.panel && theme.card && theme.fg && theme.muted && theme.border && theme.accent) {
          activeAccent = theme.accent;
          const vars = {
            '--blue': theme.accent,
            '--ink': theme.fg,
            '--ink-2': theme.muted,
            '--ink-3': `color-mix(in srgb, ${theme.muted} 58%, transparent)`,
            '--track': `color-mix(in srgb, ${theme.fg} ${light ? '10%' : '14%'}, ${theme.card})`,
            '--pill-bg': `color-mix(in srgb, ${theme.panel} ${light ? '80%' : '76%'}, transparent)`,
            '--pill-bg-hover': `color-mix(in srgb, ${theme.fg} ${light ? '8%' : '11%'}, ${theme.card})`,
            '--pill-border': `color-mix(in srgb, ${theme.border} 65%, transparent)`,
            '--card': `color-mix(in srgb, ${theme.panel} 94%, transparent)`,
            '--popover-border': `color-mix(in srgb, ${theme.border} 55%, transparent)`,
            '--card-shadow': light
              ? '0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 4px 12px rgba(0, 0, 0, 0.10), 0 12px 32px rgba(0, 0, 0, 0.14)'
              : '0 4px 14px rgba(0, 0, 0, 0.4), 0 16px 36px rgba(0, 0, 0, 0.5)',
            '--row-hover': `color-mix(in srgb, ${theme.fg} ${light ? '7%' : '9%'}, transparent)`,
            '--hairline': `color-mix(in srgb, ${theme.border} 48%, transparent)`,
            '--knob-bg': light ? '#ffffff' : `color-mix(in srgb, #ffffff 90%, ${theme.fg})`,
            '--ultra-text': light
              ? `color-mix(in srgb, ${theme.accent} 35%, #7C3AED)`
              : `color-mix(in srgb, ${theme.accent} 40%, #C4B5FD)`,
            '--ultra-grad': `linear-gradient(90deg, ${theme.accent} 0%, color-mix(in srgb, ${theme.accent} 35%, #A57BFD) 58%, #8B73F3 100%)`,
            '--ultra-warn-grad': light
              ? `linear-gradient(90deg, ${theme.accent}, #7C3AED)`
              : `linear-gradient(90deg, ${theme.accent}, #C084FC)`
          };
          for (const [k, v] of Object.entries(vars)) host.style.setProperty(k, v);
        } else {
          activeAccent = '';
          for (const k of THEME_VARS) host.style.removeProperty(k);
        }
      }

      function setThemeMode(mode) {
        setThemePalette(mode);
      }

      function setFontFamily(fontFamily) {
        if (fontFamily) host.style.setProperty('--slider-font', fontFamily);
        else host.style.removeProperty('--slider-font');
      }

      function destroy() {
        trackObserver?.disconnect();
        reducedMotion.removeEventListener?.('change', onMotionPrefChange);
        document.removeEventListener('pointerdown', onDocPointerDown, true);
        cancelAnimationFrame(raf);
        raf = 0;
        stopConfetti();
        clearTimeout(closeTimer);
        clearTimeout(snapTimer);
        host.remove();
      }

      $pill.addEventListener('click', () => {
        if (open) close();
        else {
          callbacks.onBeforeOpen?.();
          openPopover();
        }
      });
      $modelRow.addEventListener('click', () => {
        if (models.length > 0) switchView('models');
        else callbacks.onOpenNative?.();
      });
      $effortRow.addEventListener('click', () => switchView('advanced'));
      $advChip.addEventListener('click', () => switchView('advanced'));
      $backBtn.addEventListener('click', () => switchView('menu'));
      $modelsBack.addEventListener('click', () => switchView('menu'));

      host.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          close();
          $pill.focus();
        }
      });

      $slider.addEventListener('pointerenter', () => { hoveringSlider = true; syncHeader(); });
      $slider.addEventListener('pointerleave', () => { hoveringSlider = false; syncHeader(); });

      let dragStartIndex = 1;
      $slider.addEventListener('pointerdown', (e) => {
        if (activePointer !== null || maxIndex() === 0) return;
        activePointer = e.pointerId;
        e.preventDefault();
        $slider.focus({ preventScroll: true });
        try { $slider.setPointerCapture(e.pointerId); } catch {}
        dragging = true;
        dragStartIndex = index;
        burstFiredThisGesture = false;
        dragGeom = { rect: $track.getBoundingClientRect(), ...metrics() };
        $slider.classList.add('is-dragging');
        stopSnap();
        dragTo(e);
      });
      $slider.addEventListener('pointermove', (e) => {
        if (dragging && e.pointerId === activePointer) dragTo(e);
      });
      const release = (e) => {
        if (!dragging || e.pointerId !== activePointer) return;
        dragging = false;
        activePointer = null;
        dragGeom = null;
        $slider.classList.remove('is-dragging');
        const m = maxIndex();
        const pos = dragPos ?? posOf(index);
        dragPos = null;
        const target = m > 0 ? Math.round(pos * m) : 0;
        const celebrate = m > 0 && target === m && !burstFiredThisGesture;
        if (celebrate) burstFiredThisGesture = true;
        const farFromStop = m > 0 && Math.abs(pos * m - target) * (metrics().span / m) > 2;
        if (celebrate && farFromStop) {
          snapSettleCb = () => { if (index === maxIndex()) fireConfetti(); };
        }
        const changedFromStart = target !== dragStartIndex;
        commit(target, { snap: true });
        if (changedFromStart && target === index) emitChange();
        if (celebrate && !farFromStop) fireConfetti();
      };
      $slider.addEventListener('pointerup', release);
      $slider.addEventListener('pointercancel', release);

      $slider.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (step !== undefined) {
          e.preventDefault();
          commit(index + step, { snap: false });
        } else if (e.key === 'Home') { e.preventDefault(); commit(0, { snap: false }); }
        else if (e.key === 'End') { e.preventDefault(); commit(maxIndex(), { snap: false }); }
      });

      $menu.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const items = [...$menu.querySelectorAll('button:not(:disabled)')];
        const i = items.indexOf(shadow.activeElement);
        const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
        next?.focus();
      });

      buildTicks();
      renderState({ animateTier: false });
      reducedMotion.addEventListener?.('change', onMotionPrefChange);
      if (typeof ResizeObserver !== 'undefined') {
        trackObserver = new ResizeObserver(() => {
          layoutSlider();
          sizeCanvas();
          if (dragging) dragGeom = { rect: $track.getBoundingClientRect(), ...metrics() };
          if (open && view === 'advanced') startSparkles();
        });
        trackObserver.observe($track);
      }

      return { host, shadow, setCatalog, syncActiveLabel, setThemeMode, setThemePalette, setFontFamily, close, destroy };
    }

    /* ======================= Composer Quota Circle Viewer ======================= */

    function createQuotaCircle() {
      const host = document.createElement('div');
      host.id = 'agy-composer-quota-widget';
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          --blue: #0371DD;
          --ink: #1A1D21;
          --ink-2: #757982;
          --track: rgba(26, 29, 33, 0.14);
          --pill-bg: rgba(241, 242, 243, 0.88);
          --pill-bg-hover: rgba(232, 233, 235, 0.98);
          --pill-border: rgba(26, 29, 33, 0.10);
          --card: rgba(255, 255, 255, 0.94);
          --popover-border: rgba(26, 29, 33, 0.10);
          --card-shadow: 0 4px 14px rgba(0, 0, 0, 0.14), 0 12px 30px rgba(0, 0, 0, 0.16);
          --row-hover: rgba(26, 29, 33, 0.06);
          --hairline: rgba(26, 29, 33, 0.08);
          display: inline-block;
          position: relative;
          color-scheme: light;
          font-family: var(--slider-font, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif);
          -webkit-font-smoothing: antialiased;
          font-variant-numeric: tabular-nums;
          user-select: none;
          -webkit-user-select: none;
        }
        :host([data-theme-mode="dark"]) {
          color-scheme: dark;
          --ink: #F3F4F6;
          --ink-2: #A1A6B2;
          --track: rgba(255, 255, 255, 0.16);
          --pill-bg: rgba(34, 38, 48, 0.82);
          --pill-bg-hover: rgba(46, 51, 64, 0.95);
          --pill-border: rgba(255, 255, 255, 0.12);
          --card: rgba(28, 32, 41, 0.95);
          --popover-border: rgba(255, 255, 255, 0.12);
          --card-shadow: 0 6px 18px rgba(0, 0, 0, 0.42), 0 16px 36px rgba(0, 0, 0, 0.5);
          --row-hover: rgba(255, 255, 255, 0.08);
          --hairline: rgba(255, 255, 255, 0.10);
        }
        * { box-sizing: border-box; }
        button { font: inherit; border: 0; background: none; padding: 0; cursor: pointer; color: inherit; }
        [data-health="ok"] { --ring-c: var(--blue); }
        [data-health="warn"] { --ring-c: #f0a83a; }
        [data-health="low"] { --ring-c: #ff5f5f; }
        .ring-btn {
          width: 26px;
          height: 26px;
          border-radius: 999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          position: relative;
          background: var(--pill-bg);
          border: 1px solid var(--pill-border);
          transition: background-color 140ms ease, scale 140ms ease;
        }
        .ring-btn:hover { background: var(--pill-bg-hover); }
        .ring-btn:active { scale: 0.95; }
        .ring-btn:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
        .ring-svg { width: 22px; height: 22px; transform: rotate(-90deg); display: block; }
        .ring-track { fill: none; stroke: var(--track); stroke-width: 2.2; }
        .ring-arc { fill: none; stroke: var(--ring-c, var(--blue)); stroke-width: 2.2; stroke-linecap: round; transition: stroke-dashoffset 260ms ease, stroke 200ms ease; }
        .ring-pct {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 7.5px;
          font-weight: 700;
          letter-spacing: -0.03em;
          color: var(--ink);
          pointer-events: none;
        }
        .q-pop {
          position: absolute;
          bottom: calc(100% + 8px);
          right: 0;
          width: 252px;
          padding: 10px 12px 11px;
          border-radius: 14px;
          background: var(--card);
          border: 1px solid var(--popover-border);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow: var(--card-shadow);
          color: var(--ink);
          display: none;
          z-index: 10;
        }
        .q-pop.is-open { display: block; }
        .q-head { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; font-size: 12px; }
        .q-head strong { font-weight: 600; flex: 1; }
        .q-plan { font-size: 10.5px; color: var(--ink-2); }
        .q-refresh {
          width: 22px; height: 22px; border-radius: 6px;
          display: inline-flex; align-items: center; justify-content: center;
          color: var(--ink-2); font-size: 13px;
        }
        .q-refresh:hover { background: var(--row-hover); color: var(--ink); }
        .q-list { display: flex; flex-direction: column; gap: 8px; }
        .q-group { display: flex; flex-direction: column; gap: 4px; }
        .q-gtitle { display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 600; }
        .q-bucket { display: grid; grid-template-columns: 52px 1fr 30px; align-items: center; gap: 7px; font-size: 10.5px; color: var(--ink-2); }
        .q-bar { height: 5px; border-radius: 999px; background: var(--track); overflow: hidden; }
        .q-fill { display: block; height: 100%; border-radius: inherit; background: var(--ring-c, var(--blue)); }
        .q-val { text-align: right; color: var(--ink); font-weight: 500; }
        .q-reset { font-size: 10px; color: var(--ink-2); margin-top: -1px; }
      </style>
      <button class="ring-btn" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="Model quota usage">
        <svg class="ring-svg" viewBox="0 0 24 24" aria-hidden="true">
          <circle class="ring-track" cx="12" cy="12" r="9.5"/>
          <circle class="ring-arc" cx="12" cy="12" r="9.5" stroke-dasharray="59.69" stroke-dashoffset="0"/>
        </svg>
        <span class="ring-pct">--</span>
      </button>
      <div class="q-pop" role="dialog" aria-label="Model quota usage">
        <div class="q-head">
          <strong>Model quota</strong>
          <span class="q-plan"></span>
          <button class="q-refresh" type="button" title="Refresh quota" aria-label="Refresh quota">↻</button>
        </div>
        <div class="q-list"></div>
      </div>
      `;

      const $ = (s) => shadow.querySelector(s);
      const $btn = $('.ring-btn');
      const $arc = $('.ring-arc');
      const $pct = $('.ring-pct');
      const $pop = $('.q-pop');
      const $plan = $('.q-plan');
      const $list = $('.q-list');
      const $refresh = $('.q-refresh');
      const CIRC = 2 * Math.PI * 9.5;
      let open = false;
      let data = null;

      const healthOf = (f) => (f < 0.2 ? 'low' : f < 0.5 ? 'warn' : 'ok');
      const until = (ms) => {
        const m = Math.max(0, Math.round((ms - Date.now()) / 60000));
        const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
        return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
      };

      const onDocDown = (e) => {
        if (!e.composedPath().includes(host)) setOpen(false);
      };
      function setOpen(next) {
        if (open === next) return;
        open = next;
        $btn.setAttribute('aria-expanded', String(open));
        $pop.classList.toggle('is-open', open);
        if (open) {
          document.addEventListener('pointerdown', onDocDown, true);
          window.__agyRefreshQuota?.();
        } else {
          document.removeEventListener('pointerdown', onDocDown, true);
        }
      }

      $btn.addEventListener('click', () => setOpen(!open));
      $refresh.addEventListener('click', () => window.__agyRefreshQuota?.());
      host.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); $btn.focus(); }
      });

      function pickGroup(groups, activeModelText) {
        if (!groups?.length) return null;
        const m = String(activeModelText || '').toLowerCase();
        if (m) {
          const hit = groups.find(g => {
            const gn = String(g.name || '').toLowerCase();
            if (m.includes('gemini') && gn.includes('gemini')) return true;
            if ((m.includes('claude') || m.includes('opus') || m.includes('sonnet') || m.includes('haiku')) && gn.includes('claude')) return true;
            if ((m.includes('gpt') || m.includes('o1') || m.includes('o3') || m.includes('o4')) && gn.includes('gpt')) return true;
            return false;
          });
          if (hit) return hit;
        }
        return groups.reduce((a, g) => (!a || g.left < a.left ? g : a), null);
      }

      function render(quotaPayload, activeModelText) {
        data = quotaPayload;
        const groups = Array.isArray(quotaPayload?.groups) ? quotaPayload.groups : [];
        const focus = pickGroup(groups, activeModelText);
        if (!focus) return false;
        const left = Math.min(1, Math.max(0, Number(focus.left) || 0));
        const pct = Math.round(left * 100);
        $btn.setAttribute('data-health', healthOf(left));
        $arc.setAttribute('stroke-dasharray', CIRC.toFixed(2));
        $arc.setAttribute('stroke-dashoffset', (CIRC * (1 - left)).toFixed(2));
        $pct.textContent = String(pct);
        $btn.title = groups.map(g => `${g.name.replace(/\s+models?$/i, '').replace(/\s+and\s+/i, '/')}: ${Math.round((Number(g.left) || 0) * 100)}%`).join(' · ');
        $btn.setAttribute('aria-label', `Model quota: ${focus.name} ${pct}% remaining`);
        $plan.textContent = quotaPayload?.plan || '';

        $list.replaceChildren(...groups.map(g => {
          const wrap = document.createElement('div');
          wrap.className = 'q-group';
          const title = document.createElement('div');
          title.className = 'q-gtitle';
          const leftLabel = document.createElement('span');
          leftLabel.textContent = g.name;
          const rightPct = document.createElement('span');
          rightPct.textContent = Math.round((Number(g.left) || 0) * 100) + '%';
          title.append(leftLabel, rightPct);
          wrap.append(title);
          for (const b of g.buckets || []) {
            const bl = Math.min(1, Math.max(0, Number(b.left) || 0));
            const row = document.createElement('div');
            row.className = 'q-bucket';
            row.setAttribute('data-health', healthOf(bl));
            const lbl = document.createElement('span');
            lbl.textContent = b.label || 'Limit';
            const bar = document.createElement('span');
            bar.className = 'q-bar';
            const fill = document.createElement('span');
            fill.className = 'q-fill';
            fill.style.width = (bl * 100) + '%';
            bar.append(fill);
            const val = document.createElement('span');
            val.className = 'q-val';
            val.textContent = Math.round(bl * 100) + '%';
            row.append(lbl, bar, val);
            wrap.append(row);
            if (b.reset && bl < 1) {
              const rs = document.createElement('div');
              rs.className = 'q-reset';
              rs.textContent = `Resets in ${until(b.reset)}`;
              wrap.append(rs);
            }
          }
          return wrap;
        }));
        return true;
      }

      const VARS = ['--blue', '--ink', '--ink-2', '--track', '--pill-bg', '--pill-bg-hover', '--pill-border', '--card', '--popover-border', '--card-shadow', '--row-hover', '--hairline'];
      function setThemePalette(theme) {
        const isObj = theme && typeof theme === 'object';
        const light = isObj ? Boolean(theme.light) : theme !== 'dark';
        host.setAttribute('data-theme-mode', light ? 'light' : 'dark');
        if (isObj && theme.panel && theme.card && theme.fg && theme.muted && theme.border && theme.accent) {
          const vars = {
            '--blue': theme.accent,
            '--ink': theme.fg,
            '--ink-2': theme.muted,
            '--track': `color-mix(in srgb, ${theme.fg} ${light ? '14%' : '18%'}, transparent)`,
            '--pill-bg': `color-mix(in srgb, ${theme.panel} ${light ? '80%' : '76%'}, transparent)`,
            '--pill-bg-hover': `color-mix(in srgb, ${theme.fg} ${light ? '8%' : '11%'}, ${theme.card})`,
            '--pill-border': `color-mix(in srgb, ${theme.border} 65%, transparent)`,
            '--card': `color-mix(in srgb, ${theme.panel} 94%, transparent)`,
            '--popover-border': `color-mix(in srgb, ${theme.border} 55%, transparent)`,
            '--card-shadow': light
              ? '0 4px 12px rgba(0, 0, 0, 0.12), 0 12px 30px rgba(0, 0, 0, 0.14)'
              : '0 6px 18px rgba(0, 0, 0, 0.42), 0 16px 36px rgba(0, 0, 0, 0.5)',
            '--row-hover': `color-mix(in srgb, ${theme.fg} ${light ? '7%' : '9%'}, transparent)`,
            '--hairline': `color-mix(in srgb, ${theme.border} 48%, transparent)`
          };
          for (const [k, v] of Object.entries(vars)) host.style.setProperty(k, v);
        } else {
          for (const k of VARS) host.style.removeProperty(k);
        }
      }

      function setFontFamily(ff) {
        if (ff) host.style.setProperty('--slider-font', ff);
        else host.style.removeProperty('--slider-font');
      }

      function destroy() {
        document.removeEventListener('pointerdown', onDocDown, true);
        host.remove();
      }

      return { host, shadow, render, setThemePalette, setFontFamily, close: () => setOpen(false), destroy };
    }

    /* ======================= Antigravity Composer Bridge ======================= */

    let enabled = true;
    let themeLight = true;
    let currentTheme = null;
    let currentQuota = null;
    let nativeBtn = null;
    let cachedModeBtn = null;
    let overlay = null;
    let widget = null;
    let quotaOverlay = null;
    let quotaWidget = null;
    let bridgeStyle = null;
    let knownConfigs = [];
    let syncRaf = 0;
    let transitionTimer = 0;
    let mutTimer = 0;
    let mutObserver = null;
    let btnObserver = null;
    let resizeObserver = null;
    let lastNativeText = '';
    let lastPosKey = '';
    let lastQuotaPosKey = '';
    let lastQuotaRenderKey = '';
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
        html[data-aw-silent-menu] [data-radix-popper-content-wrapper],
        html[data-aw-silent-menu] [data-floating-ui-portal]{opacity:0!important;transition:none!important;animation:none!important}
      `;
      document.head?.append(bridgeStyle);
    }

    function releaseNativeBtn() {
      btnObserver?.disconnect();
      btnObserver = null;
      cachedModeBtn = null;
      lastPosKey = '';
      lastQuotaPosKey = '';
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
      if (overlay?.isConnected && widget?.host?.isConnected) return;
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
      widget = createModelSelector({
        onBeforeOpen: () => { if (!knownConfigs.length) probeNativeMenu(); },
        onOpenNative: () => { widget.close(); openNativeMenuVisible(); },
        onChange: (detail) => { if (detail?.rawLabel) applyNativeSelection(detail.rawLabel); }
      });
      widget.setThemePalette(currentTheme || { light: themeLight });
      try {
        const ff = getComputedStyle(document.body).fontFamily;
        if (ff) widget.setFontFamily(ff);
      } catch {}
      if (knownConfigs.length) widget.setCatalog(groupModelConfigs(knownConfigs), lastNativeText);
      overlay.append(widget.host);
      document.body?.append(overlay);
    }

    function ensureQuotaOverlay() {
      if (quotaOverlay?.isConnected && quotaWidget?.host?.isConnected) return;
      quotaOverlay = document.createElement('div');
      quotaOverlay.id = 'agy-composer-quota-host';
      Object.assign(quotaOverlay.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        zIndex: '2147482989',
        pointerEvents: 'auto',
        display: 'none'
      });
      quotaWidget = createQuotaCircle();
      quotaWidget.setThemePalette(currentTheme || { light: themeLight });
      try {
        const ff = getComputedStyle(document.body).fontFamily;
        if (ff) quotaWidget.setFontFamily(ff);
      } catch {}
      quotaOverlay.append(quotaWidget.host);
      document.body?.append(quotaOverlay);
    }

    function findComposerModeButton(modelBtnRect) {
      const card = nativeBtn?.closest?.('.surface-composer-card') || nativeBtn?.closest?.('.surface-composer');
      if (!card) return null;
      const cardRect = card.getBoundingClientRect();
      const midX = cardRect.left + cardRect.width * 0.45;
      const MODE_RE = /\b(turbo|auto|fast|planning|review|manual|agent|chat|ask)\b/i;
      let fallback = null;
      for (const el of card.querySelectorAll('button, [role="button"]')) {
        if (el === nativeBtn || el.closest?.('#agy-model-slider-host, #agy-composer-quota-host')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 16 || r.height < 14 || r.height > 44) continue;
        if (r.left <= modelBtnRect.right + 12) continue;
        if (Math.abs((r.top + r.height / 2) - (modelBtnRect.top + modelBtnRect.height / 2)) > 16) continue;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt && txt.length <= 24 && MODE_RE.test(txt)) return el;
        if (r.left > midX && (!fallback || r.left < fallback.r.left)) fallback = { el, r };
      }
      return fallback?.el || null;
    }

    function syncQuotaCircle(modelBtnRect) {
      if (!currentQuota?.enabled || !currentQuota?.groups?.length) {
        if (quotaOverlay) quotaOverlay.style.display = 'none';
        lastQuotaPosKey = '';
        return;
      }
      ensureQuotaOverlay();
      if (!quotaOverlay || !quotaWidget) return;
      const renderKey = `${currentQuota.at || 0}|${currentQuota.plan || ''}|${currentQuota.groups.map(g => `${g.name}:${Math.round((g.left || 0) * 100)}`).join(',')}|${lastNativeText}`;
      if (renderKey !== lastQuotaRenderKey) {
        lastQuotaRenderKey = renderKey;
        if (!quotaWidget.render(currentQuota, lastNativeText)) {
          quotaOverlay.style.display = 'none';
          lastQuotaPosKey = '';
          return;
        }
      }
      if (!cachedModeBtn?.isConnected) cachedModeBtn = findComposerModeButton(modelBtnRect);
      if (!cachedModeBtn) {
        quotaOverlay.style.display = 'none';
        lastQuotaPosKey = '';
        return;
      }
      const mr = cachedModeBtn.getBoundingClientRect();
      if (mr.width <= 0 || mr.height <= 0) {
        cachedModeBtn = null;
        quotaOverlay.style.display = 'none';
        lastQuotaPosKey = '';
        return;
      }
      const qLeft = Math.round(mr.left - 32);
      const qTop = Math.max(0, Math.round(mr.top + (mr.height - 26) / 2));
      const sliderRight = overlay ? (parseFloat(overlay.style.left) || modelBtnRect.left) + (widget?.host?.offsetWidth || modelBtnRect.width) : modelBtnRect.right;
      if (qLeft < sliderRight + 6) {
        quotaOverlay.style.display = 'none';
        lastQuotaPosKey = '';
        return;
      }
      const key = `${qLeft},${qTop}`;
      if (key !== lastQuotaPosKey) {
        lastQuotaPosKey = key;
        quotaOverlay.style.display = 'block';
        quotaOverlay.style.left = qLeft + 'px';
        quotaOverlay.style.top = qTop + 'px';
      } else if (quotaOverlay.style.display !== 'block') {
        quotaOverlay.style.display = 'block';
      }
    }

    let pendingRawLabel = null;
    let suppressSyncUntil = 0;

    function isNativeMenuExpanded(btn) {
      return btn?.getAttribute?.('aria-expanded') === 'true' || btn?.getAttribute?.('data-state') === 'open';
    }

    function openNativeTrigger(btn, beforeBodyChildren, onReady) {
      try {
        btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'mouse' }));
      } catch {}
      setTimeout(() => {
        const opened = isNativeMenuExpanded(btn) || findOpenMenuItems(beforeBodyChildren).length > 0;
        if (!opened) {
          try {
            btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
            btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'mouse' }));
            btn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, button: 0 }));
          } catch {}
          btn.click?.();
        }
        setTimeout(onReady, 25);
      }, 25);
    }

    function activateMenuItem(el) {
      try {
        el.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true, pointerType: 'mouse' }));
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }));
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'mouse' }));
        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'mouse' }));
        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, button: 0 }));
      } catch {}
      el.click?.();
    }

    function openNativeMenuVisible() {
      if (!nativeBtn?.isConnected) return;
      nativeBtn.removeAttribute('data-aw-native-model-btn');
      const before = new Set(document.body?.children || []);
      openNativeTrigger(nativeBtn, before, () => {
        setTimeout(() => {
          if (enabled && nativeBtn?.isConnected) nativeBtn.setAttribute('data-aw-native-model-btn', '');
        }, 60);
      });
    }

    function findOpenMenuItems(beforeBodyChildren) {
      const roots = new Set();
      if (beforeBodyChildren && document.body) {
        for (const ch of document.body.children) {
          if (!beforeBodyChildren.has(ch) && !ch.closest?.('#agy-ascii-controls, #agy-model-slider-host, #agy-composer-quota-host')) {
            roots.add(ch);
          }
        }
      }
      const menus = document.querySelectorAll('[role="menu"], [role="listbox"], [data-radix-menu-content], [data-radix-popper-content-wrapper], [data-floating-ui-portal], [data-state="open"]');
      for (const m of menus) {
        if (m.closest?.('#agy-ascii-controls, #agy-model-slider-host, #agy-composer-quota-host')) continue;
        if (m === nativeBtn) continue;
        roots.add(m);
      }
      const seen = new Set();
      const items = [];
      for (const m of roots) {
        const candidates = m.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"], [data-radix-collection-item], button, [tabindex]');
        for (const el of candidates) {
          if (seen.has(el) || el === nativeBtn) continue;
          if (el.closest?.('#agy-ascii-controls, #agy-model-slider-host, #agy-composer-quota-host')) continue;
          seen.add(el);
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (txt && txt.length < 120) items.push({ el, text: txt });
        }
      }
      return items;
    }

    function closeNativeMenus() {
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
      } catch {}
    }

    function countTierMentions(normText) {
      const words = ['light', 'minimal', 'low', 'fast', 'medium', 'balanced', 'high', 'extra high', 'ultra', 'max'];
      let hits = 0;
      for (const w of words) {
        if (new RegExp(`\\b${w}\\b`, 'i').test(normText)) hits++;
      }
      return hits;
    }

    function matchTierOnlyItem(items, tierLabel) {
      if (!tierLabel) return null;
      const norm = (s) => String(s || '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const tierLow = norm(tierLabel);
      const aliases = tierLow === 'medium' ? ['medium', 'med', 'balanced', 'standard']
        : tierLow === 'extra high' ? ['extra high', 'xhigh', 'very high']
        : tierLow === 'light' ? ['light', 'low', 'minimal', 'fast']
        : tierLow === 'low' ? ['low', 'light', 'minimal', 'fast']
        : tierLow === 'ultra' ? ['ultra', 'max']
        : [tierLow];
      return items.find(x => aliases.includes(norm(x.text)))
        || items.find(x => {
          const t = norm(x.text);
          return countTierMentions(t) <= 1 && aliases.some(a => t.startsWith(a + ' '));
        })
        || null;
    }

    function matchBaseModelItem(items, baseName) {
      if (!baseName) return null;
      const norm = (s) => String(s || '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const baseLow = norm(baseName);
      return items.find(x => norm(x.text) === baseLow)
        || items.find(x => norm(x.text).startsWith(baseLow + ' '))
        || items
          .filter(x => norm(x.text).includes(baseLow))
          .sort((a, b) => a.text.length - b.text.length)[0]
        || null;
    }

    function matchMenuItem(items, targetRawLabel) {
      const norm = (s) => String(s || '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
      const wanted = parseModelLabel(targetRawLabel);
      const wantedRaw = targetRawLabel.toLowerCase();
      const wantedNorm = norm(targetRawLabel);
      const baseLow = norm(wanted.baseName);
      const tierLow = norm(wanted.tierLabel);

      const singleTierItems = items.filter(x => countTierMentions(norm(x.text)) <= 1);
      return singleTierItems.find(x => x.text.toLowerCase() === wantedRaw)
        || singleTierItems.find(x => norm(x.text) === wantedNorm)
        || singleTierItems.find(x => norm(x.text).startsWith(wantedNorm + ' ') || norm(x.text).startsWith(wantedNorm))
        || singleTierItems.find(x => {
          const p = parseModelLabel(x.text);
          return norm(p.baseName) === baseLow && norm(p.tierLabel) === tierLow;
        })
        || singleTierItems
          .filter(x => {
            const t = norm(x.text);
            return baseLow && t.includes(baseLow) && (!tierLow || t.includes(tierLow));
          })
          .sort((a, b) => a.text.length - b.text.length)[0]
        || null;
    }

    function probeNativeMenu() {
      if (applyingNative || !nativeBtn?.isConnected) return;
      applyingNative = true;
      const before = new Set(document.body?.children || []);
      document.documentElement.setAttribute('data-aw-silent-menu', '1');
      openNativeTrigger(nativeBtn, before, () => {
        try {
          const items = findOpenMenuItems(before).filter(x => MODEL_NAME_RE.test(x.text));
          if (items.length) {
            knownConfigs = items.map(x => ({ label: x.text }));
            widget?.setCatalog(groupModelConfigs(knownConfigs), lastNativeText);
          }
          closeNativeMenus();
        } finally {
          setTimeout(() => {
            document.documentElement.removeAttribute('data-aw-silent-menu');
            applyingNative = false;
          }, 40);
        }
      });
    }

    function openSubmenuTrigger(el) {
      try {
        const r = el.getBoundingClientRect?.() || { left: 10, top: 10, width: 100, height: 24 };
        const cx = Math.round(r.left + r.width / 2);
        const cy = Math.round(r.top + r.height / 2);
        el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse', clientX: cx, clientY: cy }));
        el.dispatchEvent(new PointerEvent('pointerenter', { bubbles: false, pointerType: 'mouse', clientX: cx, clientY: cy }));
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: cx, clientY: cy }));
        el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, clientX: cx, clientY: cy }));
        el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false, clientX: cx, clientY: cy }));
        el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: cx, clientY: cy }));
        el.focus?.({ preventScroll: true });
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, bubbles: true, cancelable: true }));
      } catch {}
    }

    function applyNativeSelection(targetRawLabel) {
      if (!nativeBtn?.isConnected) return;
      if (applyingNative) {
        pendingRawLabel = targetRawLabel;
        return;
      }
      pendingRawLabel = null;
      applyingNative = true;
      suppressSyncUntil = performance.now() + 900;
      const wanted = parseModelLabel(targetRawLabel);
      const before = new Set(document.body?.children || []);
      document.documentElement.setAttribute('data-aw-silent-menu', '1');

      const finish = (didPick) => {
        setTimeout(() => {
          document.documentElement.removeAttribute('data-aw-silent-menu');
          applyingNative = false;
          if (pendingRawLabel && pendingRawLabel !== targetRawLabel) {
            const next = pendingRawLabel;
            pendingRawLabel = null;
            applyNativeSelection(next);
            return;
          }
          pendingRawLabel = null;
          if (didPick) {
            setTimeout(() => {
              suppressSyncUntil = 0;
              scheduleSync();
            }, 160);
          } else {
            suppressSyncUntil = 0;
            scheduleSync();
          }
        }, 50);
      };

      const waitForSubmenuTier = (baseEl) => {
        let tierAttempts = 0;
        const step = () => {
          tierAttempts++;
          const items = findOpenMenuItems(before);
          const tierMatch = matchTierOnlyItem(items, wanted.tierLabel);
          if (tierMatch) {
            activateMenuItem(tierMatch.el);
            finish(true);
            return;
          }
          if (tierAttempts === 4) {
            // Re-nudge hover/ArrowRight in case Radix needed a second pointermove
            openSubmenuTrigger(baseEl);
          }
          if (tierAttempts < 10) {
            setTimeout(step, 35);
          } else {
            // Fallback: if this model has no effort submenu, click the base row
            activateMenuItem(baseEl);
            finish(true);
          }
        };
        setTimeout(step, 40);
      };

      openNativeTrigger(nativeBtn, before, () => {
        let attempts = 0;
        const pick = () => {
          attempts++;
          const items = findOpenMenuItems(before);
          if (items.length > 0) {
            if (wanted.tierLabel) {
              // 1. Check if a non-submenu flat item matches exact "Model (Tier)" (not a submenu trigger row!)
              const nonSubItems = items.filter(x => x.el.getAttribute?.('aria-haspopup') !== 'menu' && x.el.getAttribute?.('aria-expanded') === null);
              const direct = matchMenuItem(nonSubItems, targetRawLabel);
              if (direct && !direct.el.querySelector?.('svg path[d*="9 18"], svg polyline[points*="9 18"]')) {
                // Only click directly if no base-model submenu trigger exists for this model
                const subTrigger = items.find(x => (x.el.getAttribute?.('aria-haspopup') === 'menu' || x.el.getAttribute?.('aria-expanded') !== null) && matchBaseModelItem([x], wanted.baseName));
                if (!subTrigger) {
                  activateMenuItem(direct.el);
                  finish(true);
                  return;
                }
              }
              // 2. Hover + ArrowRight on the base model row to open its "Thinking effort" submenu (do NOT click it, clicking selects Medium & closes!)
              const baseMatch = matchBaseModelItem(items, wanted.baseName);
              if (baseMatch) {
                openSubmenuTrigger(baseMatch.el);
                waitForSubmenuTier(baseMatch.el);
                return;
              }
            } else {
              const direct = matchMenuItem(items, targetRawLabel) || matchBaseModelItem(items, wanted.baseName);
              if (direct) {
                activateMenuItem(direct.el);
                finish(true);
                return;
              }
            }
          }
          if (attempts < 6) {
            setTimeout(pick, 35);
          } else {
            closeNativeMenus();
            finish(false);
          }
        };
        pick();
      });
    }

    function sync() {
      if (!alive) return;
      if (!enabled) {
        releaseNativeBtn();
        if (overlay) overlay.style.display = 'none';
        if (quotaOverlay) quotaOverlay.style.display = 'none';
        return;
      }
      ensureBridgeStyle();
      ensureOverlay();
      if (!overlay || !widget) return;

      const btn = findNativeModelButton();
      if (!btn) {
        releaseNativeBtn();
        overlay.style.display = 'none';
        if (quotaOverlay) quotaOverlay.style.display = 'none';
        return;
      }
      if (nativeBtn !== btn) {
        releaseNativeBtn();
        nativeBtn = btn;
        nativeBtn.setAttribute('data-aw-native-model-btn', '');
        try {
          const ff = getComputedStyle(nativeBtn).fontFamily || getComputedStyle(document.body).fontFamily;
          if (ff) {
            widget.setFontFamily(ff);
            quotaWidget?.setFontFamily?.(ff);
          }
        } catch {}
        resizeObserver?.disconnect();
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => scheduleSync());
          resizeObserver.observe(nativeBtn);
          const card = nativeBtn.closest?.('.surface-composer-card') || nativeBtn.closest?.('.surface-composer');
          if (card) resizeObserver.observe(card);
          const sheetEl = nativeBtn.closest?.('.agy-sheet') || document.querySelector('.agy-sheet');
          if (sheetEl) resizeObserver.observe(sheetEl);
          const insetEl = nativeBtn.closest?.('.agy-inset-shell') || document.querySelector('.agy-inset-shell');
          if (insetEl) {
            for (const ch of insetEl.children || []) resizeObserver.observe(ch);
          }
        }
        btnObserver?.disconnect();
        if (typeof MutationObserver !== 'undefined') {
          btnObserver = new MutationObserver(() => scheduleSync());
          btnObserver.observe(nativeBtn, { childList: true, subtree: true, characterData: true });
        }
      }

      const r = nativeBtn.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) {
        overlay.style.display = 'none';
        if (quotaOverlay) quotaOverlay.style.display = 'none';
        lastPosKey = '';
        lastQuotaPosKey = '';
        return;
      }
      const left = Math.round(r.left);
      const top = Math.max(0, Math.round(r.top + (r.height - 28) / 2));
      const posKey = `${left},${top}`;
      if (posKey !== lastPosKey) {
        lastPosKey = posKey;
        overlay.style.display = 'block';
        overlay.style.left = left + 'px';
        overlay.style.top = top + 'px';
      } else if (overlay.style.display !== 'block') {
        overlay.style.display = 'block';
      }

      const txt = (nativeBtn.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt && txt !== lastNativeText && performance.now() >= suppressSyncUntil) {
        lastNativeText = txt;
        widget.syncActiveLabel(txt);
      }
      syncQuotaCircle(r);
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
      if (widget) widget.setCatalog(groupModelConfigs(configs), lastNativeText || nativeBtn?.textContent || '');
      scheduleSync();
    }

    function setTheme(theme) {
      currentTheme = theme && typeof theme === 'object' ? { ...theme } : null;
      themeLight = theme ? Boolean(theme.light) : true;
      widget?.setThemePalette?.(currentTheme || { light: themeLight });
      quotaWidget?.setThemePalette?.(currentTheme || { light: themeLight });
    }

    function setQuota(payload) {
      currentQuota = payload && typeof payload === 'object' ? payload : null;
      scheduleSync();
    }

    function setEnabled(val) {
      enabled = Boolean(val);
      if (!enabled) {
        widget?.close();
        quotaWidget?.close();
      }
      sync();
    }

    const onLayoutTransition = (e) => {
      if (!/^(width|margin-left|transform|flex-basis)$/.test(e.propertyName || '')) return;
      const t = e.target;
      if (!t || t.nodeType !== 1) return;
      if (t.matches?.('[aria-label="Sidebar"], nav.bg-sidebar, [data-side-panel-body]') || t.parentNode?.classList?.contains?.('agy-inset-shell')) {
        scheduleSync();
        clearTimeout(transitionTimer);
        transitionTimer = setTimeout(() => { transitionTimer = 0; scheduleSync(); }, 220);
      }
    };

    function dispose() {
      alive = false;
      cancelAnimationFrame(syncRaf);
      syncRaf = 0;
      clearTimeout(transitionTimer);
      transitionTimer = 0;
      clearTimeout(mutTimer);
      mutTimer = 0;
      mutObserver?.disconnect();
      btnObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', scheduleSync);
      document.removeEventListener('transitionend', onLayoutTransition, true);
      releaseNativeBtn();
      document.documentElement?.removeAttribute?.('data-aw-silent-menu');
      widget?.destroy();
      overlay?.remove();
      quotaWidget?.destroy();
      quotaOverlay?.remove();
      bridgeStyle?.remove();
      window.__agyModelSliderInstalled = false;
    }

    function init() {
      if (!document.body) return;
      if (window.__agyActiveTheme) setTheme(window.__agyActiveTheme);
      else if (document.body.dataset?.awMode) themeLight = document.body.dataset.awMode === 'light';
      if (window.__agyActiveQuota) currentQuota = window.__agyActiveQuota;
      mutObserver = new MutationObserver(() => {
        if (nativeBtn?.isConnected) return;
        if (!mutTimer) mutTimer = setTimeout(() => { mutTimer = 0; scheduleSync(); }, 180);
      });
      mutObserver.observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
      window.addEventListener('resize', scheduleSync);
      document.addEventListener('transitionend', onLayoutTransition, true);
      scheduleSync();
    }

    window.__agyModelSlider = {
      parseModelLabel,
      groupModelConfigs,
      setConfigs,
      setTheme,
      setQuota,
      setEnabled,
      sync,
      dispose
    };

    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
      else init();
    }
  } catch {}
})();
