// Signal — 3D assets: F1-proportioned racing helmet + wireframe chess knight with candidate-move board
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';
let _three;
export function loadTHREE() { return (_three ||= import(THREE_URL)); }

export function buildHelmet(THREE) {
  const g = new THREE.Group();
  const S = { x: 0.92, y: 0.88, z: 1.12 };
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x242b34, metalness: 0.45, roughness: 0.32 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x0d1720, metalness: 0.2, roughness: 0.13 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x10141a, metalness: 0.35, roughness: 0.5 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0a0e13, metalness: 0.3, roughness: 0.5 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x4a7a8c, metalness: 0.2, roughness: 0.45, emissive: 0x1d3d4c, emissiveIntensity: 1.2 });

  const ell = (mesh) => { mesh.scale.set(S.x, S.y, S.z); return mesh; };

  // shell
  g.add(ell(new THREE.Mesh(new THREE.SphereGeometry(1.15, 64, 48), shellMat)));

  // integrated chin bar
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.60, 48, 32), shellMat);
  chin.scale.set(1.18, 0.56, 1.0);
  chin.position.set(0, -0.56, 0.64);
  g.add(chin);

  // brow peak ledge above the visor
  g.add(ell(new THREE.Mesh(new THREE.SphereGeometry(1.205, 64, 10, Math.PI / 2 - 0.95, 1.9, 1.03, 0.15), shellMat)));

  // wraparound visor + trim ridges
  g.add(ell(new THREE.Mesh(new THREE.SphereGeometry(1.19, 64, 32, Math.PI / 2 - 0.925, 1.85, 1.18, 0.5), visorMat)));
  g.add(ell(new THREE.Mesh(new THREE.SphereGeometry(1.198, 64, 8, Math.PI / 2 - 0.945, 1.89, 1.155, 0.05), trimMat)));
  g.add(ell(new THREE.Mesh(new THREE.SphereGeometry(1.198, 64, 8, Math.PI / 2 - 0.945, 1.89, 1.675, 0.05), trimMat)));

  // visor pivot pods
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 24), darkMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(sx * 1.0, -0.02, 0.30);
    g.add(pod);
  }

  // duck-tail rear spoiler (two stacked wedges)
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.34), shellMat);
  spoiler.position.set(0, 0.30, -1.08);
  spoiler.rotation.x = -0.35;
  g.add(spoiler);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.22), darkMat);
  lip.position.set(0, 0.50, -1.0);
  lip.rotation.x = -0.55;
  g.add(lip);

  // crown vents
  const v1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.11), darkMat);
  v1.position.set(0.16, 0.97, 0.28); v1.rotation.x = -0.2; g.add(v1);
  const v2 = v1.clone(); v2.position.x = -0.16; g.add(v2);
  const v3 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.03, 0.11), darkMat);
  v3.position.set(0, 1.0, -0.14); v3.rotation.x = 0.1; g.add(v3);

  // chin vent + mouth vents
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.05), darkMat);
  cv.position.set(0, -0.33, 1.10); cv.rotation.x = 0.45; g.add(cv);
  for (const sx of [-1, 1]) {
    const mv = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.04, 0.05), darkMat);
    mv.position.set(sx * 0.24, -0.52, 1.02); mv.rotation.x = 0.3; g.add(mv);
  }

  // neck rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.05, 10, 40), darkMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, -0.90, 0.03);
  g.add(rim);

  // single steel-teal crown stripe
  const Ry = 1.15 * S.y * 1.012, Rz = 1.15 * S.z * 1.012;
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = 0.52 + (i / 40) * (2.88 - 0.52);
    pts.push(new THREE.Vector3(0, Math.sin(a) * Ry, Math.cos(a) * Rz));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.030, 10, false), stripeMat));

  g.position.y = 0.04;
  return g;
}

export function buildKnight(THREE) {
  const g = new THREE.Group();
  // Staunton-ish knight profile, facing +x
  const P = [
    [0.62, -1.02], [0.68, -0.90], [0.50, -0.84], [0.46, -0.70], [0.56, -0.62], [0.44, -0.52],
    [0.55, -0.28], [0.63, -0.06], [0.56, 0.06],
    [0.76, 0.10], [0.98, 0.22], [1.08, 0.36], [0.98, 0.50], [0.80, 0.52],
    [0.66, 0.58], [0.50, 0.70],
    [0.42, 0.92], [0.30, 1.06],
    [0.22, 0.86],
    [0.10, 1.00], [0.00, 0.82],
    [-0.12, 0.70], [-0.07, 0.55],
    [-0.26, 0.41], [-0.18, 0.26],
    [-0.36, 0.11], [-0.27, -0.05],
    [-0.44, -0.21], [-0.34, -0.35],
    [-0.49, -0.53], [-0.44, -0.60],
    [-0.56, -0.62], [-0.46, -0.70], [-0.50, -0.84], [-0.68, -0.90], [-0.62, -1.02]
  ];
  const shape = new THREE.Shape();
  shape.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) shape.lineTo(P[i][0], P[i][1]);
  shape.closePath();
  const eye = new THREE.Path();
  eye.absarc(0.36, 0.52, 0.05, 0, Math.PI * 2, true);
  shape.holes.push(eye);

  const lineMat = new THREE.LineBasicMaterial({ color: 0x6fa3b8, transparent: true, opacity: 0.85 });
  const hideMat = new THREE.MeshBasicMaterial({ color: 0x0a0c10, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 });
  geo.center();
  geo.translate(0, 0.08, 0);
  g.add(new THREE.Mesh(geo, hideMat));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), lineMat));

  const baseGeo = new THREE.CylinderGeometry(0.74, 0.80, 0.16, 28);
  baseGeo.translate(0, -1.06, 0);
  g.add(new THREE.Mesh(baseGeo, hideMat));
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(baseGeo, 30), lineMat));

  // candidate-move board: dim grid + the knight's 8 legal squares
  const boardY = -1.20, cell = 0.5, half = cell * 2.5;
  const gridPts = [];
  for (let i = -2; i <= 3; i++) {
    const p = i * cell - cell / 2;
    gridPts.push(-half, boardY, p, half, boardY, p);
    gridPts.push(p, boardY, -half, p, boardY, half);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
  g.add(new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: 0x4a7a8c, transparent: true, opacity: 0.16 })));

  const moves = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const squares = [];
  moves.forEach(([mx, mz], i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.40, 0.40),
      new THREE.MeshBasicMaterial({ color: 0x6fa3b8, transparent: true, opacity: 0.06, side: THREE.DoubleSide })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(mx * cell, boardY + 0.004, -mz * cell);
    squares.push(m);
    g.add(m);
  });
  g.userData.squares = squares;

  g.scale.setScalar(1.02);
  g.position.y = 0.10;
  return g;
}

