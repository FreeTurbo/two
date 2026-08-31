/* ============================================================
   AXION VOID X1 · Three.js 可交互 3D 手柄
   程序化建模 + 环境反射 + 爆炸结构 + 配色切换
   依赖：libs/three.min.js（可选 libs/OrbitControls.js，缺失时用内置控制器）
   ============================================================ */
(function () {
  'use strict';

  var container = document.getElementById('scene3d');
  if (!container) return;

  var THEMES = [
    { body: 0x262a33, accent: 0x00e5ff },
    { body: 0xe8ebf3, accent: 0x8b7cff },
    { body: 0x6a4bd8, accent: 0xc86bff },
    { body: 0xff6a3d, accent: 0xffb347 }
  ];

  function showFallback() { document.body.classList.add('noscene'); }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('load fail: ' + src)); };
      document.head.appendChild(s);
    });
  }

  function boot() {
    if (window.THREE) { init(); return; }
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')
      .then(function () {
        if (!window.THREE) throw new Error('no THREE');
        if (!window.THREE.OrbitControls) {
          return loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js')
            .catch(function () { /* 使用内置控制器 */ });
        }
      })
      .then(function () { window.THREE ? init() : showFallback(); })
      .catch(showFallback);
  }

  function init() {
    try { build(); } catch (e) { showFallback(); }
  }

  function build() {
    var W = container.clientWidth || 600;
    var H = container.clientHeight || 500;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) { showFallback(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 80);
    camera.position.set(0, 0.9, 8.8);

    /* ---------- 程序化棚拍环境（反射用） ---------- */
    function envFace(draw) {
      var c = document.createElement('canvas'); c.width = c.height = 128;
      var ctx = c.getContext('2d'); draw(ctx); return c;
    }
    function baseGrad(ctx, top, bottom) {
      var g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, top); g.addColorStop(1, bottom);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    }
    function blob(ctx, x, y, r, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    }
    var envMap = new THREE.CubeTexture([
      envFace(function (c) { baseGrad(c, '#8a92a6', '#14161d'); blob(c, 42, 40, 52, 0.9); }),
      envFace(function (c) { baseGrad(c, '#6f7890', '#101218'); blob(c, 88, 52, 56, 0.8); }),
      envFace(function (c) { baseGrad(c, '#d9dee9', '#9aa2b5'); }),
      envFace(function (c) { baseGrad(c, '#101218', '#05060a'); }),
      envFace(function (c) { baseGrad(c, '#565e72', '#0c0e14'); blob(c, 64, 30, 62, 0.7); }),
      envFace(function (c) { baseGrad(c, '#3a4050', '#0a0c11'); })
    ]);
    envMap.needsUpdate = true;
    envMap.encoding = THREE.sRGBEncoding;

    /* ---------- 材质 ---------- */
    var bodyMat = new THREE.MeshPhysicalMaterial({
      color: THEMES[0].body, metalness: 0.45, roughness: 0.32,
      clearcoat: 1, clearcoatRoughness: 0.22, envMap: envMap, envMapIntensity: 1.1
    });
    var bumperMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b1e26, metalness: 0.4, roughness: 0.5,
      clearcoat: 0.6, clearcoatRoughness: 0.4, envMap: envMap, envMapIntensity: 0.8
    });
    var rubberMat = new THREE.MeshStandardMaterial({ color: 0x15171d, metalness: 0.1, roughness: 0.9 });
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1d26, metalness: 0.35, roughness: 0.5 });
    var accentMat = new THREE.MeshStandardMaterial({
      color: THEMES[0].accent, emissive: THEMES[0].accent,
      emissiveIntensity: 1.6, metalness: 0.2, roughness: 0.35
    });
    var btnMats = [0xffd23d, 0x3d8bff, 0xff4b5c, 0x45d95c].map(function (c) {
      return new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.18, metalness: 0.2, roughness: 0.35 });
    });

    /* ---------- 机身（轮廓拉伸 + 倒角） ---------- */
    var shape = new THREE.Shape();
    shape.moveTo(0, 1.02);
    shape.bezierCurveTo(0.55, 1.06, 1.05, 0.98, 1.32, 0.78);
    shape.bezierCurveTo(1.66, 0.52, 1.80, 0.18, 1.78, -0.12);
    shape.bezierCurveTo(1.76, -0.50, 1.62, -0.95, 1.38, -1.22);
    shape.bezierCurveTo(1.20, -1.44, 0.92, -1.50, 0.74, -1.34);
    shape.bezierCurveTo(0.55, -1.20, 0.42, -0.86, 0.34, -0.60);
    shape.bezierCurveTo(0.26, -0.36, 0.12, -0.28, 0, -0.28);
    shape.bezierCurveTo(-0.12, -0.28, -0.26, -0.36, -0.34, -0.60);
    shape.bezierCurveTo(-0.42, -0.86, -0.55, -1.20, -0.74, -1.34);
    shape.bezierCurveTo(-0.92, -1.50, -1.20, -1.44, -1.38, -1.22);
    shape.bezierCurveTo(-1.62, -0.95, -1.76, -0.50, -1.78, -0.12);
    shape.bezierCurveTo(-1.80, 0.18, -1.66, 0.52, -1.32, 0.78);
    shape.bezierCurveTo(-1.05, 0.98, -0.55, 1.06, 0, 1.02);

    var bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.5, bevelEnabled: true, bevelThickness: 0.32,
      bevelSize: 0.2, bevelSegments: 6, curveSegments: 48, steps: 1
    });
    bodyGeo.center();
    var body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;

    var model = new THREE.Group();
    model.add(body);
    scene.add(model);

    var ZF = 0.57;              // 正面基准
    var parts = [];             // 爆炸结构登记
    function reg(obj, dx, dy, dz, amt) {
      parts.push({ obj: obj, base: obj.position.clone(), dir: new THREE.Vector3(dx, dy, dz), amt: amt });
    }

    /* ---------- 摇杆 ×2 ---------- */
    function makeStick(x, y) {
      var g = new THREE.Group();
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 14, 44), accentMat);
      ring.position.z = ZF + 0.02;
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.26, 20), darkMat);
      stem.rotation.x = Math.PI / 2;
      stem.position.z = ZF + 0.14;
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 30, 22), rubberMat);
      cap.scale.z = 0.55;
      cap.position.z = ZF + 0.3;
      cap.castShadow = true;
      g.add(ring, stem, cap);
      g.position.set(x, y, 0);
      model.add(g);
      reg(g, x * 0.9, 0.25, 1.1, 1.0);
      return g;
    }
    makeStick(-0.52, -0.42);
    makeStick(0.52, -0.42);

    /* ---------- ABXY 按键 ---------- */
    var btnDefs = [
      { x: 0.95, y: 0.75, m: 0 },   // Y
      { x: 0.72, y: 0.52, m: 1 },   // X
      { x: 1.18, y: 0.52, m: 2 },   // B
      { x: 0.95, y: 0.29, m: 3 }    // A
    ];
    btnDefs.forEach(function (b) {
      var mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.1, 28), btnMats[b.m]);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(b.x, b.y, ZF + 0.05);
      mesh.castShadow = true;
      model.add(mesh);
      reg(mesh, b.x * 0.7, b.y * 0.7, 1, 0.85);
    });

    /* ---------- 十字键 ---------- */
    var dpad = new THREE.Group();
    var h1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.09), darkMat);
    var h2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.09), darkMat);
    var dot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 20), bumperMat);
    h1.castShadow = h2.castShadow = true;
    dpad.add(h1, h2);
    dot.rotation.x = Math.PI / 2;
    dpad.add(dot);
    dpad.position.set(-0.93, 0.5, ZF + 0.045);
    model.add(dpad);
    reg(dpad, -0.45, 0.35, 1, 0.85);

    /* ---------- Logo & 氛围灯 ---------- */
    var logo = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 26), accentMat);
    logo.rotation.x = Math.PI / 2;
    logo.position.set(0, 0.25, ZF + 0.02);
    model.add(logo);
    reg(logo, 0, 0, 1, 1.6);

    var led = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.055, 0.05), accentMat);
    led.position.set(0, -0.05, ZF + 0.02);
    model.add(led);

    /* ---------- 肩键 & 扳机 ---------- */
    [-1, 1].forEach(function (s) {
      var bumper = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.13, 0.34), bumperMat);
      bumper.position.set(0.82 * s, 1.04, 0.02);
      bumper.rotation.z = -0.16 * s;
      bumper.rotation.x = -0.12;
      bumper.castShadow = true;
      model.add(bumper);
      reg(bumper, 0.35 * s, 1, 0.5, 0.75);

      var trigger = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.24), bumperMat);
      trigger.position.set(0.86 * s, 1.14, -0.22);
      trigger.rotation.z = -0.16 * s;
      trigger.rotation.x = 0.28;
      trigger.castShadow = true;
      model.add(trigger);
      reg(trigger, 0.3 * s, 0.8, -1, 0.65);
    });

    /* ---------- 灯光 ---------- */
    scene.add(new THREE.HemisphereLight(0x8fa3d9, 0x0a0c14, 0.55));
    var key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(4, 7, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -4;
    key.shadow.camera.right = key.shadow.camera.top = 4;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    scene.add(key);
    var rim = new THREE.PointLight(THEMES[0].accent, 1.6, 30);
    rim.position.set(-6, 2, -4);
    scene.add(rim);
    var fill = new THREE.PointLight(0xff5ce1, 0.7, 26);
    fill.position.set(6, -2, 3);
    scene.add(fill);

    /* ---------- 地面阴影 + 辉光 ---------- */
    var ground = new THREE.Mesh(
      new THREE.CircleGeometry(6, 48),
      new THREE.ShadowMaterial({ opacity: 0.28 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.85;
    ground.receiveShadow = true;
    scene.add(ground);

    function glowTexture() {
      var c = document.createElement('canvas'); c.width = c.height = 256;
      var ctx = c.getContext('2d');
      var g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,255,255,.85)');
      g.addColorStop(0.4, 'rgba(255,255,255,.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    }
    var glowMat = new THREE.MeshBasicMaterial({
      map: glowTexture(), color: THEMES[0].accent, transparent: true,
      opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending
    });
    var glow = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.4), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -1.84;
    scene.add(glow);

    /* ---------- 星尘粒子 ---------- */
    var N = 280, pos = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var r = 5 + Math.random() * 8;
      var th = Math.random() * Math.PI * 2;
      var ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) * 0.7;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pMat = new THREE.PointsMaterial({
      color: THEMES[0].accent, size: 0.055, transparent: true, opacity: 0.8,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var stars = new THREE.Points(pGeo, pMat);
    scene.add(stars);

    /* ---------- 控制器 ---------- */
    var usingOrbit = !!THREE.OrbitControls;
    var controls = null;
    var rotY = 0, tRotY = 0, rotX = 0, tRotX = -0.08, dist = 8.8, tDist = 8.8;
    var idleTimer = null;

    if (usingOrbit) {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 5.5;
      controls.maxDistance = 12;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 1.3;
      controls.addEventListener('start', function () {
        controls.autoRotate = false;
        if (idleTimer) clearTimeout(idleTimer);
      });
      controls.addEventListener('end', function () {
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(function () { controls.autoRotate = true; }, 3000);
      });
    } else {
      var dragging = false, lx = 0, ly = 0;
      var el = renderer.domElement;
      el.addEventListener('pointerdown', function (e) {
        dragging = true; lx = e.clientX; ly = e.clientY;
        if (idleTimer) clearTimeout(idleTimer);
      });
      window.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        tRotY += (e.clientX - lx) * 0.005;
        tRotX = Math.max(-1.1, Math.min(0.6, tRotX + (e.clientY - ly) * 0.004));
        lx = e.clientX; ly = e.clientY;
      });
      window.addEventListener('pointerup', function () {
        if (!dragging) return;
        dragging = false;
        idleTimer = setTimeout(function () { tRotY += 0.0001; }, 100);
      });
      el.addEventListener('wheel', function (e) {
        e.preventDefault();
        tDist = Math.max(5.5, Math.min(12, tDist + e.deltaY * 0.004));
      }, { passive: false });
    }

    /* ---------- 主题 & 爆炸 API ---------- */
    var explodeTarget = 0, explodeT = 0;
    window.AXION3D = {
      ready: false,
      setTheme: function (i) {
        var t = THEMES[i] || THEMES[0];
        bodyMat.color.setHex(t.body);
        bumperMat.color.setHex(t.body).multiplyScalar(0.72);
        accentMat.color.setHex(t.accent);
        accentMat.emissive.setHex(t.accent);
        pMat.color.setHex(t.accent);
        glowMat.color.setHex(t.accent);
        rim.color.setHex(t.accent);
      },
      setExplode: function (on) { explodeTarget = on ? 1 : 0; }
    };

    /* ---------- 尺寸自适应 ---------- */
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        var w = container.clientWidth || W, h = container.clientHeight || H;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }).observe(container);
    } else {
      window.addEventListener('resize', function () {
        var w = container.clientWidth || W, h = container.clientHeight || H;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
    }

    /* ---------- 渲染循环 ---------- */
    var clock = new THREE.Clock();
    var introT = 0;

    function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

    function animate() {
      requestAnimationFrame(animate);
      var t = clock.getElapsedTime();

      // 入场旋转
      introT = Math.min(1, introT + 0.012);
      var intro = easeOutCubic(introT);
      model.rotation.y = (1 - intro) * -2.2;

      // 悬浮呼吸
      model.position.y = Math.sin(t * 1.1) * 0.07;
      model.rotation.x = Math.sin(t * 0.7) * 0.02 - 0.02;

      // 爆炸结构插值
      explodeT += (explodeTarget - explodeT) * 0.08;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.obj.position.copy(p.base).addScaledVector(p.dir, explodeT * p.amt);
      }

      // 内置控制器回退
      if (!usingOrbit) {
        tRotY += 0.0022;
        rotY += (tRotY - rotY) * 0.08;
        rotX += (tRotX - rotX) * 0.08;
        dist += (tDist - dist) * 0.1;
        camera.position.set(
          Math.sin(rotY) * Math.cos(rotX) * dist,
          Math.sin(rotX) * dist + 0.4,
          Math.cos(rotY) * Math.cos(rotX) * dist
        );
        camera.lookAt(0, 0, 0);
      } else {
        controls.update();
      }

      stars.rotation.y = t * 0.02;
      glow.material.opacity = 0.3 + Math.sin(t * 1.6) * 0.1;

      renderer.render(scene, camera);
    }
    animate();

    /* ---------- 就绪 ---------- */
    var loading = container.querySelector('.scene-loading');
    if (loading) loading.remove();
    container.classList.add('ready');
    window.AXION3D.ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
