/**
 * Unified Game Extraction & Browser-Runner Generator
 *
 * Automatically unpacks uploaded archives or standalone files into /uploads/games/<slug>/
 * with Zip-Slip path traversal checks, and creates in-browser HTML5 runner pages when needed:
 *  - HTML5 / WebGL / Unity WebGL ZIPs or .html -> serve entry HTML directly in iframe
 *  - Java (.jar) packages                       -> CheerpJ 4.2 WebAssembly JVM runner
 *  - Python (.py) packages                      -> Pyodide v0.26.4 WebAssembly runner + VFS
 *  - 3D Wavefront (.obj / .mtl) packages        -> Three.js interactive 3D viewer
 *  - External web URLs                          -> direct iframe entry URL
 *  - Unsupported native desktop binaries (.exe) -> marked 'unsupported' (never exposed as download)
 */

const fs = require('fs');
const path = require('path');
const unzipper = require('unzipper');

const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');
const GAMES_DIR = path.resolve(UPLOADS_DIR, 'games');

if (!fs.existsSync(GAMES_DIR)) {
  fs.mkdirSync(GAMES_DIR, { recursive: true });
}

const RUNNER_FILENAME = 'endgame-runner.html';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const slugifyTitle = (title) =>
  (title || 'game')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'game';

/** Recursively collects relative POSIX paths inside a root directory (ignoring __MACOSX). */
function listRelativeFiles(rootDir) {
  const results = [];
  const queue = [{ abs: rootDir, rel: '' }];

  while (queue.length > 0) {
    const { abs, rel } = queue.shift();
    let entries = [];
    try {
      entries = fs.readdirSync(abs, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.name === '__MACOSX' || entry.name === '.DS_Store') continue;
      const entryRel = rel ? `${rel}/${entry.name}` : entry.name;
      const entryAbs = path.join(abs, entry.name);
      if (entry.isDirectory()) {
        queue.push({ abs: entryAbs, rel: entryRel });
      } else if (entry.isFile()) {
        results.push(entryRel);
      }
    }
  }
  return results;
}

/**
 * Safely extracts a .zip archive into targetDir using explicit Zip-Slip containment validation.
 */
