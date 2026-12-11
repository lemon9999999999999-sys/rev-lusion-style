(function () {
  const canvas = document.getElementById("gl");
  if (!window.THREE) return;
  const T = THREE;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputEncoding = T.sRGBEncoding;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  // studio-like environment painted on a canvas -> PMREM
  const ec = document.createElement("canvas");
  ec.width = 1024; ec.height = 512;
  const g = ec.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "#ffffff"); grd.addColorStop(0.5, "#cfd6e6"); grd.addColorStop(1, "#4a5170");
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#ffffff";
  [[150, 150, 120, 50], [520, 110, 180, 40], [860, 190, 110, 70]].forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); });
  g.fillStyle = "#2d4bff"; g.fillRect(330, 250, 90, 120);
  g.fillStyle = "#111"; g.fillRect(700, 300, 140, 60);
  const envTex = new T.CanvasTexture(ec);
  envTex.mapping = T.EquirectangularReflectionMapping;
  envTex.encoding = T.sRGBEncoding;
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(envTex).texture;

  scene.add(new T.AmbientLight(0xffffff, 0.35));
  const key = new T.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 8); scene.add(key);

  const palette = [0x2d4bff, 0x2d4bff, 0xf4f4f2, 0x111114, 0xffffff, 0xff5a1f, 0xbfc9ff];
  const geos = [
    new T.SphereGeometry(1, 48, 48),
    new T.TorusGeometry(0.8, 0.38, 32, 64),
    new T.IcosahedronGeometry(1, 3),
    new T.CapsuleGeometry(0.55, 1, 12, 24),
    new T.TorusKnotGeometry(0.6, 0.24, 120, 20)
  ];

  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const count = small ? 16 : 30;
  const group = new T.Group();
  scene.add(group);
  const items = [];
  for (let i = 0; i < count; i++) {
    const col = palette[i % palette.length];
    const mat = new T.MeshPhysicalMaterial({
      color: col, roughness: col === 0x111114 ? 0.25 : 0.18, metalness: 0.05,
      clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.15
    });
    const mesh = new T.Mesh(geos[i % geos.length], mat);
    const s = 0.28 + Math.random() * 0.62;
    mesh.scale.setScalar(s);
    const home = new T.Vector3((Math.random() - 0.5) * 17, (Math.random() - 0.5) * 9, -3 + Math.random() * 5);
    mesh.position.copy(home);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    group.add(mesh);
    items.push({ mesh: mesh, home: home, vel: new T.Vector3(), spin: new T.Vector3((Math.random() - 0.5) * 0.01, (Math.random() - 0.5) * 0.01, (Math.random() - 0.5) * 0.01), r: s * 1.1, ph: Math.random() * 6.28 });
  }

  const mouse = { x: 0, y: 0, w: new T.Vector3(999, 999, 0), tx: 0, ty: 0 };
  function setPointer(x, y) {
    mouse.tx = (x / innerWidth) * 2 - 1;
    mouse.ty = -(y / innerHeight) * 2 + 1;
  }
  addEventListener("pointermove", function (e) { setPointer(e.clientX, e.clientY); });
  addEventListener("touchmove", function (e) { if (e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 700 ? 18 : 14;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize); resize();

  const v = new T.Vector3(), dir = new T.Vector3();
  const clock = new T.Clock();
  let scrollY = 0, visible = true;
  addEventListener("scroll", function () { scrollY = window.scrollY; }, { passive: true });

  function frame() {
    requestAnimationFrame(frame);
    const hero = innerHeight * 1.1;
    visible = scrollY < hero * 1.6;
    if (!visible) { canvas.style.visibility = "hidden"; return; }
    canvas.style.visibility = "visible";
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.08;
    mouse.y += (mouse.ty - mouse.y) * 0.08;
    v.set(mouse.x, mouse.y, 0.5).unproject(camera);
    dir.copy(v).sub(camera.position).normalize();
    const d = -camera.position.z / dir.z;
    mouse.w.copy(camera.position).add(dir.multiplyScalar(d));

    const p = Math.min(scrollY / hero, 1.4);
    group.position.y = p * 7;
    group.rotation.y = p * 0.8 + mouse.x * 0.12;
    group.rotation.x = -mouse.y * 0.06;

    items.forEach(function (it) {
      const m = it.mesh;
      const target = v.copy(it.home);
      target.y += Math.sin(t * 0.6 + it.ph) * 0.35;
      target.x += Math.cos(t * 0.4 + it.ph) * 0.25;
      it.vel.addScaledVector(target.sub(m.position), 0.012);
      // repulsion from pointer (in group local ~ world since group nearly identity)
      const dx = m.position.x - mouse.w.x, dy = m.position.y - (mouse.w.y - group.position.y);
      const dist = Math.hypot(dx, dy);
      const R = 2.6 + it.r;
      if (dist < R && dist > 0.001) {
        const f = (1 - dist / R) * 0.12;
        it.vel.x += (dx / dist) * f; it.vel.y += (dy / dist) * f;
      }
      it.vel.multiplyScalar(0.92);
      m.position.add(it.vel);
      m.rotation.x += it.spin.x + it.vel.y * 0.05;
      m.rotation.y += it.spin.y + it.vel.x * 0.05;
      m.rotation.z += it.spin.z;
    });
    renderer.render(scene, camera);
  }
  frame();
  window.__sceneReady = true;
})();
