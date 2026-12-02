'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const repoRoot = path.resolve(__dirname, '..');
const ide = require(path.join(repoRoot, 'manage-ide-wallpapers.cjs'));

const SAMPLE_WORKBENCH_HTML = `<!-- Copyright (C) Microsoft Corporation. All rights reserved. -->
<!DOCTYPE html>
<html>
<head>
\t<meta charset="utf-8" />
\t<meta http-equiv="Content-Security-Policy" content="
\t\tdefault-src 'none';
\t\tscript-src 'self' 'unsafe-eval' blob:;
\t\tstyle-src 'self' 'unsafe-inline';
\t\trequire-trusted-types-for 'script';
\t" />
\t<link rel="stylesheet" href="../../../workbench/workbench.desktop.main.css">
</head>
<body aria-label="">
</body>
<script src="./workbench.js" type="module"></script>
</html>`;

function sha(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function makeTempIde({
  layout = 'standard',
  html = SAMPLE_WORKBENCH_HTML,
  product = { nameLong: 'Antigravity IDE', ideVersion: '2.9.0', version: '1.107.0' },
  commitDir = null
} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ide-wallpapers-test-'));
  let appDir;
  if (layout === 'macos') {
    appDir = path.join(root, 'Antigravity IDE.app', 'Contents', 'Resources', 'app');
  } else if (layout === 'commit' && commitDir) {
    appDir = path.join(root, commitDir, 'resources', 'app');
  } else {
    appDir = path.join(root, 'resources', 'app');
  }
  const wbDir = path.join(appDir, 'out', 'vs', 'code', layout === 'sandbox' ? 'electron-sandbox' : 'electron-browser', 'workbench');
  fs.mkdirSync(wbDir, { recursive: true });
  const wbPath = path.join(wbDir, 'workbench.html');
  fs.writeFileSync(wbPath, html, 'utf8');
  if (product) {
    fs.writeFileSync(path.join(appDir, 'product.json'), JSON.stringify(product, null, 2), 'utf8');
  }
  fs.writeFileSync(path.join(appDir, 'package.json'), JSON.stringify({ name: product?.nameLong || 'IDE', version: product?.version || '1.107.0' }, null, 2), 'utf8');
  return { root, appDir, wbDir, wbPath };
}

function captureLogs(fn) {
  const logs = [], warns = [];
  const origLog = console.log, origWarn = console.warn;
  console.log = (...a) => logs.push(a.join(' '));
  console.warn = (...a) => warns.push(a.join(' '));
  try {
    fn();
  } finally {
    console.log = origLog;
    console.warn = origWarn;
  }
  return { logs, warns };
}

test('resolveWorkbench resolves direct file, IDE root, resources/app, macOS .app, sandbox, and commit-hash layouts', () => {
  const std = makeTempIde({ layout: 'standard' });
  const mac = makeTempIde({ layout: 'macos' });
  const sb = makeTempIde({ layout: 'sandbox' });
  const vsRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-ide-commit-test-'));
  try {
    assert.equal(ide.resolveWorkbench(std.wbPath), std.wbPath);
    assert.equal(ide.resolveWorkbench(std.root), std.wbPath);
    assert.equal(ide.resolveWorkbench(std.appDir), std.wbPath);
    assert.equal(ide.resolveWorkbench(path.join(mac.root, 'Antigravity IDE.app')), mac.wbPath);
    assert.equal(ide.resolveWorkbench(sb.root), sb.wbPath);

    // Two commit-hash dirs: ensure newest mtime wins
    const olderDir = path.join(vsRoot, '69047191fc');
    const newerDir = path.join(vsRoot, '8a14f0cc1b');
    const olderWb = path.join(olderDir, 'resources', 'app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html');
    const newerWb = path.join(newerDir, 'resources', 'app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html');
    fs.mkdirSync(path.dirname(olderWb), { recursive: true });
    fs.mkdirSync(path.dirname(newerWb), { recursive: true });
    fs.writeFileSync(olderWb, SAMPLE_WORKBENCH_HTML);
    fs.writeFileSync(newerWb, SAMPLE_WORKBENCH_HTML);
    const tOld = new Date(Date.now() - 60000);
    const tNew = new Date();
    fs.utimesSync(olderDir, tOld, tOld);
    fs.utimesSync(newerDir, tNew, tNew);
    assert.equal(ide.resolveWorkbench(vsRoot), newerWb);
  } finally {
    fs.rmSync(std.root, { recursive: true, force: true });
    fs.rmSync(mac.root, { recursive: true, force: true });
    fs.rmSync(sb.root, { recursive: true, force: true });
    fs.rmSync(vsRoot, { recursive: true, force: true });
  }
});

test('readIdeInfo extracts Antigravity IDE and VS Code metadata', () => {
  const agy = makeTempIde({ product: { nameLong: 'Antigravity IDE', ideVersion: '2.9.0', version: '1.107.0' } });
  const vsc = makeTempIde({ product: { nameLong: 'Visual Studio Code', version: '1.107.0' } });
  try {
    const info1 = ide.readIdeInfo(agy.wbPath);
    assert.equal(info1.productName, 'Antigravity IDE');
    assert.equal(info1.version, '2.9.0 (VS Code 1.107.0)');

    const info2 = ide.readIdeInfo(vsc.wbPath);
    assert.equal(info2.productName, 'Visual Studio Code');
    assert.equal(info2.version, '1.107.0');
  } finally {
    fs.rmSync(agy.root, { recursive: true, force: true });
    fs.rmSync(vsc.root, { recursive: true, force: true });
  }
});

test('buildBundle, findUnsafeDomSinks, inspect, and patchHtml enforce safety & Trusted Types', () => {
  const scenesSource = fs.readFileSync(path.join(repoRoot, 'wallpaper-scenes.js'), 'utf8');
  const ideSource = fs.readFileSync(path.join(repoRoot, 'ascii-wallpapers-ide.js'), 'utf8');
  const bundle = ide.buildBundle({ scenesSource, ideSource, modVersion: '1.0.0', modHash: 'abc' });

  assert.deepEqual(ide.findUnsafeDomSinks(bundle), []);
  assert.deepEqual(ide.findUnsafeDomSinks('/* innerHTML eval( */ const x = 1;'), []);
  assert.deepEqual(ide.findUnsafeDomSinks('el.innerHTML = "<b>hi</b>"; eval("1");'), ['innerHTML', 'eval']);

  const ok = ide.inspect(SAMPLE_WORKBENCH_HTML, bundle, { productName: 'Antigravity IDE', version: '2.9.0' });
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.warnings, []);

  // Reject non-workbench HTML
  const bad1 = ide.inspect('<html><body>hello</body></html>', bundle);
  assert.ok(bad1.errors.some(e => e.includes('workbench assets')));

  // Reject CSP without 'self'
  const badCspHtml = SAMPLE_WORKBENCH_HTML.replace("script-src 'self' 'unsafe-eval' blob:;", "script-src 'none';");
  const bad2 = ide.inspect(badCspHtml, bundle);
  assert.ok(bad2.errors.some(e => e.includes("script-src does not allow 'self'")));

  // Reject syntax error in bundle
  const bad3 = ide.inspect(SAMPLE_WORKBENCH_HTML, 'function broken( {');
  assert.ok(bad3.errors.some(e => e.includes('would not compile')));

  // Reject Trusted Types violation in bundle
  const bad4 = ide.inspect(SAMPLE_WORKBENCH_HTML, 'document.body.innerHTML = "x";');
  assert.ok(bad4.errors.some(e => e.includes('Trusted-Types-incompatible')));

  // patchHtml preserves script ordering & CRLF
  const crlfHtml = SAMPLE_WORKBENCH_HTML.replace(/\n/g, '\r\n');
  const patched = ide.patchHtml(crlfHtml);
  assert.ok(patched.includes('\r\n' + ide.MARKER_BEGIN + '\r\n'));
  assert.ok(patched.indexOf('./workbench.js') < patched.indexOf(ide.BUNDLE_NAME));
  assert.ok(patched.indexOf(ide.BUNDLE_NAME) < patched.indexOf('</html>'));

  // Reject already-patched HTML without backup
  const bad5 = ide.inspect(patched, bundle);
  assert.ok(bad5.errors.some(e => e.includes('already contains IDE wallpapers')));
});

