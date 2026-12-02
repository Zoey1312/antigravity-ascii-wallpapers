/* ASCII Wallpapers for Antigravity IDE (and VS Code-based IDEs).
   All artwork and preferences stay on this device.
   Trusted-Types strict: never uses innerHTML, outerHTML, document.write, or eval. */
(() => {
  'use strict';
  if (window.self !== window.top) return;
  if (window.__agyIdeAsciiInstalled) return;
  if (typeof drawAsciiScene !== 'function') return;
  window.__agyIdeAsciiInstalled = true;

  const KEY = 'agyIdeAsciiWallpaperPreferences.v1';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const themes = [
    {id:'clouds',name:'Cloud Drift',light:true,sky:'#b4d9ee',floor:'#cceaf8',beam:'#62b9f1',chrome:'#b7e1f3',panel:'#f1faff',card:'#f0faff',fg:'#203645',muted:'#476475',border:'#9bbdce',accent:'#367ca6',ink:'#fffef7',glyph:'#648798'},
    {id:'aurora',name:'Aurora',light:false,sky:'#061220',floor:'#0d2233',beam:'#1f6b62',chrome:'#0a1724',panel:'#0b1826',card:'#16283a',fg:'#e9f4f2',muted:'#a9c4c4',border:'#35506a',accent:'#7cf2b4',ink:'#7cf2b4',glyph:'#10202e'},
    {id:'lagoon',name:'Honu Lagoon',light:false,sky:'#286f70',floor:'#084d63',beam:'#45e0d9',chrome:'#1d6666',panel:'#103c45',card:'#225560',fg:'#effaf6',muted:'#bfdfdb',border:'#49868a',accent:'#a2e2c2',ink:'#e3dcaa',glyph:'#375957'},
    {id:'koi',name:'Koi Pond',light:false,sky:'#315c4f',floor:'#1c493e',beam:'#8ce2bd',chrome:'#2d584b',panel:'#193d34',card:'#315b4e',fg:'#f0f7e9',muted:'#c2d8c3',border:'#638c71',accent:'#dfc890',ink:'#ead0a1',glyph:'#475e39'},
    {id:'jelly',name:'Jellyfish',light:false,sky:'#0c2e3e',floor:'#07111f',beam:'#286db0',chrome:'#0b2c3e',panel:'#0b1520',card:'#172b39',fg:'#edf1f7',muted:'#b6c6d6',border:'#42566e',accent:'#e8a7d0',ink:'#bca5d2',glyph:'#2d3148'},
    {id:'boats',name:'Paper Boats',light:true,sky:'#badbd5',floor:'#d4e8df',beam:'#7ebdc1',chrome:'#c4dfd8',panel:'#f2faf5',card:'#f0f8f3',fg:'#263f3b',muted:'#49665e',border:'#a0bdb2',accent:'#3e7a71',ink:'#fffef2',glyph:'#69887c'},
    {id:'sakura',name:'Sakura',light:true,sky:'#f6dfe7',floor:'#fbeef2',beam:'#f3b8cc',chrome:'#f4dbe4',panel:'#fff7fa',card:'#fff4f7',fg:'#4a2d38',muted:'#7a5866',border:'#e2b8c7',accent:'#c2557d',ink:'#ffffff',glyph:'#a1576f'},
    {id:'fireflies',name:'Fireflies',light:false,sky:'#071a17',floor:'#102b21',beam:'#1b493a',chrome:'#0a1c17',panel:'#0b1b15',card:'#172c22',fg:'#f0f2df',muted:'#b9c8ad',border:'#425e48',accent:'#d5e59d',ink:'#d6df9c',glyph:'#374c2c'},
    {id:'moon',name:'Moonlit',light:false,sky:'#090c1a',floor:'#1e2c60',beam:'#263f91',chrome:'#101528',panel:'#0d1224',card:'#1e263c',fg:'#edf0fa',muted:'#bdc6df',border:'#465375',accent:'#ddd8ad',ink:'#8b9bc8',glyph:'#212943'},
    {id:'dunes',name:'Ember Dunes',light:false,sky:'#2b1534',floor:'#8a4a32',beam:'#c86a3e',chrome:'#231228',panel:'#1f1024',card:'#352032',fg:'#fbeadb',muted:'#d8b8a4',border:'#6a4352',accent:'#ffb46b',ink:'#ffd9a8',glyph:'#3a1f22'},
    {id:'rain',name:'Night Rain',light:false,sky:'#0a1120',floor:'#141d31',beam:'#24365a',chrome:'#0c1322',panel:'#0d1424',card:'#1a2438',fg:'#e8eef8',muted:'#aebbd2',border:'#3a4a68',accent:'#ffd27a',ink:'#8fb4e6',glyph:'#0d1526'},
    {id:'snow',name:'Snowfall',light:true,sky:'#c7d9e8',floor:'#eef4f9',beam:'#ffffff',chrome:'#d6e4ef',panel:'#f6fafd',card:'#f3f8fc',fg:'#1f3242',muted:'#4b6275',border:'#a9bfd0',accent:'#3a6f96',ink:'#ffffff',glyph:'#5e7d94'},
    {id:'lanterns',name:'Sky Lanterns',light:false,sky:'#0b1030',floor:'#141a40',beam:'#3a3470',chrome:'#0c1028',panel:'#0d1230',card:'#1b2146',fg:'#f4eee4',muted:'#c2bccf',border:'#3d4170',accent:'#ffb35c',ink:'#ffcf8a',glyph:'#1c1a3a'},
    {id:'meadow',name:'Windy Meadow',light:true,sky:'#cfe9f3',floor:'#dcefd0',beam:'#9fd38a',chrome:'#d4ebde',panel:'#f6fbf2',card:'#f3f9ee',fg:'#213a24',muted:'#4b6a4c',border:'#a9c9a0',accent:'#3f7f3a',ink:'#ffffff',glyph:'#5e8a52'},
    {id:'galaxy',name:'Spiral Galaxy',light:false,sky:'#06051a',floor:'#0e0a26',beam:'#3a2a7a',chrome:'#09071c',panel:'#0a081e',card:'#181436',fg:'#eeeaff',muted:'#b8b0d8',border:'#3c3570',accent:'#b9a3ff',ink:'#cbbcff',glyph:'#141030'},
    {id:'bamboo',name:'Bamboo Grove',light:true,sky:'#dcebdc',floor:'#e8f1e0',beam:'#b5d6a5',chrome:'#dbe9d6',panel:'#f6faf2',card:'#f2f8ee',fg:'#1f3520',muted:'#4d6a4a',border:'#a7c4a0',accent:'#3e7a36',ink:'#f4fbef',glyph:'#5f8754'},
    {id:'code',name:'Digital Rain',light:false,sky:'#020b06',floor:'#04140b',beam:'#0f5a2a',chrome:'#030d07',panel:'#04110a',card:'#0c2214',fg:'#d9ffe4',muted:'#8fc9a2',border:'#1f5a34',accent:'#5dff8a',ink:'#5dff8a',glyph:'#062a12'},
    {id:'tide',name:'Morning Tide',light:true,sky:'#fbe2d0',floor:'#cfe6ea',beam:'#ffd2b0',chrome:'#f5e0d4',panel:'#fffaf6',card:'#fdf6f0',fg:'#2a3440',muted:'#5a6670',border:'#d9c3b5',accent:'#2f7f95',ink:'#ffffff',glyph:'#7a8f99'},
    {id:'autumn',name:'Autumn Leaves',light:true,sky:'#f6e3c8',floor:'#efd3b0',beam:'#f0b070',chrome:'#f2dcc0',panel:'#fff8ef',card:'#fdf3e6',fg:'#3a2416',muted:'#6e5040',border:'#ddb994',accent:'#c0502a',ink:'#fff6e8',glyph:'#9a6040'},
    {id:'alpine',name:'Alpine Dawn',light:true,sky:'#d6cfee',floor:'#f8e2d4',beam:'#f3c9c6',chrome:'#e2d9f0',panel:'#fbf8ff',card:'#f7f3fd',fg:'#2a2545',muted:'#5a5478',border:'#c4b9de',accent:'#6a5aa8',ink:'#ffffff',glyph:'#8a80b4'},
    {id:'retro',name:'Retro Sunset',light:false,sky:'#0d0221',floor:'#1a0630',beam:'#7a1f8a',chrome:'#10032a',panel:'#10042a',card:'#22104a',fg:'#fbeaff',muted:'#d0b4e0',border:'#5a2a7a',accent:'#ff5ad8',ink:'#ff7ad8',glyph:'#2a0a3a'},
    {id:'lava',name:'Lava Lamp',light:false,sky:'#1a0726',floor:'#3a0d22',beam:'#8a2a3a',chrome:'#16061e',panel:'#170620',card:'#2c1230',fg:'#ffeede',muted:'#d8b4b4',border:'#5e2a44',accent:'#ff9a3c',ink:'#ffb070',glyph:'#2a0a18'},
    {id:'catnap',name:'Starry Catnap',light:false,sky:'#070a24',floor:'#1a1a50',beam:'#4b3fb0',chrome:'#0a0c28',panel:'#0b0e2a',card:'#1b1e44',fg:'#f1eeff',muted:'#bfbcdc',border:'#3f4078',accent:'#f0a95e',ink:'#ffc88a',glyph:'#1b1f4a'},
    {id:'supercell',name:'Supercell',light:false,sky:'#262a18',floor:'#3a3820',beam:'#8a8a4a',chrome:'#22261a',panel:'#262a1c',card:'#363a26',fg:'#f6f4dc',muted:'#c8c6a0',border:'#5a5e3a',accent:'#ecd070',ink:'#f4f0b0',glyph:'#383c22'},
    {id:'vents',name:'Black Smokers',light:false,sky:'#040303',floor:'#140a08',beam:'#6a2a14',chrome:'#080505',panel:'#0a0706',card:'#1a1412',fg:'#fff2e6',muted:'#c8b4a8',border:'#3a2a24',accent:'#ff8a3a',ink:'#ffb040',glyph:'#1e1614'},
    {id:'candles',name:'Candlelight',light:false,sky:'#120804',floor:'#2e1a0c',beam:'#6a4018',chrome:'#140a05',panel:'#170c06',card:'#2a1a0e',fg:'#fff4e0',muted:'#d4bc98',border:'#4e3418',accent:'#ffc878',ink:'#ffd474',glyph:'#2a1a0e'},
    {id:'neon',name:'Neon Alley',light:false,sky:'#05030c',floor:'#120a20',beam:'#6a2aa0',chrome:'#08050f',panel:'#0a0614',card:'#1a1230',fg:'#f6eeff',muted:'#c4b4e0',border:'#44306e',accent:'#ff3fbf',ink:'#3ff0ff',glyph:'#150d24'},
    {id:'blackhole',name:'Black Hole',light:false,sky:'#04020a',floor:'#0a0614',beam:'#5a2a4a',chrome:'#06040c',panel:'#080610',card:'#18121e',fg:'#fff4e8',muted:'#cdb8b0',border:'#3e2a3a',accent:'#ffc46a',ink:'#ffc46a',glyph:'#120a12'},
    {id:'volcano',name:'Volcano',light:false,sky:'#0c0610',floor:'#2a0e10',beam:'#8a2a1a',chrome:'#100810',panel:'#120a12',card:'#261418',fg:'#ffeee2',muted:'#d4b4a8',border:'#5a2e2a',accent:'#ffa040',ink:'#ffa040',glyph:'#1e0e10'},
    {id:'starry',name:'Swirling Night',light:false,sky:'#10245e',floor:'#0c1838',beam:'#24458e',chrome:'#0e1e4a',panel:'#10204e',card:'#1c3266',fg:'#f6f4e0',muted:'#bccae8',border:'#3a5aa0',accent:'#ffd84a',ink:'#ffd84a',glyph:'#24458e'},
    {id:'radar',name:'Radar Scope',light:false,sky:'#0c0702',floor:'#160c03',beam:'#6a4612',chrome:'#0e0803',panel:'#110a04',card:'#22160a',fg:'#fff2c4',muted:'#d4b880',border:'#4a3210',accent:'#ffc24a',ink:'#ffc24a',glyph:'#2e1e08'},
    {id:'saturn',name:'Ice Giant',light:false,sky:'#020a12',floor:'#05182a',beam:'#145a7a',chrome:'#030c16',panel:'#04101c',card:'#0e2030',fg:'#effdff',muted:'#a8d4e2',border:'#1e4a62',accent:'#6cd0e6',ink:'#b4f0fa',glyph:'#0e2a3e'},
    {id:'kelp',name:'Kelp Forest',light:false,sky:'#2a6e9e',floor:'#061c3a',beam:'#14385a',chrome:'#0a2440',panel:'#0c2846',card:'#163a5c',fg:'#eef6ff',muted:'#a8c4dc',border:'#2e5478',accent:'#f0cc64',ink:'#d4a83c',glyph:'#14385a'},
    {id:'glitch',name:'Signal Glitch',light:false,sky:'#050508',floor:'#0a0a12',beam:'#34344a',chrome:'#07070c',panel:'#09090e',card:'#18181f',fg:'#ffffff',muted:'#b4b4c8',border:'#34344a',accent:'#ff2a6a',ink:'#2af0ff',glyph:'#20202e'},
    {id:'peacock',name:'Peacock Feathers',light:false,sky:'#04100e',floor:'#081e1c',beam:'#14806e',chrome:'#06120f',panel:'#071613',card:'#102a26',fg:'#eefff6',muted:'#a4d4c4',border:'#1e5048',accent:'#f4d860',ink:'#38d0bc',glyph:'#0e3430'},
    {id:'blueprint',name:'Blueprint',light:false,sky:'#0f3c8c',floor:'#0a2c6c',beam:'#5a86d0',chrome:'#0d3478',panel:'#0e387e',card:'#1a4892',fg:'#ffffff',muted:'#cfe2ff',border:'#5a86d0',accent:'#ffd84a',ink:'#cfe2ff',glyph:'#2a5aa8'},
    {id:'stainedglass',name:'Stained Glass',light:false,sky:'#1e1814',floor:'#2a221c',beam:'#5a4c44',chrome:'#1a1511',panel:'#1e1814',card:'#2e2620',fg:'#fff4d0',muted:'#d4c4a8',border:'#4a3e34',accent:'#f0b02a',ink:'#f0b02a',glyph:'#3a302c'},
    {id:'inkwash',name:'Ink Wash',light:true,sky:'#f3eee2',floor:'#e9e2d2',beam:'#d8d2c4',chrome:'#ece6d8',panel:'#faf8f2',card:'#f3efe4',fg:'#1e1e1e',muted:'#5a5a58',border:'#cfc8b8',accent:'#c4302a',ink:'#ffffff',glyph:'#8e8e8e'},
    {id:'glacier',name:'Ice Cave',light:true,sky:'#d8ecf8',floor:'#cfe6f0',beam:'#aee0f6',chrome:'#d4eaf4',panel:'#f4fbff',card:'#eaf6fc',fg:'#123a54',muted:'#3e6680',border:'#9ccbe2',accent:'#1e88c8',ink:'#ffffff',glyph:'#5a8aa8'},
    {id:'balloons',name:'Hot Air Balloons',light:true,sky:'#f2c4dc',floor:'#eef4dc',beam:'#ffe2ee',chrome:'#f2dce6',panel:'#fffaf8',card:'#fdf2f4',fg:'#3a2a32',muted:'#6e5a64',border:'#e0c4d0',accent:'#e0508a',ink:'#ffffff',glyph:'#a07888'},
    {id:'reef',name:'Coral Reef',light:true,sky:'#6ad4e6',floor:'#c4eeee',beam:'#a8f0f4',chrome:'#bfe8ee',panel:'#f2fcfc',card:'#eaf8f8',fg:'#1e3a44',muted:'#486a74',border:'#9ccad2',accent:'#e0506a',ink:'#ffffff',glyph:'#5a8a94'},
    {id:'popart',name:'Pop Art',light:true,sky:'#fff4d4',floor:'#ffeec4',beam:'#ffe02a',chrome:'#fff0c8',panel:'#fffbec',card:'#fff6dc',fg:'#111111',muted:'#4a4a4a',border:'#111111',accent:'#ff2a2a',ink:'#ffffff',glyph:'#2a64ff'},
    {id:'cranes',name:'Paper Cranes',light:true,sky:'#e6ddf0',floor:'#fbf3e6',beam:'#f4c8d4',chrome:'#ece4ee',panel:'#fdfaff',card:'#f8f2f8',fg:'#3a2e3e',muted:'#6a5a6e',border:'#d4c4d8',accent:'#c8506e',ink:'#ffffff',glyph:'#8a7a8e'},
    {id:'tea',name:'Matcha',light:true,sky:'#f4f0e2',floor:'#e6dcc4',beam:'#c4dc84',chrome:'#ece6d4',panel:'#fbf9f0',card:'#f4efe0',fg:'#24201c',muted:'#5e5446',border:'#d4c8a8',accent:'#6e9a2e',ink:'#ffffff',glyph:'#8a7a5a'},
    {id:'oasis',name:'Desert Oasis',light:true,sky:'#f6d8a0',floor:'#f0d8a0',beam:'#ffe6b0',chrome:'#f2e0bc',panel:'#fffaee',card:'#fcf2de',fg:'#3a2c1a',muted:'#6e5a3e',border:'#dcc49a',accent:'#2e8a6a',ink:'#ffffff',glyph:'#9a8058'},
    {id:'lavender',name:'Lavender Fields',light:true,sky:'#ffd8c4',floor:'#e8cce8',beam:'#e4c4f0',chrome:'#f0dce6',panel:'#fdf8fc',card:'#f8eef6',fg:'#36283e',muted:'#685874',border:'#d6bed8',accent:'#8a5ac8',ink:'#ffffff',glyph:'#8a7a96'},
    {id:'windmills',name:'Windmills',light:true,sky:'#aeb4bf',floor:'#eeede6',beam:'#d9dce2',chrome:'#dcdee2',panel:'#f8f8f6',card:'#f0f0ec',fg:'#22262c',muted:'#50565e',border:'#b8bcc4',accent:'#e04a5a',ink:'#ffffff',glyph:'#6a707a'},
    {id:'island',name:'Island Palms',light:true,sky:'#7ccaf0',floor:'#2aa0c0',beam:'#a8e8f0',chrome:'#c4e6f2',panel:'#f2fbfe',card:'#eaf6fa',fg:'#16323e',muted:'#40606c',border:'#94c4d4',accent:'#1a8ab0',ink:'#ffffff',glyph:'#4e7a88'},
    {id:'opart',name:'Moire',light:true,sky:'#f7f7f3',floor:'#efefea',beam:'#dcdcd6',chrome:'#efefea',panel:'#fbfbf8',card:'#f2f2ee',fg:'#121212',muted:'#555555',border:'#cfcfc8',accent:'#e23a3a',ink:'#ffffff',glyph:'#444444'},
    {id:'zen',name:'Zen Garden',light:true,sky:'#f4ece0',floor:'#ece2d2',beam:'#e8dcc8',chrome:'#ece4d8',panel:'#fbf8f2',card:'#f6f0e6',fg:'#2e2a22',muted:'#625a4c',border:'#d4c8b4',accent:'#5a8a4a',ink:'#ffffff',glyph:'#8a8270'}
  ];

  const GLYPHS = ['ascii', 'braille', 'blocks', 'katakana'];
  const SCALES = ['fine', 'normal', 'chunky'];
  const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener() {}, removeEventListener() {} };
  const isMac = typeof navigator !== 'undefined' && (/(Mac|iPhone|iPad|iPod)/i.test(navigator.platform || '') || /Mac/i.test(navigator.userAgent || ''));
  const triggerTitle = 'ASCII Wallpapers · ' + (isMac ? '⌥⌘W' : 'Ctrl+Alt+W');

  let alive = true, open = false, workbench = null, editorPart = null, canvas = null, ctx = null;
  let host = null, shadow = null, style = null, observer = null, wbBootObserver = null, classObserver = null, editorObserver = null, resizeObserver = null;
  let sceneWidth = 0, sceneHeight = 0, calmBox = null;
  let raf = 0, last = 0, time = 0, layoutTimer = 0, resizeRaf = 0, previewRaf = 0, lastPreview = -1;
  let lastPolarity = null, hasSavedPrefs = false;
  const cleanups = [];

  const make = (tag, attrs = {}, text = '') => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    if (text) e.textContent = text;
    return e;
  };
  const svgEl = (tag, attrs = {}, children = []) => {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    for (const c of children) e.append(c);
    return e;
  };
  const makePaletteIcon = () => svgEl('svg', { viewBox: '0 0 24 24', width: 14, height: 14, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'aria-hidden': 'true' }, [
    svgEl('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }),
    svgEl('path', { d: 'm3 16 5-5 4 4 3-3 6 6' }),
    svgEl('circle', { cx: 16, cy: 9, r: 1.5 })
  ]);
  const makeCloseIcon = () => svgEl('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'aria-hidden': 'true' }, [
    svgEl('path', { d: 'm4 4 8 8M12 4l-8 8' })
  ]);

  function listen(e, name, fn, options) {
    if (!e || typeof e.addEventListener !== 'function') return;
    e.addEventListener(name, fn, options);
    cleanups.push(() => e.removeEventListener(name, fn, options));
  }

  function ideIsLight() {
    const wb = document.querySelector('.monaco-workbench');
    for (const el of [wb, document.body, document.documentElement]) {
      if (!el?.classList) continue;
      if (el.classList.contains('vs-dark') || el.classList.contains('hc-black')) return false;
      if (el.classList.contains('vs') || el.classList.contains('hc-light')) return true;
    }
    try {
      const bg = getComputedStyle(wb || document.body).getPropertyValue('--vscode-editor-background').trim();
      const hex = bg.match(/^#([0-9a-f]{3,8})$/i);
      if (hex) {
        let h = hex[1];
        if (h.length === 3) h = h.replace(/./g, c => c + c);
        if (h.length >= 6) {
          const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
          return (0.299 * r + 0.587 * g + 0.114 * b) > 128;
        }
      }
      const rgb = bg.match(/rgb\w*\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
      if (rgb) return (0.299 * Number(rgb[1]) + 0.587 * Number(rgb[2]) + 0.114 * Number(rgb[3])) > 128;
    } catch {}
    return false;
  }

  function defaultThemeId() {
    return ideIsLight() ? 'clouds' : 'aurora';
  }

  function validate(p) {
    const fallback = defaultThemeId();
    return {
      theme: p?.theme === 'off' || themes.some(t => t.id === p?.theme) ? p.theme : fallback,
      intensity: Number.isFinite(p?.intensity) ? Math.min(100, Math.max(15, Math.round(p.intensity))) : 90,
      backdrop: Number.isFinite(p?.backdrop) ? Math.min(92, Math.max(0, Math.round(p.backdrop))) : 72,
      blur: Number.isFinite(p?.blur) ? Math.min(20, Math.max(0, Math.round(p.blur))) : 6,
      paused: typeof p?.paused === 'boolean' ? p.paused : reduced.matches,
      recolor: p?.recolor !== false,
      calm: p?.calm !== false,
      blendPanels: p?.blendPanels !== false,
      glyphs: GLYPHS.includes(p?.glyphs) ? p.glyphs : 'ascii',
      scale: SCALES.includes(p?.scale) ? p.scale : 'normal'
    };
  }

  let prefs = validate(null);
  const current = () => themes.find(t => t.id === prefs.theme) || themes[0];

  function loadPrefs() {
    hasSavedPrefs = false;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        prefs = validate(JSON.parse(raw));
        hasSavedPrefs = true;
        return;
      }
    } catch {}
    prefs = validate(null);
  }

  function save() {
    hasSavedPrefs = true;
    const err = shadow?.querySelector('.save-error');
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
      if (err) { err.hidden = true; err.textContent = ''; }
    } catch {
      if (err) {
        err.textContent = 'Could not save preferences to localStorage.';
        err.hidden = false;
      }
    }
  }

  function hostPalette(off, t) {
    if (!off && prefs.recolor && t.light === ideIsLight()) return t;
    return ideIsLight()
      ? { panel: '#ffffff', card: '#f4f4f5', fg: '#18181b', muted: '#52525b', border: '#d4d4d8', accent: '#2563eb' }
      : { panel: '#18181b', card: '#27272a', fg: '#f4f4f5', muted: '#a1a1aa', border: '#3f3f46', accent: '#60a5fa' };
  }

  function build() {
    host = make('div', { id: 'agy-ide-ascii-controls' });
    if (isMac) host.setAttribute('data-platform', 'darwin');
    host.style.visibility = 'hidden';
    document.body.append(host);
    shadow = host.attachShadow({ mode: 'open' });

    const css = make('style');
    css.textContent = `
      :host{all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483000;pointer-events:none;font-family:var(--aw-font,system-ui,-apple-system,Segoe UI,sans-serif);color:var(--aw-fg,#edf0fa);--aw-panel:#18181b;--aw-card:#27272a;--aw-fg:#f4f4f5;--aw-muted:#a1a1aa;--aw-border:#3f3f46;--aw-accent:#7cf2b4}
      *{box-sizing:border-box}
      button,input,select{font:inherit}
      button{cursor:pointer}
      button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--aw-accent);outline-offset:2px}
      button:disabled,input:disabled,select:disabled{opacity:.45;cursor:default}
      [hidden]{display:none!important}
      .trigger{position:fixed;top:6px;right:155px;pointer-events:auto;-webkit-app-region:no-drag;display:flex;align-items:center;gap:6px;height:22px;padding:0 8px;border:1px solid transparent;border-radius:5px;color:var(--aw-fg);background:transparent;font-size:11px;line-height:1;white-space:nowrap;transition:background .12s,border-color .12s}
      .trigger[data-dock="bottom"]{top:auto;bottom:30px;right:12px;height:26px;padding:0 10px;border-radius:999px;background:color-mix(in srgb,var(--aw-panel) 88%,transparent);border-color:color-mix(in srgb,var(--aw-border) 75%,transparent);backdrop-filter:blur(12px);box-shadow:0 4px 16px #00000038}
      .trigger:hover,.trigger[aria-expanded=true]{background:color-mix(in srgb,var(--aw-fg) 12%,transparent);border-color:color-mix(in srgb,var(--aw-border) 55%,transparent)}
      .trigger[data-dock="bottom"]:hover,.trigger[data-dock="bottom"][aria-expanded=true]{background:color-mix(in srgb,var(--aw-panel) 96%,transparent);border-color:var(--aw-accent)}
      .panel{position:fixed;top:40px;right:8px;bottom:28px;width:min(344px,calc(100vw - 24px));display:flex;flex-direction:column;gap:10px;pointer-events:auto;-webkit-app-region:no-drag;padding:12px;border:1px solid var(--aw-border);border-radius:10px;background:color-mix(in srgb,var(--aw-panel) 94%,transparent);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:var(--aw-fg);box-shadow:0 14px 44px #00000045}
      .panel:not([hidden]){animation:aw-in .16s ease-out}
      @keyframes aw-in{from{opacity:0;transform:translateX(16px)}}
      .header{display:flex;align-items:center;gap:8px;height:24px;font-size:13px;white-space:nowrap}
      .header strong{font-weight:600}
      .count{color:var(--aw-muted);font-size:11px;font-variant-numeric:tabular-nums}
      .now{display:flex;align-items:baseline;gap:8px;min-height:16px;font-size:12px;white-space:nowrap}
      .current{overflow:hidden;text-overflow:ellipsis;font-weight:500}
      .kind{color:var(--aw-muted);font-size:11px}
      .hint{padding:5px 8px;border:1px solid color-mix(in srgb,var(--aw-border) 70%,transparent);border-radius:6px;background:color-mix(in srgb,var(--aw-card) 82%,transparent);color:var(--aw-muted);font-size:11px;line-height:1.35}
      .spacer{flex:1}
      .tools{display:flex;gap:2px}
      .tool{display:flex;align-items:center;justify-content:center;height:22px;padding:0 7px;border:0;border-radius:4px;color:var(--aw-muted);background:none;font-size:11px}
      .tool:hover{color:var(--aw-fg);background:color-mix(in srgb,var(--aw-fg) 9%,transparent)}
      .tool[aria-pressed=true]{color:var(--aw-fg)}
      .find{display:flex;gap:6px}
      .search{flex:1;min-width:0;height:28px;padding:0 10px;border:1px solid var(--aw-border);border-radius:6px;background:var(--aw-card);color:var(--aw-fg);font-size:12px}
      .search::placeholder{color:var(--aw-muted)}
      .shuffle{height:28px;padding:0 10px;border:1px solid var(--aw-border);border-radius:6px;background:var(--aw-card);color:var(--aw-fg);font-size:11px}
      .shuffle:hover{border-color:var(--aw-accent)}
      .filters{display:flex;padding:2px;border-radius:7px;background:color-mix(in srgb,var(--aw-fg) 7%,transparent)}
      .filter{flex:1;height:24px;border:0;border-radius:5px;background:none;color:var(--aw-muted);font-size:11px}
      .filter[aria-pressed=true]{background:var(--aw-card);color:var(--aw-fg);box-shadow:0 1px 3px #00000024}
      .choices{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:12px 10px;padding:3px 4px 4px 3px;scrollbar-width:thin}
      .choice{display:flex;flex-direction:column;gap:5px;padding:0;border:0;border-radius:6px;background:none;color:var(--aw-fg);text-align:left;min-width:0}
      .choice:focus-visible{outline-offset:3px}
      .preview{display:block;width:100%;aspect-ratio:8/5;height:auto;border-radius:6px;opacity:.86;transition:opacity .12s,transform .12s}
      .choice:hover .preview,.choice:focus-visible .preview,.choice[aria-pressed=true] .preview{opacity:1}
      .choice:hover .preview{transform:translateY(-1px)}
      .choice[aria-pressed=true] .preview{box-shadow:0 0 0 2px var(--aw-panel),0 0 0 4px var(--aw-accent)}
      .name{display:flex;align-items:baseline;gap:6px;font-size:11px;line-height:1.2}
      .name span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .name .kind{font-size:10px}
      .empty{grid-column:1/-1;padding:24px 0;text-align:center;color:var(--aw-muted);font-size:12px}
      .settings{display:flex;flex-direction:column;gap:8px;padding:10px 2px 0;border-top:1px solid color-mix(in srgb,var(--aw-border) 60%,transparent);font-size:11px;color:var(--aw-muted)}
      .settings-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
      .settings label{display:flex;align-items:center;gap:6px;white-space:nowrap}
      .settings .slider-row{display:grid;grid-template-columns:64px 1fr 34px;align-items:center;gap:8px;width:100%}
      .settings input[type=range]{width:100%;margin:0;accent-color:var(--aw-accent)}
      .settings input[type=checkbox]{margin:0;accent-color:var(--aw-accent)}
      .settings select{height:22px;padding:0 6px;border:1px solid var(--aw-border);border-radius:4px;background:var(--aw-card);color:var(--aw-fg);cursor:pointer}
      .value{font-variant-numeric:tabular-nums;text-align:right}
      .save-error{padding:6px 8px;border:1px solid color-mix(in srgb,#ff5f5f 55%,transparent);border-radius:6px;background:color-mix(in srgb,#ff5f5f 14%,transparent);color:var(--aw-fg);font-size:11px}
      .status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      @media(max-width:650px){.trigger span{display:none}}
      @media(prefers-reduced-motion:reduce){.preview{transition:none}.panel:not([hidden]){animation:none}}
    `;
    shadow.append(css);

    const trigger = make('button', {
      class: 'trigger',
      type: 'button',
      'aria-label': 'Choose ASCII wallpaper theme',
      'aria-expanded': 'false',
      'aria-controls': 'ide-theme-picker',
      title: triggerTitle
    });
    trigger.append(makePaletteIcon(), make('span', {}, 'Themes'));

    const panel = make('aside', {
      class: 'panel',
      id: 'ide-theme-picker',
      'aria-label': 'ASCII wallpaper themes',
      hidden: ''
    });

    const header = make('div', { class: 'header' });
    const ver = globalThis.__AGY_IDE_WALLPAPERS_META?.modVersion;
    const countLabel = ver && ver !== '0.0.0' ? `${themes.length} · v${ver}` : String(themes.length);
    header.append(make('strong', {}, 'Themes'), make('span', { class: 'count' }, countLabel), make('span', { class: 'spacer' }));

    const tools = make('div', { class: 'tools' });
    const pause = make('button', { class: 'tool pause', type: 'button', title: 'Pause or resume animation', 'aria-pressed': 'false' }, 'Pause');
    const settingsBtn = make('button', { class: 'tool settings-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'ide-theme-settings' }, 'Adjust');
    const offBtn = make('button', { class: 'tool reset', type: 'button', title: 'Restore stock IDE appearance' }, 'Off');
    const closeBtn = make('button', { class: 'tool close', type: 'button', 'aria-label': 'Close theme picker' });
    closeBtn.append(makeCloseIcon());
    tools.append(pause, settingsBtn, offBtn, closeBtn);
    header.append(tools);

    const now = make('div', { class: 'now' });
    now.append(make('span', { class: 'current' }), make('span', { class: 'kind' }));

    const polarityHint = make('div', { class: 'hint', hidden: '' });

    const find = make('div', { class: 'find' });
    const search = make('input', {
      class: 'search',
      type: 'search',
      placeholder: `Search ${themes.length} themes`,
      'aria-label': 'Search themes',
      spellcheck: 'false'
    });
    const shuffle = make('button', { class: 'shuffle', type: 'button', title: 'Pick a random theme' }, 'Shuffle');
    find.append(search, shuffle);

    const filters = make('div', { class: 'filters', role: 'group', 'aria-label': 'Filter themes' });
    for (const [id, name] of [['all', 'All'], ['light', 'Light'], ['dark', 'Dark']]) {
      filters.append(make('button', { class: 'filter', type: 'button', 'data-filter': id, 'aria-pressed': String(id === 'all') }, name));
    }

    const choices = make('div', { class: 'choices', 'aria-label': 'Themes' });
    for (const t of themes) {
      const b = make('button', {
        class: 'choice',
        type: 'button',
        'data-theme': t.id,
        'aria-pressed': 'false',
        'aria-label': `${t.name}, ${t.light ? 'light' : 'dark'}`
      });
      const preview = make('canvas', { class: 'preview', width: '160', height: '100', 'aria-hidden': 'true' });
      const name = make('span', { class: 'name', 'aria-hidden': 'true' });
      name.append(make('span', {}, t.name), make('span', { class: 'kind' }, t.light ? 'Light' : 'Dark'));
      b.append(preview, name);
      listen(b, 'click', () => select(t.id));
      listen(b, 'pointerenter', () => label(t));
      listen(b, 'focus', () => label(t));
      choices.append(b);
    }
    const empty = make('div', { class: 'empty', hidden: '' }, 'No themes match');
    choices.append(empty);
    listen(choices, 'pointerleave', () => label());
    listen(choices, 'focusout', e => { if (!choices.contains(e.relatedTarget)) label(); });

    let filter = 'all';
    const applyFilter = () => {
      const q = search.value.trim().toLowerCase();
      let shown = 0;
      for (const b of choices.querySelectorAll('.choice')) {
        const t = themes.find(x => x.id === b.dataset.theme);
        const hit = (filter === 'all' || (filter === 'light') === t.light) && (!q || t.name.toLowerCase().includes(q) || t.id.includes(q));
        b.hidden = !hit;
        if (hit) shown++;
      }
      empty.hidden = shown > 0;
      previews(true);
    };
    listen(search, 'input', applyFilter);
    listen(search, 'keydown', e => {
      if (e.key !== 'Escape') e.stopPropagation();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        choices.querySelector('.choice:not([hidden])')?.focus();
      }
    });
    listen(filters, 'click', e => {
      const b = e.target.closest?.('.filter');
      if (!b) return;
      filter = b.dataset.filter;
      filters.querySelectorAll('.filter').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      applyFilter();
    });
    listen(shuffle, 'click', () => {
      const pool = [...choices.querySelectorAll('.choice:not([hidden])')].map(b => b.dataset.theme).filter(id => id !== prefs.theme);
      if (pool.length) {
        const id = pool[Math.floor(Math.random() * pool.length)];
        select(id);
        shadow.querySelector(`[data-theme="${id}"]`)?.scrollIntoView?.({ block: 'nearest' });
      }
    });

    const adjust = make('div', { class: 'settings', id: 'ide-theme-settings', hidden: '' });

    const intensityRow = make('div', { class: 'slider-row' });
    const intensityInput = make('input', { type: 'range', class: 'intensity', min: '15', max: '100', step: '1', 'aria-label': 'Wallpaper intensity' });
    const intensityVal = make('span', { class: 'value intensity-val' });
    intensityRow.append(make('span', {}, 'Intensity'), intensityInput, intensityVal);

    const backdropRow = make('div', { class: 'slider-row', title: 'Tint veil behind code editors and panels for readability' });
    const backdropInput = make('input', { type: 'range', class: 'backdrop', min: '0', max: '92', step: '1', 'aria-label': 'Editor backdrop opacity' });
    const backdropVal = make('span', { class: 'value backdrop-val' });
    backdropRow.append(make('span', {}, 'Backdrop'), backdropInput, backdropVal);

    const blurRow = make('div', { class: 'slider-row', title: 'Frosted glass blur on sidebars and chrome' });
    const blurInput = make('input', { type: 'range', class: 'blur', min: '0', max: '20', step: '1', 'aria-label': 'Chrome blur amount' });
    const blurVal = make('span', { class: 'value blur-val' });
    blurRow.append(make('span', {}, 'Glass blur'), blurInput, blurVal);

    const selectRow = make('div', { class: 'settings-row' });
    const glyphLabel = make('label', {}, 'Glyphs');
    const glyphSelect = make('select', { class: 'glyphs', 'aria-label': 'Character style' });
    for (const [id, name] of [['ascii', 'ASCII'], ['braille', 'Braille'], ['blocks', 'Blocks'], ['katakana', 'Katakana']]) {
      glyphSelect.append(make('option', { value: id }, name));
    }
    glyphLabel.append(glyphSelect);

    const scaleLabel = make('label', {}, 'Grid');
    const scaleSelect = make('select', { class: 'scale', 'aria-label': 'Grid density' });
    for (const [id, name] of [['fine', 'Fine'], ['normal', 'Normal'], ['chunky', 'Chunky']]) {
      scaleSelect.append(make('option', { value: id }, name));
    }
    scaleLabel.append(scaleSelect);
    selectRow.append(glyphLabel, scaleLabel);

    const checkRow = make('div', { class: 'settings-row' });
    const recolorLabel = make('label', { title: 'Tint IDE title bar, sidebars, tabs, and borders to harmonize with the wallpaper' }, 'Theme IDE');
    const recolorBox = make('input', { type: 'checkbox', class: 'recolor' });
    recolorLabel.prepend(recolorBox);

    const calmLabel = make('label', { title: 'Switch active code editors to a subtle sketch while keeping sidebars and empty spaces full' }, 'Calm behind code');
    const calmBoxInput = make('input', { type: 'checkbox', class: 'calm' });
    calmLabel.prepend(calmBoxInput);

    const blendLabel = make('label', { title: 'Blend integrated terminal, editor minimap, and webviews (Agent Chat) seamlessly into the wallpaper' }, 'Blend terminal & webviews');
    const blendBoxInput = make('input', { type: 'checkbox', class: 'blend-panels' });
    blendLabel.prepend(blendBoxInput);

    checkRow.append(recolorLabel, calmLabel, blendLabel);

    adjust.append(intensityRow, backdropRow, blurRow, selectRow, checkRow);

    panel.append(
      header,
      now,
      polarityHint,
      find,
      filters,
      choices,
      adjust,
      make('div', { class: 'save-error', role: 'alert', hidden: '' }),
      make('div', { class: 'status', 'aria-live': 'polite' })
    );
    shadow.append(trigger, panel);

    listen(trigger, 'click', () => toggle(!open));
    listen(closeBtn, 'click', () => toggle(false));
    listen(offBtn, 'click', () => select('off'));
    listen(pause, 'click', () => { prefs.paused = !prefs.paused; apply(); save(); });
    listen(settingsBtn, 'click', () => {
      adjust.hidden = !adjust.hidden;
      settingsBtn.setAttribute('aria-expanded', String(!adjust.hidden));
    });
    listen(intensityInput, 'input', () => {
      prefs.intensity = Number(intensityInput.value);
      intensityVal.textContent = prefs.intensity + '%';
      render();
    });
    listen(intensityInput, 'change', save);
    listen(backdropInput, 'input', () => {
      prefs.backdrop = Number(backdropInput.value);
      backdropVal.textContent = prefs.backdrop + '%';
      appearance(current(), prefs.theme === 'off');
    });
    listen(backdropInput, 'change', save);
    listen(blurInput, 'input', () => {
      prefs.blur = Number(blurInput.value);
      blurVal.textContent = prefs.blur + 'px';
      appearance(current(), prefs.theme === 'off');
    });
    listen(blurInput, 'change', save);
    listen(glyphSelect, 'change', () => { prefs.glyphs = glyphSelect.value; render(); previews(true); save(); });
    listen(scaleSelect, 'change', () => { prefs.scale = scaleSelect.value; render(); save(); });
    listen(recolorBox, 'change', () => { prefs.recolor = recolorBox.checked; apply(); save(); });
    listen(calmBoxInput, 'change', () => { prefs.calm = calmBoxInput.checked; syncLayout(); save(); });
    listen(blendBoxInput, 'change', () => { prefs.blendPanels = blendBoxInput.checked; appearance(current(), prefs.theme === 'off'); save(); });

    listen(choices, 'keydown', e => {
      const all = [...choices.querySelectorAll('.choice:not([hidden])')];
      const i = all.indexOf(e.target.closest?.('.choice'));
      if (i < 0) return;
      let next = i;
      if (e.key === 'ArrowRight') next = Math.min(all.length - 1, i + 1);
      else if (e.key === 'ArrowLeft') next = Math.max(0, i - 1);
      else if (e.key === 'ArrowDown') next = Math.min(all.length - 1, i + 2);
      else if (e.key === 'ArrowUp') {
        if (i < 2) { e.preventDefault(); search.focus(); return; }
        next = i - 2;
      } else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = all.length - 1;
      else return;
      e.preventDefault();
      e.stopPropagation();
      all[next].focus();
      all[next].scrollIntoView?.({ block: 'nearest' });
      select(all[next].dataset.theme);
    });

    listen(document, 'pointerdown', e => {
      if (e.composedPath?.().includes(host)) return;
      if (open) toggle(false, false);
    });

    listen(document, 'keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && e.code === 'KeyW') {
        e.preventDefault();
        e.stopPropagation();
        toggle(!open);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        e.stopPropagation();
        toggle(false);
      }
    }, true);
  }

  function toggle(value, restoreFocus = true) {
    open = value;
    const panel = shadow?.querySelector('.panel');
    const trigger = shadow?.querySelector('.trigger');
    if (!panel || !trigger) return;
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    syncLayout();
    if (open) {
      const activeId = prefs.theme === 'off' ? defaultThemeId() : prefs.theme;
      const active = shadow.querySelector(`[data-theme="${activeId}"]`);
      const target = (active && !active.hidden ? active : shadow.querySelector('.choice:not([hidden])')) || shadow.querySelector('.search');
      target?.focus?.({ preventScroll: true });
      if (target?.classList?.contains('choice')) target.scrollIntoView?.({ block: 'nearest', inline: 'center' });
      previews(true);
    } else {
      stopPreviews();
      if (restoreFocus) trigger.focus?.();
    }
  }

  function select(id) {
    prefs.theme = id;
    apply();
    save();
  }

  function label(t = prefs.theme === 'off' ? null : current()) {
    const cur = shadow?.querySelector('.current');
    const kind = shadow?.querySelector('.kind');
    if (cur) cur.textContent = t ? t.name : 'Original';
    if (kind) kind.textContent = t ? (t.light ? 'Light' : 'Dark') : 'Stock IDE';
  }

  function positionTrigger() {
    if (!shadow) return;
    const trigger = shadow.querySelector('.trigger');
    const panel = shadow.querySelector('.panel');
    if (!trigger || !panel) return;
    const vw = window.innerWidth || 1200;
    const titlebar = document.querySelector('.part.titlebar');
    const statusbar = document.querySelector('.part.statusbar');
    const tbRect = titlebar?.getBoundingClientRect?.();
    const sbRect = statusbar?.getBoundingClientRect?.();
    const sbH = sbRect && sbRect.height > 0 && sbRect.height < 60 ? Math.round(sbRect.height) : 22;

    let dockedInTitlebar = false;
    if (tbRect && tbRect.height >= 24 && tbRect.height <= 64 && tbRect.width > 300) {
      const rightBox = titlebar.querySelector('.titlebar-right') || titlebar.querySelector('.window-controls-container');
      const centerBox = titlebar.querySelector('.titlebar-center') || titlebar.querySelector('.command-center');
      const rr = rightBox?.getBoundingClientRect?.();
      const cr = centerBox?.getBoundingClientRect?.();
      const rightEdge = rr && rr.width > 0 ? rr.left : (isMac ? vw - 14 : vw - 146);
      const triggerW = Math.max(trigger.getBoundingClientRect?.().width || 74, 74);
      const leftBound = cr && cr.width > 0 ? cr.right + 12 : 180;
      if (rightEdge - triggerW - 10 > leftBound) {
        dockedInTitlebar = true;
        trigger.removeAttribute('data-dock');
        trigger.style.top = Math.max(2, Math.round(tbRect.top + (tbRect.height - 22) / 2)) + 'px';
        trigger.style.bottom = 'auto';
        trigger.style.right = Math.max(8, Math.round(vw - rightEdge + 8)) + 'px';
      }
    }
    if (!dockedInTitlebar) {
      trigger.setAttribute('data-dock', 'bottom');
      trigger.style.top = 'auto';
      trigger.style.bottom = (sbH + 8) + 'px';
      trigger.style.right = '12px';
    }
    const topOffset = tbRect && tbRect.height >= 20 && tbRect.height <= 64 ? Math.round(tbRect.bottom + 6) : 10;
    panel.style.top = topOffset + 'px';
    panel.style.bottom = (sbH + 8) + 'px';
  }

  function computeCalmBox() {
    const titlebar = document.querySelector('.part.titlebar');
    const tbRect = titlebar?.getBoundingClientRect?.();
    const topH = tbRect && tbRect.height >= 16 && tbRect.height <= 64 ? Math.round(tbRect.bottom) : 0;
    if (!prefs.calm) return { l: 1e6, r: 1e6, t: topH };

    const activeGroups = [...document.querySelectorAll('.part.editor .editor-group-container:not(.empty)')];
    if (!activeGroups.length) return { l: 1e6, r: 1e6, t: topH };

    let minL = Infinity, maxR = -Infinity;
    for (const g of activeGroups) {
      const r = g.getBoundingClientRect?.();
      if (r && r.width > 40 && r.height > 40) {
        if (r.left < minL) minL = r.left;
        if (r.right > maxR) maxR = r.right;
      }
    }
    if (Number.isFinite(minL) && Number.isFinite(maxR) && maxR > minL) {
      return { l: Math.round(minL), r: Math.round(maxR), t: topH };
    }
    return { l: 1e6, r: 1e6, t: topH };
  }

  function syncLayout(skipRender = false) {
    positionTrigger();
    const next = computeCalmBox();
    if (!calmBox || next.l !== calmBox.l || next.r !== calmBox.r || next.t !== calmBox.t) {
      calmBox = next;
      if (!skipRender) render();
    }
  }

  function appearance(t, off) {
    const ideLight = ideIsLight();
    lastPolarity = ideLight;
    const polarityMatches = t.light === ideLight;
    const recolorSafe = !off && prefs.recolor && polarityMatches;
    const hint = shadow?.querySelector('.hint');

    if (off) {
      delete document.body.dataset.awIdeTheme;
      delete document.body.dataset.awIdeMode;
      style.textContent = '';
      if (hint) { hint.hidden = true; hint.textContent = ''; }
    } else {
      document.body.dataset.awIdeTheme = t.id;
      document.body.dataset.awIdeMode = ideLight ? 'light' : 'dark';
      if (hint) {
        if (!polarityMatches) {
          hint.textContent = `${t.name} is a ${t.light ? 'Light' : 'Dark'} wallpaper while your IDE uses a ${ideLight ? 'Light' : 'Dark'} theme. Keeping IDE text colors legible automatically.`;
          hint.hidden = false;
        } else {
          hint.hidden = true;
          hint.textContent = '';
        }
      }

      const edAlpha = prefs.backdrop;
      const emptyAlpha = Math.round(prefs.backdrop * 0.34);
      const chromeAlpha = Math.max(12, Math.min(88, Math.round(prefs.backdrop * 0.78)));
      const cardAlpha = Math.max(18, Math.min(76, Math.round(chromeAlpha * 0.92)));
      const popAlpha = Math.max(90, Math.min(96, prefs.backdrop + 20));
      const blurPx = prefs.blur;
      const blurRule = blurPx > 0 ? `backdrop-filter:blur(${blurPx}px)!important;-webkit-backdrop-filter:blur(${blurPx}px)!important;` : '';
      const popBlurRule = `backdrop-filter:blur(${Math.max(14, blurPx)}px)!important;-webkit-backdrop-filter:blur(${Math.max(14, blurPx)}px)!important;`;
      const blendMode = ideLight ? 'multiply' : 'lighten';

      const fallbackEd = ideLight ? '#ffffff' : '#1e1e1e';
      const fallbackChrome = ideLight ? '#f3f3f3' : '#252526';
      const edBase = recolorSafe
        ? `color-mix(in srgb,${t.panel} 72%,var(--vscode-editor-background,${t.sky}))`
        : `var(--vscode-editor-background,${fallbackEd})`;
      const chromeBase = recolorSafe
        ? `color-mix(in srgb,${t.chrome} 78%,var(--vscode-sideBar-background,${t.panel}))`
        : `var(--vscode-sideBar-background,${fallbackChrome})`;
      const popBase = recolorSafe
        ? `color-mix(in srgb,${t.panel} 82%,var(--vscode-editorWidget-background,${t.card}))`
        : `var(--vscode-editorWidget-background,var(--vscode-menu-background,${fallbackChrome}))`;

      const borderRule = recolorSafe
        ? `border-color:color-mix(in srgb,${t.border} 42%,transparent)!important;`
        : '';
      const activeTabRule = recolorSafe
        ? `box-shadow:inset 0 -2px 0 ${t.accent}!important;`
        : '';
      const blendCss = prefs.blendPanels
        ? `
        body[data-aw-ide-theme] .monaco-workbench div:has(> iframe.webview){
          background:transparent!important;
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench iframe.webview,
        body[data-aw-ide-theme] .monaco-workbench webview,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar iframe{
          background:transparent!important;
          background-color:transparent!important;
          mix-blend-mode:${blendMode}!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .xterm-screen,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .minimap{
          mix-blend-mode:${blendMode}!important;
        }`
        : `
        body[data-aw-ide-theme] .monaco-workbench iframe,
        body[data-aw-ide-theme] .monaco-workbench webview{
          isolation:isolate;
        }`;

      const chromeParts = [
        'body[data-aw-ide-theme] .monaco-workbench .part.titlebar',
        'body[data-aw-ide-theme] .monaco-workbench .part.activitybar',
        'body[data-aw-ide-theme] .monaco-workbench .part.sidebar',
        'body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar',
        'body[data-aw-ide-theme] .monaco-workbench .part.panel',
        'body[data-aw-ide-theme] .monaco-workbench .part.statusbar'
      ];
      // IMPORTANT: Never apply backdrop-filter directly to .part.* containers!
      // .monaco-workbench .part has overflow:hidden; putting backdrop-filter on .part.*
      // turns it into a stacking context and position:fixed containing block, which clips
      // VS Code's fixed context menus (.context-view) and tooltips at the panel border.
      // Applying backdrop-filter only to a ::before layer at z-index:-1 (above the z-index:-2
      // canvas) keeps frosted glass intact while letting fixed overlays escape cleanly.
      const chromeBgCss = blurPx > 0
        ? `
        ${chromeParts.join(',\n        ')}{
          position:relative!important;
          background-color:transparent!important;
          ${borderRule}
        }
        ${chromeParts.map(s => s + '::before').join(',\n        ')}{
          content:""!important;
          position:absolute!important;
          inset:0!important;
          z-index:-1!important;
          pointer-events:none!important;
          background-color:color-mix(in srgb,${chromeBase} ${chromeAlpha}%,transparent)!important;
          ${blurRule}
        }`
        : `
        ${chromeParts.join(',\n        ')}{
          background-color:color-mix(in srgb,${chromeBase} ${chromeAlpha}%,transparent)!important;
          ${borderRule}
        }`;

      style.textContent = `
        html:has(> body[data-aw-ide-theme]),
        body[data-aw-ide-theme]{
          background:transparent!important;
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench{
          background:transparent!important;
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .part.editor,
        body[data-aw-ide-theme] .monaco-workbench .part.editor > .content,
        body[data-aw-ide-theme] .monaco-workbench .part.editor .grid-view-container,
        body[data-aw-ide-theme] .monaco-workbench .part.editor .monaco-grid-view,
        body[data-aw-ide-theme] .monaco-workbench .part.editor .monaco-grid-branch-node,
        body[data-aw-ide-theme] .monaco-workbench .part.editor .split-view-view,
        body[data-aw-ide-theme] .monaco-workbench .part.editor .editor-container,
        body[data-aw-ide-theme] .monaco-workbench .part.editor .editor-instance,
        body[data-aw-ide-theme] .monaco-workbench .part.editor .antigravity-welcome-container{
          background:transparent!important;
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .part.editor .editor-group-container:not(.empty){
          background-color:color-mix(in srgb,${edBase} ${edAlpha}%,transparent)!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .part.editor .editor-group-container.empty{
          background-color:color-mix(in srgb,${edBase} ${emptyAlpha}%,transparent)!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor-background,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .margin,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .overflow-guard,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .minimap,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .minimap-decorations-layer,
        body[data-aw-ide-theme] .monaco-workbench .monaco-diff-editor,
        body[data-aw-ide-theme] .monaco-workbench .monaco-breadcrumbs,
        body[data-aw-ide-theme] .monaco-workbench .breadcrumbs-control,
        body[data-aw-ide-theme] .monaco-workbench .gettingStartedContainer,
        body[data-aw-ide-theme] .monaco-workbench .settings-editor,
        body[data-aw-ide-theme] .monaco-workbench .keybindings-editor{
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .editor-group-container > .title,
        body[data-aw-ide-theme] .monaco-workbench .editor-group-container > .title .tabs-and-actions-container,
        body[data-aw-ide-theme] .monaco-workbench .editor-group-container > .title .tabs-container{
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .editor-group-container > .title .tabs-container > .tab{
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .editor-group-container > .title .tabs-container > .tab.active{
          background-color:color-mix(in srgb,${chromeBase} ${Math.min(45, Math.round(chromeAlpha * 0.55))}%,transparent)!important;
          ${activeTabRule}
        }
        ${chromeBgCss}
        body[data-aw-ide-theme] .monaco-workbench .part.titlebar > .titlebar-container,
        body[data-aw-ide-theme] .monaco-workbench .part.titlebar .window-controls-container,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar > .title,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar > .header-or-footer,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar > .content,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar .composite.title,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar .monaco-pane-view,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar .pane-body,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar .pane-header,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar .monaco-list,
        body[data-aw-ide-theme] .monaco-workbench .part.sidebar .monaco-list-rows,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar > .title,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar > .header-or-footer,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar > .content,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .composite.title,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .monaco-pane-view,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .pane,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .pane-body,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .pane-header,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .interactive-session,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .monaco-list,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .monaco-list-rows,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .bg-background,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .bg-sidebar-background,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .bg-editor-background,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .bg-ide-editor-background,
        body[data-aw-ide-theme] .monaco-workbench .antigravity-agent-side-panel,
        body[data-aw-ide-theme] .monaco-workbench .antigravity-agent-manager,
        body[data-aw-ide-theme] .monaco-workbench .jetski-custom-editor-pane,
        body[data-aw-ide-theme] .monaco-workbench .part.panel > .title,
        body[data-aw-ide-theme] .monaco-workbench .part.panel > .header-or-footer,
        body[data-aw-ide-theme] .monaco-workbench .part.panel > .content,
        body[data-aw-ide-theme] .monaco-workbench .part.panel .composite.title,
        body[data-aw-ide-theme] .monaco-workbench .part.panel .monaco-pane-view,
        body[data-aw-ide-theme] .monaco-workbench .part.panel .pane-body,
        body[data-aw-ide-theme] .monaco-workbench .part.panel .split-view-view,
        body[data-aw-ide-theme] .monaco-workbench .pane-body.integrated-terminal,
        body[data-aw-ide-theme] .monaco-workbench .pane-body.integrated-terminal .terminal-outer-container,
        body[data-aw-ide-theme] .monaco-workbench .terminal-editor .terminal-wrapper,
        body[data-aw-ide-theme] .monaco-workbench .terminal-wrapper,
        body[data-aw-ide-theme] .monaco-workbench .terminal,
        body[data-aw-ide-theme] .monaco-workbench .xterm,
        body[data-aw-ide-theme] .monaco-workbench .xterm-viewport,
        body[data-aw-ide-theme] .monaco-workbench .xterm-screen,
        body[data-aw-ide-theme] .monaco-workbench .xterm-scrollable-element,
        body[data-aw-ide-theme] .monaco-workbench .part.panel .monaco-list,
        body[data-aw-ide-theme] .monaco-workbench .part.panel .monaco-list-rows,
        body[data-aw-ide-theme] .monaco-workbench .part.activitybar > .content{
          background:transparent!important;
          background-color:transparent!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .bg-card,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .bg-muted,
        body[data-aw-ide-theme] .monaco-workbench .part.auxiliarybar .bg-editorWidget-background{
          background-color:color-mix(in srgb,${chromeBase} ${cardAlpha}%,transparent)!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .context-view .monaco-menu-container,
        body[data-aw-ide-theme] .monaco-workbench .context-view.monaco-menu-container,
        body[data-aw-ide-theme] .monaco-workbench .monaco-menu{
          background-color:color-mix(in srgb,${popBase} ${popAlpha}%,transparent)!important;
        }
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .sticky-widget,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .sticky-widget-lines,
        body[data-aw-ide-theme] .monaco-workbench .quick-input-widget,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .suggest-widget,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .monaco-hover,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .parameter-hints-widget,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor .find-widget,
        body[data-aw-ide-theme] .monaco-workbench .notifications-toasts .notification-toast,
        body[data-aw-ide-theme] .monaco-workbench .notifications-center,
        body[data-aw-ide-theme] .monaco-workbench .monaco-dialog-box,
        body[data-aw-ide-theme] .monaco-workbench .monaco-select-box-dropdown-container{
          background-color:color-mix(in srgb,${popBase} ${popAlpha}%,transparent)!important;
          ${popBlurRule}
        }
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor,
        body[data-aw-ide-theme] .monaco-workbench .monaco-editor *{
          text-shadow:none!important;
        }
        ${blendCss}
      `;
    }

    const ui = hostPalette(off, t);
    host.style.colorScheme = ideLight ? 'light' : 'dark';
    for (const k of ['panel', 'card', 'fg', 'muted', 'border', 'accent']) {
      host.style.setProperty('--aw-' + k, ui[k]);
    }
    try {
      const ff = getComputedStyle(workbench || document.body).fontFamily;
      if (ff) host.style.setProperty('--aw-font', ff);
    } catch {}
  }

  function apply() {
    if (!shadow) return;
    const t = current();
    const off = prefs.theme === 'off';
    appearance(t, off);
    if (canvas) canvas.hidden = off;

    shadow.querySelectorAll('[data-theme]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === prefs.theme)));
    const pause = shadow.querySelector('.pause');
    pause.textContent = prefs.paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-pressed', String(prefs.paused));
    pause.disabled = off;

    const intensityEl = shadow.querySelector('.intensity');
    const backdropEl = shadow.querySelector('.backdrop');
    const blurEl = shadow.querySelector('.blur');
    const glyphsEl = shadow.querySelector('.glyphs');
    const scaleEl = shadow.querySelector('.scale');
    const recolorEl = shadow.querySelector('.recolor');
    const calmEl = shadow.querySelector('.calm');
    const blendEl = shadow.querySelector('.blend-panels');

    intensityEl.value = String(prefs.intensity); intensityEl.disabled = off;
    backdropEl.value = String(prefs.backdrop); backdropEl.disabled = off;
    blurEl.value = String(prefs.blur); blurEl.disabled = off;
    glyphsEl.value = prefs.glyphs; glyphsEl.disabled = off;
    scaleEl.value = prefs.scale; scaleEl.disabled = off;
    recolorEl.checked = prefs.recolor; recolorEl.disabled = off;
    calmEl.checked = prefs.calm; calmEl.disabled = off;
    if (blendEl) { blendEl.checked = prefs.blendPanels; blendEl.disabled = off; }

    shadow.querySelector('.intensity-val').textContent = prefs.intensity + '%';
    shadow.querySelector('.backdrop-val').textContent = prefs.backdrop + '%';
    shadow.querySelector('.blur-val').textContent = prefs.blur + 'px';
    label();
    shadow.querySelector('.status').textContent = off
      ? 'Original IDE appearance restored'
      : `${t.name}, ${t.light ? 'light' : 'dark'} wallpaper`;

    render();
    syncLayout();
    schedule();
  }

  function resize() {
    if (!canvas || !ctx) return;
    const w = Math.max(1, window.innerWidth || document.documentElement?.clientWidth || 1200);
    const h = Math.max(1, window.innerHeight || document.documentElement?.clientHeight || 800);
    const d = Math.min(window.devicePixelRatio || 1, 1.5);
    sceneWidth = w;
    sceneHeight = h;
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  function render() {
    if (!ctx || !canvas || canvas.hidden) return;
    drawAsciiScene(
      ctx,
      sceneWidth,
      sceneHeight,
      current(),
      time,
      0.35 + 0.65 * (prefs.intensity / 100),
      calmBox,
      { glyphs: prefs.glyphs, scale: prefs.scale }
    );
  }

  function stopPreviews() {
    cancelAnimationFrame(previewRaf);
    previewRaf = 0;
  }

  function drawPreview(c, t) {
    const pctx = c.getContext?.('2d');
    if (!pctx) return;
    drawAsciiScene(pctx, c.width, c.height, t, time, 1, null, { glyphs: prefs.glyphs });
    c.dataset.previewKey = prefs.glyphs;
  }

  function previews(all = false) {
    if (!shadow || !open) return;
    if (!all) {
      if (prefs.theme === 'off') return;
      const t = current();
      const c = shadow.querySelector(`[data-theme="${t.id}"] canvas`);
      if (c && !c.parentNode.hidden) drawPreview(c, t);
      return;
    }
    stopPreviews();
    const queue = [];
    for (const t of themes) {
      const c = shadow.querySelector(`[data-theme="${t.id}"] canvas`);
      if (!c || c.parentNode.hidden || c.dataset.previewKey === prefs.glyphs) continue;
      if (t.id === prefs.theme) drawPreview(c, t);
      else queue.push([c, t]);
    }
    if (!queue.length) return;
    let idx = 0;
    const step = () => {
      previewRaf = 0;
      if (!alive || !open || document.hidden) return;
      for (let n = 0; n < 6 && idx < queue.length;) {
        const [c, t] = queue[idx++];
        if (c.parentNode.hidden || c.dataset.previewKey === prefs.glyphs) continue;
        drawPreview(c, t);
        n++;
      }
      if (idx < queue.length) previewRaf = requestAnimationFrame(step);
    };
    previewRaf = requestAnimationFrame(step);
  }

  function schedule() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = performance.now();
    if (alive && !document.hidden && prefs.theme !== 'off' && !prefs.paused) {
      raf = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    if (!alive) return;
    if (now - last >= 33) {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      time += dt;
      render();
      if (open && Math.floor(time * 5) !== lastPreview) {
        lastPreview = Math.floor(time * 5);
        previews();
      }
    }
    if (!prefs.paused && !document.hidden && prefs.theme !== 'off') {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
    }
  }

  function scheduleLayoutSync() {
    if (!layoutTimer) {
      layoutTimer = setTimeout(() => {
        layoutTimer = 0;
        if (alive) syncLayout();
      }, 150);
    }
  }

  function bindEditorObserver() {
    const ep = workbench?.querySelector?.('.part.editor') || null;
    if (!ep) {
      if (workbench && !wbBootObserver && typeof MutationObserver === 'function') {
        wbBootObserver = new MutationObserver(() => {
          if (!alive) return;
          if (workbench?.querySelector?.('.part.editor')) {
            wbBootObserver.disconnect();
            wbBootObserver = null;
            bindEditorObserver();
            syncLayout();
          }
        });
        wbBootObserver.observe(workbench, { childList: true, subtree: true });
      }
      return;
    }
    if (wbBootObserver) {
      wbBootObserver.disconnect();
      wbBootObserver = null;
    }
    if (ep === editorPart) return;
    editorPart = ep;
    editorObserver?.disconnect();
    if (typeof MutationObserver === 'function') {
      editorObserver = new MutationObserver(records => {
        if (!alive) return;
        const relevant = records.some(r => {
          if (r.type === 'attributes') return r.target?.classList?.contains?.('editor-group-container');
          for (const list of [r.addedNodes, r.removedNodes]) {
            for (const n of list || []) {
              if (n.nodeType === 1 && (n.classList?.contains?.('editor-group-container') || n.querySelector?.('.editor-group-container'))) return true;
            }
          }
          return false;
        });
        if (relevant) scheduleLayoutSync();
      });
      editorObserver.observe(editorPart, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
  }

  function mount() {
    const wb = document.querySelector('.monaco-workbench');
    if (!wb) return;
    const isNewWb = workbench !== wb;
    workbench = wb;
    if (host) host.style.visibility = 'visible';
    if (!canvas || !canvas.isConnected) {
      canvas = make('canvas', { id: 'agy-ide-ascii-scene', 'aria-hidden': 'true' });
      Object.assign(canvas.style, {
        position: 'fixed',
        inset: '0',
        width: '100vw',
        height: '100vh',
        zIndex: '-2',
        pointerEvents: 'none'
      });
      document.body.prepend(canvas);
      ctx = canvas.getContext('2d', { alpha: false });
      resize();
    }
    bindEditorObserver();
    if (isNewWb) {
      if (!hasSavedPrefs) prefs.theme = defaultThemeId();
      classObserver?.disconnect();
      if (typeof MutationObserver === 'function') {
        classObserver = new MutationObserver(() => {
          if (!alive) return;
          const pol = ideIsLight();
          if (pol !== lastPolarity) appearance(current(), prefs.theme === 'off');
        });
        classObserver.observe(workbench, { attributes: true, attributeFilter: ['class'] });
        classObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
      resizeObserver?.disconnect();
      if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(() => {
          if (!resizeRaf) {
            resizeRaf = requestAnimationFrame(() => {
              resizeRaf = 0;
              if (!alive) return;
              resize();
              syncLayout(true);
              render();
            });
          }
        });
        resizeObserver.observe(workbench);
      }
      apply();
    } else {
      syncLayout();
    }
  }

  function dispose() {
    alive = false;
    cancelAnimationFrame(raf); raf = 0;
    cancelAnimationFrame(resizeRaf); resizeRaf = 0;
    stopPreviews();
    clearTimeout(layoutTimer); layoutTimer = 0;
    observer?.disconnect();
    wbBootObserver?.disconnect();
    wbBootObserver = null;
    classObserver?.disconnect();
    editorObserver?.disconnect();
    resizeObserver?.disconnect();
    cleanups.forEach(fn => { try { fn(); } catch {} });
    cleanups.length = 0;
    delete document.body.dataset.awIdeTheme;
    delete document.body.dataset.awIdeMode;
    canvas?.remove();
    host?.remove();
    style?.remove();
    delete window.__agyIdeAsciiDispose;
    delete window.__agyIdeAsciiAPI;
    window.__agyIdeAsciiInstalled = false;
  }

  function start() {
    window.__agyIdeAsciiDispose = dispose;
    window.__agyIdeAsciiAPI = {
      getThemes: () => themes.map(t => ({ id: t.id, name: t.name, light: t.light })),
      getPrefs: () => ({ ...prefs }),
      select,
      toggle,
      dispose
    };
    loadPrefs();
    style = make('style', { id: 'agy-ide-ascii-style' });
    document.head.append(style);
    build();
    mount();

    if (typeof MutationObserver === 'function') {
      observer = new MutationObserver(() => {
        if (!alive) return;
        if (!workbench?.isConnected || !editorPart?.isConnected) {
          if (!layoutTimer) {
            layoutTimer = setTimeout(() => {
              layoutTimer = 0;
              if (alive) mount();
            }, 120);
          }
        }
      });
      observer.observe(document.body, { childList: true });
    }

    listen(window, 'resize', () => {
      resize();
      syncLayout(true);
      render();
    });
    listen(document, 'visibilitychange', () => {
      if (document.hidden) stopPreviews();
      else {
        render();
        syncLayout();
        if (open) previews(true);
      }
      schedule();
    });
    listen(window, 'storage', e => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        prefs = validate(JSON.parse(e.newValue));
        apply();
      } catch {}
    });
    listen(reduced, 'change', () => {
      if (reduced.matches) {
        prefs.paused = true;
        apply();
        save();
      }
    });
    listen(window, 'pagehide', e => {
      if (!e?.persisted) dispose();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
