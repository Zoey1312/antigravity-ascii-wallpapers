/* Usage: node manage-ide-wallpapers.cjs install|verify|status|restore|uninstall [ide-or-workbench-path] */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');
const os = require('os');

const MARKER_BEGIN = '<!-- BEGIN LOCAL ASCII WALLPAPERS IDE -->';
const MARKER_END = '<!-- END LOCAL ASCII WALLPAPERS IDE -->';
const BUNDLE_NAME = 'ascii-wallpapers-ide.bundle.js';

const isFile = p => { try { return fs.existsSync(p) && fs.statSync(p).isFile(); } catch { return false; } };
const isDir = p => { try { return fs.existsSync(p) && fs.statSync(p).isDirectory(); } catch { return false; } };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

const WORKBENCH_SUFFIXES = [
  ['Contents', 'Resources', 'app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html'],
  ['Contents', 'Resources', 'app', 'out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html'],
  ['resources', 'app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html'],
  ['resources', 'app', 'out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html'],
  ['app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html'],
  ['app', 'out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html'],
  ['out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html'],
  ['out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html'],
  ['vs', 'code', 'electron-browser', 'workbench', 'workbench.html'],
  ['vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html'],
  ['workbench.html']
];

function findWorkbenchInDir(dir) {
  for (const parts of WORKBENCH_SUFFIXES) {
    const candidate = path.join(dir, ...parts);
    if (isFile(candidate)) return candidate;
  }
  // Modern Windows VS Code stores the active build inside a commit-hash subdirectory (e.g. 8a14f0cc1b/resources/app/...).
  try {
    const subdirs = fs.readdirSync(dir, { withFileTypes: true })
      .filter(d => d.isDirectory() && /^[0-9a-f]{7,40}$/i.test(d.name))
      .map(d => {
        const full = path.join(dir, d.name);
        let mtime = 0;
        try { mtime = fs.statSync(full).mtimeMs; } catch {}
        return { full, mtime };
      })
      .sort((a, b) => b.mtime - a.mtime);
    for (const sub of subdirs) {
      for (const parts of WORKBENCH_SUFFIXES.slice(2, 4)) {
        const candidate = path.join(sub.full, ...parts);
        if (isFile(candidate)) return candidate;
      }
    }
  } catch {}
  return null;
}

function resolveWorkbench(customArg) {
  const custom = customArg || process.argv[3] || process.env.ANTIGRAVITY_IDE_PATH || process.env.VSCODE_IDE_PATH;
  if (custom) {
    const p = path.resolve(custom);
    if (isFile(p)) return p;
    if (isDir(p)) {
      const found = findWorkbenchInDir(p);
      if (found) return found;
      return path.join(p, 'resources', 'app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html');
    }
    return p;
  }

  const roots = process.platform === 'darwin'
    ? [
        '/Applications/Antigravity IDE.app',
        path.join(os.homedir(), 'Applications', 'Antigravity IDE.app')
      ]
    : process.platform === 'win32'
    ? [
        ...(process.env.LOCALAPPDATA ? [
          path.join(process.env.LOCALAPPDATA, 'Programs', 'Antigravity IDE'),
          path.join(process.env.LOCALAPPDATA, 'Programs', 'antigravity-ide')
        ] : []),
        ...(process.env.ProgramFiles ? [
          path.join(process.env.ProgramFiles, 'Antigravity IDE'),
          path.join(process.env.ProgramFiles, 'antigravity-ide')
        ] : [])
      ]
    : [
        '/usr/share/antigravity-ide',
        '/opt/antigravity-ide',
        '/opt/Antigravity IDE',
        '/usr/lib/antigravity-ide',
        path.join(os.homedir(), '.local', 'share', 'antigravity-ide')
      ];

  const candidates = [];
  for (const root of roots) {
    if (isDir(root)) {
      const found = findWorkbenchInDir(root);
      if (found) return found;
    }
    const rels = process.platform === 'darwin'
      ? [
          ['Contents', 'Resources', 'app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html'],
          ['Contents', 'Resources', 'app', 'out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html']
        ]
      : [
          ['resources', 'app', 'out', 'vs', 'code', 'electron-browser', 'workbench', 'workbench.html'],
          ['resources', 'app', 'out', 'vs', 'code', 'electron-sandbox', 'workbench', 'workbench.html']
        ];
    for (const rel of rels) candidates.push(path.join(root, ...rel));
  }
  return candidates.find(isFile) || candidates[0] || '';
}