async function extractZipSafely(zipPath, targetDir) {
  const resolvedRoot = path.resolve(targetDir);
  if (fs.existsSync(resolvedRoot)) {
    fs.rmSync(resolvedRoot, { recursive: true, force: true });
  }
  fs.mkdirSync(resolvedRoot, { recursive: true });
  const rootWithSep = resolvedRoot.endsWith(path.sep) ? resolvedRoot : resolvedRoot + path.sep;

  const directory = await unzipper.Open.file(zipPath);
  for (const entry of directory.files) {
    const cleanRel = (entry.path || '').replace(/\\/g, '/');
    if (!cleanRel || cleanRel.startsWith('__MACOSX/') || path.isAbsolute(cleanRel)) {
      continue;
    }

    const outPath = path.resolve(resolvedRoot, cleanRel);
    if (!outPath.startsWith(rootWithSep) && outPath !== resolvedRoot) {
      throw new Error(`Unsafe zip entry path detected: ${entry.path}`);
    }

    if (entry.type === 'Directory' || cleanRel.endsWith('/')) {
      fs.mkdirSync(outPath, { recursive: true });
      continue;
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    await new Promise((resolve, reject) => {
      entry
        .stream()
        .pipe(fs.createWriteStream(outPath))
        .on('finish', resolve)
        .on('error', reject);
    });
  }
}

/** Generates a CheerpJ 4.2 WebAssembly runner page for .jar games. */
function buildJavaRunnerHtml(title, jarWebPath) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — ENDGAME Java Arena</title>
  <script src="https://cjrtnc.leaningtech.com/4.2/loader.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      overflow: hidden; background: #120420; color: #fff;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    }
    #stage {
      width: 100%; height: 100%; position: relative;
      display: flex; align-items: center; justify-content: center;
    }
    #loader {
      position: absolute; inset: 0; z-index: 50;
      background: radial-gradient(circle at center, #2d1854 0%, #120420 100%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; padding: 24px; transition: opacity 0.3s ease;
    }
    .spinner {
      width: 48px; height: 48px; border-radius: 50%;
      border: 4px solid rgba(217, 70, 239, 0.25);
      border-top-color: #d946ef;
      animation: spin 0.9s linear infinite; margin-bottom: 16px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    #status { color: #e2e8f0; font-size: 15px; font-weight: 600; }
    #sub { color: #94a3b8; font-size: 13px; margin-top: 6px; max-width: 420px; }
  </style>
</head>
<body>
  <div id="loader">
    <div class="spinner"></div>
    <div id="status">Loading ${escapeHtml(title)} in Browser...</div>
    <div id="sub">Initializing Java WebAssembly runtime. First load may take a few seconds.</div>
  </div>
  <div id="stage"></div>

  <script>
    (async function () {
      const stage = document.getElementById('stage');
      const loader = document.getElementById('loader');
      const statusEl = document.getElementById('status');
      const subEl = document.getElementById('sub');
      const jarVirtualPath = ${JSON.stringify(`/app${jarWebPath}`)};

      try {
        if (typeof cheerpjInit !== 'function') {
          throw new Error('Java WebAssembly runtime could not load (check internet connection).');
        }
        statusEl.textContent = 'Starting Java Runtime...';
        await cheerpjInit({ version: 8 });
        cheerpjCreateDisplay(-1, -1, stage);

        // Hide loader once CheerpJ renders a window/canvas, or shortly after launch
        const obs = new MutationObserver(() => {
          if (stage.querySelector('canvas, .cjWindow, div')) {
            setTimeout(() => { loader.style.display = 'none'; }, 600);
            obs.disconnect();
          }
        });
        obs.observe(stage, { childList: true, subtree: true });

        statusEl.textContent = 'Launching Game...';
        setTimeout(() => { loader.style.display = 'none'; }, 4000);
        await cheerpjRunJar(jarVirtualPath);
      } catch (err) {
        console.error('CheerpJ launch failed:', err);
        loader.style.display = 'flex';
        statusEl.textContent = 'Could not start Java game cleanly';
        subEl.textContent = err?.message || 'Unknown runtime error';
      }
    })();
  </script>
</body>
</html>`;
}

/** Generates an interactive Pyodide v0.26.4 runner HTML page for .py projects. */
function buildPythonRunnerHtml(title, gameBaseWebPath, entryRelPath, allRelFiles) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — ENDGAME Python Arena</title>
  <script src="https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; width: 100%; height: 100%;
      background: #120420; color: #f8fafc;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      display: flex; flex-direction: column;
    }
    .topbar {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 16px; background: #1e0b36; border-bottom: 1px solid rgba(176,27,165,0.4);
    }
    .topbar strong { color: #f0abfc; font-size: 14px; }
    .btn {
      background: #b01ba5; color: #fff; border: none; border-radius: 8px;
      padding: 6px 14px; font-weight: 700; font-size: 12px; cursor: pointer;
    }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .workspace {
      flex: 1; display: flex; flex-direction: column; overflow: hidden; padding: 12px; gap: 10px;
    }
    #canvas-wrap {
      display: none; justify-content: center; align-items: center;
      background: #090212; border-radius: 10px; padding: 8px;
      border: 1px solid rgba(255,255,255,0.08);
    }
    #canvas { max-width: 100%; max-height: 420px; border-radius: 6px; }
    #console {
      flex: 1; margin: 0; padding: 14px; border-radius: 10px;
      background: #0a0314; border: 1px solid rgba(176,27,165,0.3);
      color: #e2e8f0; font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 13px; line-height: 1.55; overflow-y: auto; white-space: pre-wrap;
    }
    .err { color: #f87171; }
    .sys { color: #c084fc; }
  </style>
</head>
<body>
  <div class="topbar">
    <strong>🐍 ${escapeHtml(title)} (${escapeHtml(entryRelPath)})</strong>
    <button id="restartBtn" class="btn" disabled>↻ Restart</button>
  </div>
  <div class="workspace">
    <div id="canvas-wrap"><canvas id="canvas"></canvas></div>
    <pre id="console"><span class="sys">Initializing Python WebAssembly runtime...</span>\n</pre>
  </div>

  <script>
    const baseUrl = ${JSON.stringify(gameBaseWebPath)};
    const entryFile = ${JSON.stringify(entryRelPath)};
    const files = ${JSON.stringify(allRelFiles)};
    const con = document.getElementById('console');
    const restartBtn = document.getElementById('restartBtn');
    const canvasWrap = document.getElementById('canvas-wrap');

    function appendLog(text, cls = '') {
      const span = document.createElement('span');
      if (cls) span.className = cls;
      span.textContent = text;
      con.appendChild(span);
      con.scrollTop = con.scrollHeight;
    }

    let pyodideInstance = null;

    async function mountFiles(pyodide) {
      pyodide.FS.mkdirTree('/game');
      let entrySource = '';
      for (const rel of files) {
        if (rel === '${RUNNER_FILENAME}') continue;
        const resp = await fetch(baseUrl + '/' + rel.split('/').map(encodeURIComponent).join('/'));
        if (!resp.ok) continue;
        const buf = new Uint8Array(await resp.arrayBuffer());
        const target = '/game/' + rel;
        const dir = target.slice(0, target.lastIndexOf('/'));
        if (dir) pyodide.FS.mkdirTree(dir);
        pyodide.FS.writeFile(target, buf);
        if (rel === entryFile) {
          entrySource = new TextDecoder().decode(buf);
        }
      }
      return entrySource;
    }

    async function runGame() {
      restartBtn.disabled = true;
      con.innerHTML = '';
      appendLog('Mounting game files...\\n', 'sys');
      try {
        if (!pyodideInstance) {
          if (typeof loadPyodide !== 'function') {
            throw new Error('Pyodide failed to load from CDN.');
          }
          pyodideInstance = await loadPyodide();
        }
        const pyodide = pyodideInstance;
        pyodide.setStdout({ batched: (msg) => appendLog(msg + '\\n') });
        pyodide.setStderr({ batched: (msg) => appendLog(msg + '\\n', 'err') });

        const source = await mountFiles(pyodide);
        const lowerSrc = source.toLowerCase();

        if (/\\bimport\\s+pygame\\b|\\bfrom\\s+pygame\\b/.test(lowerSrc)) {
          canvasWrap.style.display = 'flex';
          pyodide.canvas.setCanvas2D(document.getElementById('canvas'));
          appendLog('Loading pygame-ce package...\\n', 'sys');
          try {
            await pyodide.loadPackage(['pygame-ce']);
          } catch {
            await pyodide.loadPackage(['micropip']);
            const micropip = pyodide.pyimport('micropip');
            await micropip.install('pygame-ce');
          }
        }
        if (/\\bimport\\s+numpy\\b|\\bfrom\\s+numpy\\b/.test(lowerSrc)) {
          await pyodide.loadPackage(['numpy']);
        }
        if (/\\bimport\\s+tkinter\\b|\\bfrom\\s+tkinter\\b/.test(lowerSrc)) {
          appendLog('Note: Desktop tkinter GUI windows are not natively supported in browser WebAssembly.\\n', 'err');
        }

        // Shim builtins.input to browser prompt modal cleanly
        pyodide.globals.set('_browser_input', (promptText) => {
          appendLog(String(promptText || ''));
          const val = window.prompt(String(promptText || 'Enter input:'));
          appendLog((val === null ? '' : val) + '\\n', 'sys');
          return val === null ? '' : val;
        });

        await pyodide.runPythonAsync(
          "import os, sys, builtins\\n" +
          "os.chdir('/game')\\n" +
          "if '/game' not in sys.path: sys.path.insert(0, '/game')\\n" +
          "builtins.input = _browser_input\\n"
        );

        appendLog('Running ' + entryFile + '...\\n\\n', 'sys');
        restartBtn.disabled = false;
        await pyodide.runPythonAsync(source);
        appendLog('\\n--- Execution finished ---\\n', 'sys');
      } catch (err) {
        appendLog('\\nError: ' + (err?.message || err) + '\\n', 'err');
        restartBtn.disabled = false;
      }
    }

    restartBtn.addEventListener('click', runGame);
    runGame();
  </script>
</body>
</html>`;
}