test('full install, status, verify, idempotency, IDE update backup rotation, and uninstall lifecycle', () => {
  const env = makeTempIde();
  const backupPath = env.wbPath + '.ascii-wallpapers.backup';
  const receiptPath = env.wbPath + '.ascii-wallpapers.json';
  const bundlePath = path.join(env.wbDir, ide.BUNDLE_NAME);
  const originalBytes = fs.readFileSync(env.wbPath);

  try {
    // 1. Initial status
    const st0 = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'status', env.root], repoRoot));
    assert.ok(st0.logs.some(l => l.includes('not installed')));
    assert.ok(st0.logs.some(l => l.includes('Ready to patch.')));

    // 2. Verify changes nothing
    const ver = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'verify', env.root], repoRoot));
    assert.ok(ver.logs.some(l => l.includes('Trusted-Types clean')));
    assert.equal(fs.existsSync(backupPath), false);
    assert.equal(fs.existsSync(bundlePath), false);

    // 3. Install
    const inst = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'install', env.root], repoRoot));
    assert.ok(inst.logs.some(l => l.includes('Installed ASCII wallpapers for Antigravity IDE')));
    assert.equal(fs.existsSync(backupPath), true);
    assert.equal(fs.existsSync(bundlePath), true);
    assert.equal(fs.existsSync(receiptPath), true);
    assert.deepEqual(fs.readFileSync(backupPath), originalBytes);

    const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
    assert.equal(receipt.originalHtml, sha(originalBytes));
    assert.equal(receipt.patchedHtml, sha(fs.readFileSync(env.wbPath)));
    assert.equal(receipt.bundle, sha(fs.readFileSync(bundlePath)));

    // 4. Status reports installed
    const st1 = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'status', env.root], repoRoot));
    assert.ok(st1.logs.some(l => l.includes('IDE wallpapers installed')));

    // 5. Idempotent re-install
    const inst2 = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'install', env.root], repoRoot));
    assert.ok(inst2.logs.some(l => l.includes('already installed')));

    // 6. Simulate IDE update replacing workbench.html with a new build
    const updatedHtml = SAMPLE_WORKBENCH_HTML.replace('aria-label=""', 'aria-label="updated-2.10"');
    fs.writeFileSync(env.wbPath, updatedHtml, 'utf8');
    const stUpd = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'status', env.root], repoRoot));
    assert.ok(stUpd.logs.some(l => l.includes('removed by an IDE update')));

    // Re-install after IDE update preserves previous backup and backs up new workbench
    const instUpd = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'install', env.root], repoRoot));
    assert.ok(instUpd.logs.some(l => l.includes('Kept the backup from the previous IDE build')));
    assert.equal(fs.readFileSync(backupPath, 'utf8'), updatedHtml);
    const rotatedBackups = fs.readdirSync(env.wbDir).filter(f => f.startsWith('workbench.html.ascii-wallpapers.backup.'));
    assert.equal(rotatedBackups.length, 1);

    // 7. Tampered backup refuses restore
    fs.writeFileSync(backupPath, 'corrupted', 'utf8');
    assert.throws(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'uninstall', env.root], repoRoot), /checksum does not match/i);
    fs.writeFileSync(backupPath, updatedHtml, 'utf8');

    // 8. Uninstall / restore cleanly restores original HTML and deletes bundle
    const rest = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'uninstall', env.root], repoRoot));
    assert.ok(rest.logs.some(l => l.includes('restored')));
    assert.equal(fs.readFileSync(env.wbPath, 'utf8'), updatedHtml);
    assert.equal(fs.existsSync(bundlePath), false);

    // 9. Second restore is clean no-op
    const rest2 = captureLogs(() => ide.main(['node', 'manage-ide-wallpapers.cjs', 'restore', env.root], repoRoot));
    assert.ok(rest2.logs.some(l => l.includes('already restored')));
  } finally {
    fs.rmSync(env.root, { recursive: true, force: true });
  }
});