function readIdeInfo(workbenchPath) {
  let dir = path.dirname(path.resolve(workbenchPath));
  let product = null, pkg = null, appRoot = null;
  for (let i = 0; i < 8; i++) {
    const prodPath = path.join(dir, 'product.json');
    const pkgPath = path.join(dir, 'package.json');
    if (!product && isFile(prodPath)) {
      try { product = JSON.parse(fs.readFileSync(prodPath, 'utf8')); appRoot = dir; } catch {}
    }
    if (!pkg && isFile(pkgPath)) {
      try { pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); if (!appRoot) appRoot = dir; } catch {}
    }
    if (product && pkg) break;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  const productName = String(product?.nameLong || product?.nameShort || pkg?.name || 'IDE').trim();
  const ideVersion = String(product?.ideVersion || '').trim();
  const vscodeVersion = String(product?.version || pkg?.version || '').trim();
  const version = ideVersion && vscodeVersion && ideVersion !== vscodeVersion
    ? `${ideVersion} (VS Code ${vscodeVersion})`
    : (ideVersion || vscodeVersion || 'unknown');
  return { productName, ideVersion, vscodeVersion, version, appRoot };
}

function signedMacBundle(workbenchPath) {
  if (process.platform !== 'darwin') return null;
  let dir = path.dirname(path.resolve(workbenchPath));
  for (let i = 0; i < 12; i++) {
    if (dir.endsWith('.app') && isFile(path.join(dir, 'Contents', '_CodeSignature', 'CodeResources'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function stripJsComments(source) {
  return String(source || '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}

function findUnsafeDomSinks(source) {
  const code = stripJsComments(source);
  const checks = [
    { name: 'innerHTML', rx: /\.\s*innerHTML\b/ },
    { name: 'outerHTML', rx: /\.\s*outerHTML\b/ },
    { name: 'insertAdjacentHTML', rx: /\.\s*insertAdjacentHTML\b/ },
    { name: 'document.write', rx: /\bdocument\s*\.\s*write(?:ln)?\b/ },
    { name: 'eval', rx: /\beval\s*\(/ },
    { name: 'new Function', rx: /\bnew\s+Function\s*\(/ }
  ];
  return checks.filter(c => c.rx.test(code)).map(c => c.name);
}

function buildBundle({ scenesSource, ideSource, modVersion = '0.0.0', modHash = '' }) {
  const meta = JSON.stringify({ modVersion, modHash, target: 'ide' });
  return [
    '/* ASCII Wallpapers for Antigravity IDE (generated bundle) */',
    '(() => {',
    "  'use strict';",
    `  globalThis.__AGY_IDE_WALLPAPERS_META = ${meta};`,
    scenesSource,
    ideSource,
    '})();',
    ''
  ].join('\n');
}

function compiles(source, filename = BUNDLE_NAME) {
  try {
    new vm.Script(source, { filename });
    return true;
  } catch {
    return false;
  }
}

function patchHtml(originalHtml) {
  const eol = originalHtml.includes('\r\n') ? '\r\n' : '\n';
  const snippet = [
    MARKER_BEGIN,
    `<script defer src="./${BUNDLE_NAME}"></script>`,
    MARKER_END
  ].join(eol);
  const closeIdx = originalHtml.search(/<\/html\s*>/i);
  if (closeIdx < 0) throw Error('Could not find closing </html> tag in workbench.html');
  const before = originalHtml.slice(0, closeIdx);
  const after = originalHtml.slice(closeIdx);
  const sep = before.endsWith('\n') ? '' : eol;
  return before + sep + snippet + eol + after;
}

function inspect(originalHtml, bundleSource, ideInfo = {}) {
  const errors = [], warnings = [];
  const text = String(originalHtml || '');
  if (!/<html[\s>]/i.test(text) || !/<\/html\s*>/i.test(text)) {
    errors.push('target file does not look like a valid HTML document');
  }
  if (!/workbench\.js|workbench\.desktop\.main\.css|workbench\.web/i.test(text)) {
    errors.push('target HTML does not reference VS Code / Antigravity IDE workbench assets');
  }
  if (text.includes(MARKER_BEGIN) || text.includes(BUNDLE_NAME)) {
    errors.push('this workbench.html already contains IDE wallpapers but has no matching backup; reinstall the IDE or restore the clean file first');
  }
  const cspMatch = text.match(/<meta[^>]+http-equiv=(["'])Content-Security-Policy\1[^>]+content=(["'])([\s\S]*?)\2/i);
  if (cspMatch) {
    const csp = cspMatch[3];
    const scriptDirective = csp.match(/script-src\s+([^;]+)/i);
    if (scriptDirective && !/'self'/i.test(scriptDirective[1])) {
      errors.push("Content-Security-Policy script-src does not allow 'self'");
    }
    const styleDirective = csp.match(/style-src\s+([^;]+)/i);
    if (styleDirective && !/'unsafe-inline'/i.test(styleDirective[1])) {
      warnings.push("Content-Security-Policy style-src omits 'unsafe-inline'; dynamic styles may be blocked");
    }
  }
  if (!compiles(bundleSource, BUNDLE_NAME)) {
    errors.push('the generated IDE wallpaper bundle would not compile');
  }
  const unsafeSinks = findUnsafeDomSinks(bundleSource);
  if (unsafeSinks.length) {
    errors.push('bundle contains Trusted-Types-incompatible DOM sinks: ' + unsafeSinks.join(', '));
  }
  return {
    productName: ideInfo.productName || 'IDE',
    version: ideInfo.version || 'unknown',
    errors,
    warnings
  };
}

function permissionError(p) {
  if (process.platform === 'win32') {
    return Error('Permission denied writing to ' + p + '. Run PowerShell as Administrator, or close the IDE and try again.');
  }
  return Error('Permission denied writing to ' + p + '. Run with: sudo node manage-ide-wallpapers.cjs ' + (process.argv[2] || 'install'));
}

function writeAtomic(target, data) {
  const tmp = target + '.ascii-wallpapers.tmp.' + process.pid + '.' + Date.now() + '.' + Math.random().toString(36).slice(2);
  try {
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, target);
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch {}
    if (e.code === 'EBUSY') {
      throw Error('File is currently in use: ' + target + '. Close the IDE completely and try again.');
    }
    if (['EACCES', 'EPERM'].includes(e.code)) throw permissionError(target);
    throw e;
  }
}

function readReceipt(receiptPath, backupPath) {
  if (!fs.existsSync(receiptPath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('invalid');
    return parsed;
  } catch {
    throw Error('Corrupt IDE wallpaper receipt at ' + receiptPath + '; remove it or restore from ' + backupPath);
  }
}

function removeFileIfExists(p) {
  if (!fs.existsSync(p)) return;
  try {
    fs.unlinkSync(p);
  } catch (e) {
    if (['EACCES', 'EPERM'].includes(e.code)) throw permissionError(p);
    throw e;
  }
}

function loadModSources(baseDir = __dirname) {
  const MOD_FILES = ['manage-ide-wallpapers.cjs', 'wallpaper-scenes.js', 'ascii-wallpapers-ide.js'];
  const modHash = sha(Buffer.concat(MOD_FILES.map(f => fs.readFileSync(path.join(baseDir, f)))));
  let modVersion = '0.0.0';
  try {
    modVersion = String(JSON.parse(fs.readFileSync(path.join(baseDir, 'version.json'), 'utf8'))?.version || '0.0.0').trim();
  } catch {}
  const scenesSource = fs.readFileSync(path.join(baseDir, 'wallpaper-scenes.js'), 'utf8');
  const ideSource = fs.readFileSync(path.join(baseDir, 'ascii-wallpapers-ide.js'), 'utf8');
  return { modVersion, modHash, scenesSource, ideSource };
}

function main(argv = process.argv, baseDir = __dirname) {
  let action = argv[2];
  if (action === 'uninstall') action = 'restore';
  if (!['install', 'restore', 'verify', 'status'].includes(action)) {
    throw Error('Use install, verify, status, restore, or uninstall');
  }

  const resolved = resolveWorkbench(argv[3]);
  if (!resolved || !isFile(resolved)) {
    throw Error(
      'Antigravity IDE workbench.html was not found at ' + (resolved || '(empty path)') +
      '. Pass the IDE install folder or workbench.html path as an argument, or set ANTIGRAVITY_IDE_PATH.'
    );
  }

  const realPath = process.platform === 'darwin' ? fs.realpathSync(resolved) : resolved;
  const macBundle = signedMacBundle(realPath) || signedMacBundle(resolved);
  const workbenchPath = resolved;
  const workbenchDir = path.dirname(workbenchPath);
  const bundlePath = path.join(workbenchDir, BUNDLE_NAME);
  const backupPath = workbenchPath + '.ascii-wallpapers.backup';
  const receiptPath = workbenchPath + '.ascii-wallpapers.json';
  const macInstallError = 'IDE wallpaper installation is unavailable for signed macOS .app bundles because editing bundled files invalidates macOS code signatures.';

  if (action === 'install' && macBundle) throw Error(macInstallError);

  const ideInfo = readIdeInfo(workbenchPath);
  const currentBytes = fs.readFileSync(workbenchPath);
  const currentDigest = sha(currentBytes);
  const receipt = readReceipt(receiptPath, backupPath);

  if (action === 'restore') {
    if (!receipt || !fs.existsSync(backupPath)) {
      throw Error('No IDE wallpaper backup found at ' + backupPath);
    }
    if (currentDigest === receipt.originalHtml) {
      removeFileIfExists(bundlePath);
      console.log(`Original ${ideInfo.productName} is already restored.`);
      return;
    }
    if (currentDigest !== receipt.patchedHtml) {
      removeFileIfExists(bundlePath);
      throw Error(`The IDE workbench has changed since installation (probably an IDE update, which already removed the wallpapers). Cleaned up bundle file if present; nothing to restore.`);
    }
    const backupBytes = fs.readFileSync(backupPath);
    if (sha(backupBytes) !== receipt.originalHtml) {
      throw Error('Backup checksum does not match receipt; refusing to restore.');
    }
    writeAtomic(workbenchPath, backupBytes);
    removeFileIfExists(bundlePath);
    console.log(`Original ${receipt.productName || ideInfo.productName} ${receipt.version || ''} restored. Reload or restart the IDE window to remove wallpapers.`);
    return;
  }

  let originalBytes = currentBytes;
  let state = 'not installed';
  if (receipt && currentDigest === receipt.patchedHtml) {
    if (!fs.existsSync(backupPath)) {
      throw Error('IDE wallpapers are installed in workbench.html, but the backup file is missing at ' + backupPath);
    }
    originalBytes = fs.readFileSync(backupPath);
    if (sha(originalBytes) !== receipt.originalHtml) {
      throw Error('Original backup checksum does not match receipt.');
    }
    const bundleOk = isFile(bundlePath) && (!receipt.bundle || sha(fs.readFileSync(bundlePath)) === receipt.bundle);
    state = bundleOk ? 'installed' : 'installed (bundle missing or modified)';
  } else if (receipt && currentDigest !== receipt.originalHtml) {
    state = 'removed by an IDE update';
  }

  const { modVersion, modHash, scenesSource, ideSource } = loadModSources(baseDir);
  const bundleSource = buildBundle({ scenesSource, ideSource, modVersion, modHash });
  const originalHtml = originalBytes.toString('utf8');
  const report = inspect(originalHtml, bundleSource, ideInfo);
  const label = `${report.productName} ${report.version}`;

  for (const w of report.warnings) console.warn('Note: ' + w + '.');

  if (action === 'status') {
    console.log(`${label}: IDE wallpapers ${state}${receipt ? ` (last installed for ${receipt.version} at ${receipt.installedAt})` : ''}.`);
    console.log(`Workbench: ${workbenchPath}`);
    console.log(macBundle ? macInstallError : report.errors.length ? 'Cannot be patched:\n - ' + report.errors.join('\n - ') : 'Ready to patch.');
    return;
  }

  if (report.errors.length) {
    throw Error(`Cannot patch ${label}:\n - ` + report.errors.join('\n - '));
  }

  const patchedHtml = patchHtml(originalHtml);
  const patchedBytes = Buffer.from(patchedHtml, 'utf8');
  const bundleBytes = Buffer.from(bundleSource, 'utf8');

  if (action === 'verify') {
    console.log(`${label}: workbench patch and bundle compilation verified (Trusted-Types clean). No files changed.`);
    return;
  }

  if (currentDigest === sha(patchedBytes) && isFile(bundlePath) && sha(fs.readFileSync(bundlePath)) === sha(bundleBytes)) {
    console.log(`Latest ASCII wallpapers are already installed for ${label}; checksum verified.`);
    return;
  }

  let createdBackup = false, movedOldBackup = '', wroteBundle = false, swappedHtml = false;
  const previousBundle = isFile(bundlePath) ? fs.readFileSync(bundlePath) : null;
  try {
    if (fs.existsSync(backupPath) && sha(fs.readFileSync(backupPath)) !== sha(originalBytes)) {
      const safeVer = String(receipt?.version || 'previous').replace(/[^a-zA-Z0-9._-]+/g, '_');
      const oldBackup = `${backupPath}.${safeVer}-${Date.now()}`;
      try { fs.renameSync(backupPath, oldBackup); } catch (e) {
        if (['EACCES', 'EPERM'].includes(e.code)) throw permissionError(oldBackup);
        throw e;
      }
      movedOldBackup = oldBackup;
    }
    if (!fs.existsSync(backupPath)) {
      try { fs.writeFileSync(backupPath, originalBytes, { flag: 'wx' }); } catch (e) {
        if (['EACCES', 'EPERM'].includes(e.code)) throw permissionError(backupPath);
        throw e;
      }
      createdBackup = true;
    }

    writeAtomic(bundlePath, bundleBytes);
    wroteBundle = true;

    writeAtomic(workbenchPath, patchedBytes);
    swappedHtml = true;

    const nextReceipt = {
      productName: report.productName,
      version: report.version,
      modVersion,
      modHash,
      originalHtml: sha(originalBytes),
      patchedHtml: sha(patchedBytes),
      bundle: sha(bundleBytes),
      installedAt: new Date().toISOString(),
      workbench: workbenchPath,
      bundlePath,
      backup: backupPath
    };
    writeAtomic(receiptPath, JSON.stringify(nextReceipt, null, 2));

    if (movedOldBackup) console.log('Kept the backup from the previous IDE build at ' + movedOldBackup);
    console.log(`Installed ASCII wallpapers for ${label}.`);
    console.log(`Original workbench backed up at ${backupPath}`);
    console.log('Reload or reopen the IDE window, then click Themes (or press Ctrl+Alt+W / Cmd+Option+W).');
    console.log('Note: The IDE may show a one-time "installation appears to be corrupt" notice because workbench.html was edited — you can dismiss it with "Don\'t Show Again".');
  } catch (e) {
    if (swappedHtml) { try { writeAtomic(workbenchPath, originalBytes); } catch {} }
    if (wroteBundle) {
      try {
        if (previousBundle) writeAtomic(bundlePath, previousBundle);
        else removeFileIfExists(bundlePath);
      } catch {}
    }
    if (createdBackup) { try { fs.unlinkSync(backupPath); } catch {} }
    if (movedOldBackup) { try { fs.renameSync(movedOldBackup, backupPath); } catch {} }
    throw e;
  }
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}

module.exports = {
  MARKER_BEGIN,
  MARKER_END,
  BUNDLE_NAME,
  resolveWorkbench,
  readIdeInfo,
  signedMacBundle,
  findUnsafeDomSinks,
  buildBundle,
  patchHtml,
  inspect,
  writeAtomic,
  permissionError,
  main
};