/** Generates an interactive Three.js OrbitControls + OBJ/MTL 3D Viewer HTML page. */
function buildObjRunnerHtml(title, objWebPath, mtlWebPath) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — ENDGAME 3D Viewer</title>
  <style>
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #120420; color: #fff; font-family: system-ui, sans-serif; }
    #hud {
      position: absolute; top: 12px; left: 12px; right: 12px; z-index: 10;
      display: flex; justify-content: space-between; align-items: center; pointer-events: none;
    }
    .pill {
      pointer-events: auto; background: rgba(20, 8, 38, 0.85);
      border: 1px solid rgba(217, 70, 239, 0.45); border-radius: 10px;
      padding: 8px 14px; font-size: 13px; color: #e2e8f0;
    }
    .btn {
      pointer-events: auto; cursor: pointer; background: #b01ba5; color: #fff;
      border: none; border-radius: 8px; padding: 7px 14px; font-weight: 700; font-size: 12px; margin-left: 8px;
    }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js",
        "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="hud">
    <div class="pill" id="status">Loading 3D Model (${escapeHtml(title)})...</div>
    <div>
      <button class="btn" id="wireBtn">Wireframe</button>
      <button class="btn" id="spinBtn">Pause Spin</button>
    </div>
  </div>
  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
    import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';

    const statusEl = document.getElementById('status');
    const objUrl = ${JSON.stringify(objWebPath)};
    const mtlUrl = ${JSON.stringify(mtlWebPath || null)};

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x120420);

    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.01, 2000);
    camera.position.set(3, 2.5, 4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const keyLight = new THREE.DirectionalLight(0xf0abfc, 1.8);
    keyLight.position.set(5, 10, 7);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
    fillLight.position.set(-6, -3, -5);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(10, 20, 0xd946ef, 0x3b1b5a);
    scene.add(grid);

    let loadedRoot = null;
    let wireframe = false;
    let spin = true;

    const placeModel = (obj) => {
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 3.0 / maxDim;
      obj.scale.setScalar(scale);
      obj.position.sub(center.multiplyScalar(scale));
      scene.add(obj);
      loadedRoot = obj;
      statusEl.textContent = '3D Ready — Drag to Rotate • Scroll to Zoom';
    };

    const objLoader = new OBJLoader();
    if (mtlUrl) {
      const mtlLoader = new MTLLoader();
      mtlLoader.load(mtlUrl, (materials) => {
        materials.preload();
        objLoader.setMaterials(materials);
        objLoader.load(objUrl, placeModel, undefined, () => {
          statusEl.textContent = 'Failed to load 3D model';
        });
      }, undefined, () => {
        objLoader.load(objUrl, placeModel);
      });
    } else {
      objLoader.load(objUrl, placeModel, undefined, () => {
        statusEl.textContent = 'Failed to load 3D model';
      });
    }

    document.getElementById('wireBtn').onclick = () => {
      wireframe = !wireframe;
      if (loadedRoot) {
        loadedRoot.traverse((child) => {
          if (child.isMesh && child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => { m.wireframe = wireframe; });
          }
        });
      }
    };

    document.getElementById('spinBtn').onclick = (e) => {
      spin = !spin;
      e.target.textContent = spin ? 'Pause Spin' : 'Resume Spin';
    };

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    function animate() {
      requestAnimationFrame(animate);
      if (loadedRoot && spin) loadedRoot.rotation.y += 0.005;
      controls.update();
      renderer.render(scene, camera);
    }
    animate();
  </script>