test('generated IDE bundle boots, renders all 50 scenes, handles Trusted Types & polarity, and disposes cleanly', async () => {
  const scenesSource = fs.readFileSync(path.join(repoRoot, 'wallpaper-scenes.js'), 'utf8');
  const ideSource = fs.readFileSync(path.join(repoRoot, 'ascii-wallpapers-ide.js'), 'utf8');
  const bundle = ide.buildBundle({ scenesSource, ideSource, modVersion: '1.0.0', modHash: 'test' });

  // Build a minimal DOM + Canvas mock that THROWS on Trusted Types violations!
  function makeMockEnv(initialThemeClass = 'vs-dark') {
    const store = new Map();
    const listeners = new Map();
    const mutationObservers = [];

    function makeStyleObj() {
      const props = new Map();
      return new Proxy({
        setProperty(k, v) { props.set(k, String(v)); },
        getPropertyValue(k) { return props.get(k) || ''; }
      }, {
        set(target, prop, val) { target[prop] = val; props.set(String(prop), String(val)); return true; },
        get(target, prop) { return prop in target ? target[prop] : props.get(String(prop)) || ''; }
      });
    }

    function makeClassList(el) {
      const set = new Set();
      return {
        add(...cs) { cs.forEach(c => c && set.add(c)); el._syncClass(set); },
        remove(...cs) { cs.forEach(c => set.delete(c)); el._syncClass(set); },
        toggle(c, force) { const on = force === undefined ? !set.has(c) : !!force; if (on) set.add(c); else set.delete(c); el._syncClass(set); return on; },
        contains(c) { return set.has(c); },
        _set: set
      };
    }

    function makeCtx(canvas) {
      const grad = { addColorStop() {} };
      return {
        canvas,
        globalAlpha: 1,
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: '',
        textBaseline: '',
        _draws: 0,
        save() {},
        restore() {},
        scale() {},
        setTransform() {},
        getTransform() { return { a: 1 }; },
        createLinearGradient() { return grad; },
        createRadialGradient() { return grad; },
        fillRect() { this._draws++; },
        clearRect() {},
        beginPath() {},
        closePath() {},
        moveTo() {},
        lineTo() {},
        arc() {},
        ellipse() {},
        rect() {},
        quadraticCurveTo() {},
        bezierCurveTo() {},
        fill() { this._draws++; },
        stroke() {},
        fillText() {},
        drawImage() { this._draws++; }
      };
    }

    function matchesSimple(el, sel) {
      sel = sel.trim();
      if (!sel) return false;
      if (sel.includes(':not(')) {
        const m = sel.match(/^(.*):not\(([^)]+)\)(.*)$/);
        if (m) return matchesSimple(el, m[1] + m[3]) && !matchesSimple(el, m[2]);
      }
      const attrMatch = sel.match(/\[([^\]=]+)(?:="([^"]*)")?\]/);
      if (attrMatch) {
        const [, k, v] = attrMatch;
        if (v === undefined) {
          if (k === 'hidden' && !el.hidden && !el.attrs.has('hidden')) return false;
          if (k !== 'hidden' && !el.attrs.has(k)) return false;
        } else {
          if (el.getAttribute(k) !== v) return false;
        }
        const rest = sel.replace(attrMatch[0], '').trim();
        return rest ? matchesSimple(el, rest) : true;
      }
      if (sel.startsWith('#')) return el.id === sel.slice(1);
      if (sel.startsWith('.')) return sel.slice(1).split('.').every(c => el.classList.contains(c));
      if (sel.includes('.')) {
        const [tag, ...cls] = sel.split('.');
        return (!tag || el.tagName === tag.toUpperCase()) && cls.every(c => el.classList.contains(c));
      }
      return el.tagName === sel.toUpperCase();
    }

    function matchesSelector(el, selector) {
      for (const branch of selector.split(',')) {
        const tokens = branch.trim().split(/\s+/);
        if (!matchesSimple(el, tokens[tokens.length - 1])) continue;
        let cur = el.parentNode, ok = true;
        for (let i = tokens.length - 2; i >= 0; i--) {
          let found = false;
          while (cur) {
            if (matchesSimple(cur, tokens[i])) { found = true; cur = cur.parentNode; break; }
            cur = cur.parentNode;
          }
          if (!found) { ok = false; break; }
        }
        if (ok) return true;
      }
      return false;
    }

    function makeElement(tag) {
      const el = {
        nodeType: 1,
        tagName: tag.toUpperCase(),
        attrs: new Map(),
        children: [],
        parentNode: null,
        style: makeStyleObj(),
        dataset: {},
        textContent: '',
        value: '',
        checked: false,
        disabled: false,
        hidden: false,
        width: 160,
        height: 100,
        _rect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 },
        _listeners: new Map(),
        _ctx: null,
        get isConnected() {
          let p = this;
          while (p) { if (p === document.documentElement || p === document.body || p === document.head) return true; p = p.parentNode; }
          return false;
        },
        _syncClass(set) { this.attrs.set('class', [...set].join(' ')); },
        get id() { return this.attrs.get('id') || ''; },
        set id(v) { this.attrs.set('id', String(v)); },
        setAttribute(k, v) {
          this.attrs.set(k, String(v));
          if (k === 'class') { this.classList._set.clear(); String(v).split(/\s+/).filter(Boolean).forEach(c => this.classList._set.add(c)); }
          if (k === 'hidden') this.hidden = true;
          if (k.startsWith('data-')) {
            const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
            this.dataset[camel] = String(v);
          }
          if (k === 'width') this.width = Number(v);
          if (k === 'height') this.height = Number(v);
        },
        getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; },
        removeAttribute(k) { this.attrs.delete(k); if (k === 'hidden') this.hidden = false; },
        append(...nodes) {
          for (const n of nodes) {
            if (n && typeof n === 'object') {
              if (n.parentNode) n.remove();
              n.parentNode = this;
              this.children.push(n);
            }
          }
        },
        prepend(...nodes) {
          for (let i = nodes.length - 1; i >= 0; i--) {
            const n = nodes[i];
            if (n && typeof n === 'object') {
              if (n.parentNode) n.remove();
              n.parentNode = this;
              this.children.unshift(n);
            }
          }
        },
        remove() {
          if (!this.parentNode) return;
          const idx = this.parentNode.children.indexOf(this);
          if (idx >= 0) this.parentNode.children.splice(idx, 1);
          this.parentNode = null;
        },
        attachShadow() {
          const sr = makeElement('#shadow-root');
          sr.host = this;
          this.shadowRoot = sr;
          return sr;
        },
        addEventListener(type, fn) {
          if (!this._listeners.has(type)) this._listeners.set(type, new Set());
          this._listeners.get(type).add(fn);
        },
        removeEventListener(type, fn) { this._listeners.get(type)?.delete(fn); },
        dispatch(type, ev = {}) {
          ev.target = ev.target || this;
          ev.preventDefault = ev.preventDefault || (() => {});
          ev.stopPropagation = ev.stopPropagation || (() => {});
          for (const fn of this._listeners.get(type) || []) fn(ev);
        },
        closest(sel) {
          let cur = this;
          while (cur && cur.nodeType === 1) { if (matchesSelector(cur, sel)) return cur; cur = cur.parentNode; }
          return null;
        },
        contains(node) {
          let cur = node;
          while (cur) { if (cur === this) return true; cur = cur.parentNode; }
          return false;
        },
        querySelectorAll(sel) {
          const out = [];
          const walk = n => {
            for (const c of n.children || []) {
              if (matchesSelector(c, sel)) out.push(c);
              walk(c);
            }
          };
          walk(this);
          return out;
        },
        querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
        getBoundingClientRect() { return this._rect; },
        getContext() { if (!this._ctx) this._ctx = makeCtx(this); return this._ctx; },
        focus() {},
        scrollIntoView() {}
      };
      el.classList = makeClassList(el);
      // Enforce Trusted Types strictly: ANY attempt to use HTML string sinks throws!
      for (const sink of ['innerHTML', 'outerHTML']) {
        Object.defineProperty(el, sink, {
          get() { return ''; },
          set() { throw new TypeError(`TrustedHTML required: blocked ${sink} assignment`); }
        });
      }
      el.insertAdjacentHTML = () => { throw new TypeError('TrustedHTML required: blocked insertAdjacentHTML'); };
      return el;
    }

    const htmlEl = makeElement('html');
    const head = makeElement('head');
    const body = makeElement('body');
    htmlEl.append(head, body);

    const document = {
      readyState: 'complete',
      hidden: false,
      documentElement: htmlEl,
      head,
      body,
      createElement: tag => makeElement(tag),
      createElementNS: (_ns, tag) => makeElement(tag),
      querySelector: sel => htmlEl.querySelector(sel),
      querySelectorAll: sel => htmlEl.querySelectorAll(sel),
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
      write() { throw new TypeError('TrustedHTML required: blocked document.write'); }
    };

    const windowObj = {
      document,
      innerWidth: 1440,
      innerHeight: 900,
      devicePixelRatio: 1,
      navigator: { platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0)' },
      localStorage: {
        getItem: k => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k)
      },
      performance: { now: () => 1000 },
      matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      getComputedStyle: () => ({ fontFamily: 'Segoe UI', getPropertyValue: () => '' }),
      requestAnimationFrame: () => 1,
      cancelAnimationFrame() {},
      setTimeout,
      clearTimeout,
      addEventListener(type, fn) {
        if (!listeners.has('win:' + type)) listeners.set('win:' + type, new Set());
        listeners.get('win:' + type).add(fn);
      },
      removeEventListener(type, fn) { listeners.get('win:' + type)?.delete(fn); },
      MutationObserver: class {
        constructor(cb) { this.cb = cb; this.target = null; mutationObservers.push(this); }
        observe(target) { this.target = target; }
        disconnect() { this.target = null; }
      },
      ResizeObserver: class {
        observe() {}
        disconnect() {}
      }
    };
    windowObj.window = windowObj;
    windowObj.self = windowObj;
    windowObj.top = windowObj;
    windowObj.globalThis = windowObj;

    // Build mock .monaco-workbench
    const wb = makeElement('div');
    wb.setAttribute('class', 'monaco-workbench ' + initialThemeClass);
    const titlebar = makeElement('div');
    titlebar.setAttribute('class', 'part titlebar');
    titlebar._rect = { left: 0, top: 0, right: 1440, bottom: 35, width: 1440, height: 35 };
    const tbCenter = makeElement('div');
    tbCenter.setAttribute('class', 'titlebar-center');
    tbCenter._rect = { left: 500, top: 6, right: 900, bottom: 28, width: 400, height: 22 };
    const tbRight = makeElement('div');
    tbRight.setAttribute('class', 'titlebar-right');
    tbRight._rect = { left: 1260, top: 0, right: 1440, bottom: 35, width: 180, height: 35 };
    titlebar.append(tbCenter, tbRight);

    const editorPart = makeElement('div');
    editorPart.setAttribute('class', 'part editor');
    const group = makeElement('div');
    group.setAttribute('class', 'editor-group-container');
    group._rect = { left: 280, top: 35, right: 1150, bottom: 700, width: 870, height: 665 };
    editorPart.append(group);

    const statusbar = makeElement('div');
    statusbar.setAttribute('class', 'part statusbar');
    statusbar._rect = { left: 0, top: 878, right: 1440, bottom: 900, width: 1440, height: 22 };
    wb.append(titlebar, editorPart, statusbar);

    return { windowObj, document, body, wb, group, store, listeners, mutationObservers };
  }

  // Test 1: Dark IDE async mount (body empty at load, .monaco-workbench arrives after)
  const darkEnv = makeMockEnv('vs-dark');
  vm.runInNewContext(bundle, darkEnv.windowObj, { filename: ide.BUNDLE_NAME });

  assert.equal(darkEnv.windowObj.__agyIdeAsciiInstalled, true);
  assert.ok(darkEnv.windowObj.__agyIdeAsciiAPI);
  // Before workbench mounts, controls stay hidden
  const controls = darkEnv.document.querySelector('#agy-ide-ascii-controls');
  assert.equal(controls.style.visibility, 'hidden');

  // Now simulate VS Code appending .monaco-workbench asynchronously
  darkEnv.body.append(darkEnv.wb);
  for (const mo of darkEnv.mutationObservers) {
    if (mo.target === darkEnv.body) mo.cb([{ type: 'childList', addedNodes: [darkEnv.wb] }]);
  }
  await new Promise(r => setTimeout(r, 170));
  assert.equal(controls.style.visibility, 'visible');
  assert.equal(darkEnv.windowObj.__agyIdeAsciiAPI.getPrefs().theme, 'aurora');
  assert.equal(darkEnv.body.dataset.awIdeTheme, 'aurora');
  assert.equal(darkEnv.body.dataset.awIdeMode, 'dark');

  // Cross-window storage sync updates active theme immediately
  for (const fn of darkEnv.listeners.get('win:storage') || []) {
    fn({ key: 'agyIdeAsciiWallpaperPreferences.v1', newValue: JSON.stringify({ theme: 'catnap', backdrop: 50, blur: 10, glyphs: 'braille', scale: 'fine' }) });
  }
  assert.equal(darkEnv.windowObj.__agyIdeAsciiAPI.getPrefs().theme, 'catnap');
  assert.equal(darkEnv.windowObj.__agyIdeAsciiAPI.getPrefs().glyphs, 'braille');
  assert.equal(darkEnv.windowObj.__agyIdeAsciiAPI.getPrefs().backdrop, 50);

  // Light IDE sync mount directly:
  const lightEnv = makeMockEnv('vs');
  lightEnv.body.append(lightEnv.wb);
  vm.runInNewContext(bundle, lightEnv.windowObj, { filename: ide.BUNDLE_NAME });
  assert.equal(lightEnv.windowObj.__agyIdeAsciiAPI.getPrefs().theme, 'clouds');
  assert.equal(lightEnv.body.dataset.awIdeTheme, 'clouds');
  assert.equal(lightEnv.body.dataset.awIdeMode, 'light');

  const canvas = lightEnv.document.querySelector('#agy-ide-ascii-scene');
  assert.ok(canvas, 'canvas must be mounted');
  assert.equal(canvas.style.zIndex, '-2', 'canvas must stay behind ::before blur layers and workbench');
  assert.ok(canvas._ctx._draws > 0, 'canvas must have rendered initial frame');

  // Verify backdrop-filter is NEVER placed directly on .part.* containers (which would clip fixed context-view menus)
  const initialCss = lightEnv.document.querySelector('#agy-ide-ascii-style').textContent;
  assert.ok(initialCss.includes('.part.sidebar::before'), 'blur must live on ::before pseudo-element');
  const partBlocks = [...initialCss.matchAll(/\.part\.(?:sidebar|titlebar|activitybar|auxiliarybar|panel|statusbar)\s*\{([^}]*)\}/g)];
  for (const [, block] of partBlocks) {
    assert.ok(!/backdrop-filter/i.test(block), '.part.* container itself must not have backdrop-filter');
  }
  assert.ok(!/\.monaco-workbench\s*\{[^}]*z-index\s*:/i.test(initialCss), '.monaco-workbench must not trap body portals in a stacking context');
  assert.ok(initialCss.includes('mix-blend-mode:multiply'), 'light IDE must blend terminal/minimap/webview with multiply');
  assert.ok(darkEnv.document.querySelector('#agy-ide-ascii-style').textContent.includes('mix-blend-mode:lighten'), 'dark IDE must blend terminal/minimap/webview with lighten');

  // Toggling blendPanels off removes mix-blend-mode and restores iframe isolation
  const blendToggle = lightEnv.document.querySelector('#agy-ide-ascii-controls').shadowRoot.querySelector('.blend-panels');
  blendToggle.checked = false;
  blendToggle.dispatch('change');
  const unblendedCss = lightEnv.document.querySelector('#agy-ide-ascii-style').textContent;
  assert.ok(!unblendedCss.includes('mix-blend-mode:'), 'disabling blendPanels must remove mix-blend-mode');
  assert.ok(unblendedCss.includes('isolation:isolate'), 'disabling blendPanels must restore iframe isolation');
  blendToggle.checked = true;
  blendToggle.dispatch('change');

  // Render ALL 50 themes cleanly!
  const allThemes = lightEnv.windowObj.__agyIdeAsciiAPI.getThemes();
  assert.equal(allThemes.length, 50);
  for (const t of allThemes) {
    lightEnv.windowObj.__agyIdeAsciiAPI.select(t.id);
    assert.equal(lightEnv.body.dataset.awIdeTheme, t.id);
  }

  // Test titlebar dock vs native-titlebar bottom fallback dock
  const shadow = lightEnv.document.querySelector('#agy-ide-ascii-controls').shadowRoot;
  const trigger = shadow.querySelector('.trigger');
  assert.equal(trigger.getAttribute('data-dock'), null, 'should dock in custom titlebar when space permits');
  lightEnv.wb.querySelector('.part.titlebar')._rect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  for (const fn of lightEnv.listeners.get('win:resize') || []) fn();
  assert.equal(trigger.getAttribute('data-dock'), 'bottom', 'should dock as bottom pill when titlebar is native/hidden');

  // Polarity mismatch hint: dark theme 'aurora' on light IDE shows protective hint
  lightEnv.windowObj.__agyIdeAsciiAPI.select('aurora');
  const hint = shadow.querySelector('.hint');
  assert.equal(hint.hidden, false);
  assert.ok(hint.textContent.includes('Dark wallpaper'));
  // Style must keep var(--vscode-editor-background) for readability protection on mismatch
  const styleTag = lightEnv.document.querySelector('#agy-ide-ascii-style');
  assert.ok(styleTag.textContent.includes('var(--vscode-editor-background,#ffffff)'));

  // Matching theme ('clouds' on light IDE) hides hint and tints with scene palette
  lightEnv.windowObj.__agyIdeAsciiAPI.select('clouds');
  assert.equal(hint.hidden, true);
  assert.ok(styleTag.textContent.includes('#f1faff'));

  // Toggle picker open & test search + Light/Dark filter + Escape close
  const panel = shadow.querySelector('.panel');
  assert.equal(panel.hidden, true);
  for (const fn of lightEnv.listeners.get('keydown') || []) {
    fn({ ctrlKey: true, altKey: true, code: 'KeyW', preventDefault() {}, stopPropagation() {} });
  }
  assert.equal(panel.hidden, false);
  const searchInput = shadow.querySelector('.search');
  searchInput.value = 'sakura';
  searchInput.dispatch('input');
  const visibleChoices = shadow.querySelectorAll('.choice:not([hidden])');
  assert.equal(visibleChoices.length, 1);
  assert.equal(visibleChoices[0].dataset.theme, 'sakura');
  for (const fn of lightEnv.listeners.get('keydown') || []) {
    fn({ key: 'Escape', preventDefault() {}, stopPropagation() {} });
  }
  assert.equal(panel.hidden, true);

  // Turning off restores stock appearance
  lightEnv.windowObj.__agyIdeAsciiAPI.select('off');
  assert.equal(lightEnv.body.dataset.awIdeTheme, undefined);
  assert.equal(styleTag.textContent, '');
  assert.equal(canvas.hidden, true);

  // Dispose cleans everything up
  lightEnv.windowObj.__agyIdeAsciiDispose();
  assert.equal(lightEnv.windowObj.__agyIdeAsciiInstalled, false);
  assert.equal(lightEnv.document.querySelector('#agy-ide-ascii-scene'), null);
  assert.equal(lightEnv.document.querySelector('#agy-ide-ascii-controls'), null);
  assert.equal(lightEnv.document.querySelector('#agy-ide-ascii-style'), null);

  // Clean up darkEnv cleanly
  darkEnv.windowObj.__agyIdeAsciiDispose();
  assert.equal(darkEnv.windowObj.__agyIdeAsciiInstalled, false);
});