export async function createViewer(canvas, kind, opts = {}) {
  let THREE;
  try { THREE = await loadTHREE(); } catch (e) { return null; }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: true });
  } catch (e) { return null; }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0.16, opts.camZ ?? 6.2);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.AmbientLight(0x39424d, 2.1));
  const key = new THREE.DirectionalLight(0xe6edf2, 2.4); key.position.set(3, 4.5, 4); scene.add(key);
  const rimL = new THREE.DirectionalLight(0x4a7a8c, 3.4); rimL.position.set(-4.5, 1.5, -3.5); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(0x2e4a58, 1.6); rimR.position.set(4.5, 0.5, -3.0); scene.add(rimR);
  const fill = new THREE.DirectionalLight(0x39424d, 0.9); fill.position.set(-2, -1.5, 3); scene.add(fill);

  const obj = kind === 'helmet' ? buildHelmet(THREE) : buildKnight(THREE);
  scene.add(obj);

  const st = {
    ry: opts.initialY ?? -0.55, rx: 0.05,
    tx: 0, ty: 0, cx: 0, cy: 0,
    spin: opts.spin ?? 0.2, reduced: !!opts.reduced,
    pend: !!opts.pendulum, pendAmp: opts.pendAmp ?? 0.65, pendSpeed: opts.pendSpeed ?? 0.00042,
    running: false, raf: 0, last: 0,
    dragging: false, dragHold: 0
  };

  function animateExtras(t) {
    const sq = obj.userData && obj.userData.squares;
    if (sq) {
      for (let i = 0; i < sq.length; i++) {
        const w = Math.sin(t * 0.0009 - i * Math.PI / 4);
        sq[i].material.opacity = 0.05 + 0.30 * Math.pow(Math.max(0, w), 3);
      }
    }
  }

  function resize() {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 300;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (st.reduced) renderOnce();
  }
  function renderOnce(t) {
    const now = t || performance.now();
    const sway = st.pend ? Math.sin(now * st.pendSpeed) * st.pendAmp : 0;
    if (!st.reduced) animateExtras(now);
    else {
      const sq = obj.userData && obj.userData.squares;
      if (sq) sq.forEach(m => { m.material.opacity = 0.12; });
    }
    obj.rotation.y = st.ry + sway + st.cx * 0.45;
    obj.rotation.x = st.rx + st.cy * 0.28;
    renderer.render(scene, camera);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  function frame(t) {
    st.raf = 0;
    const dt = Math.min(0.05, (t - st.last) / 1000 || 0.016);
    st.last = t;
    if (!st.pend && !st.dragging && t > st.dragHold) st.ry += st.spin * dt;
    st.cx += (st.tx - st.cx) * 0.06;
    st.cy += (st.ty - st.cy) * 0.06;
    renderOnce(t);
    if (st.running) st.raf = requestAnimationFrame(frame);
  }
  function start() { if (!st.running && !st.reduced) { st.running = true; st.last = performance.now(); st.raf = requestAnimationFrame(frame); } }
  function stop() { st.running = false; if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }

  let lastX = 0;
  const down = (e) => { st.dragging = true; lastX = e.clientX; canvas.setPointerCapture?.(e.pointerId); };
  const move = (e) => { if (!st.dragging) return; st.ry += (e.clientX - lastX) * 0.006; lastX = e.clientX; if (st.reduced) renderOnce(); };
  const up = (e) => { if (!st.dragging) return; st.dragging = false; st.dragHold = performance.now() + 1400; canvas.releasePointerCapture?.(e.pointerId); };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.style.cursor = 'grab';

  if (st.reduced) renderOnce();

  return {
    setParallax(nx, ny) { st.tx = nx; st.ty = ny; },
    setVisible(v) { if (st.reduced) { if (v) renderOnce(); return; } v ? start() : stop(); },
    nudge(d) { st.ry += d; if (st.reduced) renderOnce(); },
    dispose() {
      stop(); ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      renderer.dispose();
    }
  };
}