</body>
</html>`;
}

/**
 * Inspects an already-extracted game directory under /uploads/games/<folderName>/
 * and sets up a browser-playable entry point if possible.
 */
function inspectAndPrepareGameDir(extractDir, folderName, title) {
  const relFiles = listRelativeFiles(extractDir);
  const baseWebPath = `/uploads/games/${folderName}`;

  const toWeb = (relPath) =>
    `${baseWebPath}/${relPath.split('/').map(encodeURIComponent).join('/')}`;

  // 1. HTML5 / WebGL / Unity / Godot (index.html or any *.html/*.htm)
  const htmlFiles = relFiles
    .filter((f) => /\.(html?|htm)$/i.test(f) && path.posix.basename(f).toLowerCase() !== RUNNER_FILENAME)
    .sort((a, b) => a.split('/').length - b.split('/').length);

  const indexHtml = htmlFiles.find((f) => /^index\.html?$/i.test(path.posix.basename(f)));
  if (indexHtml) {
    return { game_type: 'html5', game_entry_point: toWeb(indexHtml) };
  }
  if (htmlFiles.length > 0) {
    return { game_type: 'html5', game_entry_point: toWeb(htmlFiles[0]) };
  }

  // 2. Java JAR package -> generate CheerpJ 4.2 runner
  const jarFiles = relFiles
    .filter((f) => /\.jar$/i.test(f))
    .sort((a, b) => a.split('/').length - b.split('/').length);
  if (jarFiles.length > 0) {
    const mainJar = jarFiles.find((f) => !/(^|\/)lib\//i.test(f)) || jarFiles[0];
    const runnerPath = path.join(extractDir, RUNNER_FILENAME);
    fs.writeFileSync(runnerPath, buildJavaRunnerHtml(title, toWeb(mainJar)), 'utf8');
    return { game_type: 'java', game_entry_point: `${baseWebPath}/${RUNNER_FILENAME}` };
  }

  // 3. Python (.py) package -> generate Pyodide interactive runner
  const pyFiles = relFiles
    .filter((f) => /\.py$/i.test(f))
    .sort((a, b) => a.split('/').length - b.split('/').length);
  if (pyFiles.length > 0) {
    const preferredNames = ['main.py', 'game.py', 'app.py', 'run.py', 'play.py'];
    const mainPy =
      pyFiles.find((f) => preferredNames.includes(path.posix.basename(f).toLowerCase())) ||
      pyFiles.find((f) => !/^(__init__|setup)\.py$/i.test(path.posix.basename(f))) ||
      pyFiles[0];
    const runnerPath = path.join(extractDir, RUNNER_FILENAME);
    fs.writeFileSync(
      runnerPath,
      buildPythonRunnerHtml(title, baseWebPath, mainPy, relFiles),
      'utf8'
    );
    return { game_type: 'python', game_entry_point: `${baseWebPath}/${RUNNER_FILENAME}` };
  }

  // 4. Wavefront 3D (.obj) -> generate Three.js 3D viewer runner
  const objFiles = relFiles
    .filter((f) => /\.obj$/i.test(f))
    .sort((a, b) => a.split('/').length - b.split('/').length);
  if (objFiles.length > 0) {
    const mainObj = objFiles[0];
    const mtlFiles = relFiles.filter((f) => /\.mtl$/i.test(f));
    const objStem = mainObj.replace(/\.obj$/i, '').toLowerCase();
    const matchedMtl =
      mtlFiles.find((m) => m.replace(/\.mtl$/i, '').toLowerCase() === objStem) || mtlFiles[0] || null;
    const runnerPath = path.join(extractDir, RUNNER_FILENAME);
    fs.writeFileSync(
      runnerPath,
      buildObjRunnerHtml(title, toWeb(mainObj), matchedMtl ? toWeb(matchedMtl) : null),
      'utf8'
    );
    return { game_type: '3d', game_entry_point: `${baseWebPath}/${RUNNER_FILENAME}` };
  }

  // 5. Desktop binaries without web/JVM/Python build
  const hasNativeBinary = relFiles.some((f) => /\.(exe|msi|app|dmg|sh|x86_64|love)$/i.test(f));
  return {
    game_type: hasNativeBinary ? 'unsupported' : 'unknown',
    game_entry_point: null
  };
}

/**
 * Processes an uploaded game file (archive or single file) or external URL
 * and prepares an extracted playable build under /uploads/games/<slug>-<ts>/.
 */
async function preparePlayableGame({ uploadedPath, gameWebUrl, title }) {
  // Case A: External URL (no local uploaded file)
  if (!uploadedPath && gameWebUrl && /^https?:\/\//i.test(gameWebUrl)) {
    return { game_type: 'external', game_entry_point: gameWebUrl.trim() };
  }

  // Resolve local /uploads/... web path if uploadedPath wasn't directly given
  let localFile = uploadedPath;
  if (!localFile && gameWebUrl && gameWebUrl.startsWith('/uploads/')) {
    const resolved = path.resolve(UPLOADS_DIR, gameWebUrl.replace(/^\/uploads\//, ''));
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      localFile = resolved;
    }
  }

  if (!localFile || !fs.existsSync(localFile)) {
    return { game_type: 'unknown', game_entry_point: null };
  }

  const ext = path.extname(localFile).toLowerCase();
  const folderName = `${slugifyTitle(title)}-${Date.now().toString(36)}`;
  const extractDir = path.resolve(GAMES_DIR, folderName);

  if (ext === '.zip') {
    await extractZipSafely(localFile, extractDir);
    return inspectAndPrepareGameDir(extractDir, folderName, title);
  }

  if (['.html', '.htm', '.jar', '.py', '.obj', '.exe', '.msi', '.love'].includes(ext)) {
    fs.mkdirSync(extractDir, { recursive: true });
    const baseName = path.basename(localFile).replace(/^\d+-/, '') || `game${ext}`;
    fs.copyFileSync(localFile, path.join(extractDir, baseName));
    return inspectAndPrepareGameDir(extractDir, folderName, title);
  }

  // Archives like .rar / .7z that cannot be unpacked cleanly by unzipper
  return { game_type: 'unsupported', game_entry_point: null };
}

module.exports = {
  UPLOADS_DIR,
  GAMES_DIR,
  RUNNER_FILENAME,
  extractZipSafely,
  inspectAndPrepareGameDir,
  preparePlayableGame
};
