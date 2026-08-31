/* ============================================================
   AXION VOID X1 · 页面交互层
   滚动显现 / 计数器 / 粒子星空 / 3D 倾斜卡片 / 磁吸按钮 / 自定义光标
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---------------- 配色主题 ---------------- */
  var THEMES = [
    { name: '曜石黑', accent: '#00e5ff', accent2: '#3d8bff', glow: 'rgba(0,229,255,.42)' },
    { name: '极地白', accent: '#8b7cff', accent2: '#00e5ff', glow: 'rgba(139,124,255,.42)' },
    { name: '极光紫', accent: '#c86bff', accent2: '#ff3df0', glow: 'rgba(200,107,255,.45)' },
    { name: '熔岩橙', accent: '#ffb347', accent2: '#ff3d6e', glow: 'rgba(255,140,71,.45)' }
  ];

  function applyTheme(i) {
    var t = THEMES[i] || THEMES[0];
    var root = document.documentElement.style;
    root.setProperty('--accent', t.accent);
    root.setProperty('--accent2', t.accent2);
    root.setProperty('--glow', t.glow);
    document.body.dataset.theme = String(THEMES.indexOf(t));
    var nodes = document.querySelectorAll('[data-theme]');
    for (var k = 0; k < nodes.length; k++) {
      nodes[k].classList.toggle('active', +nodes[k].dataset.theme === THEMES.indexOf(t));
    }
    if (window.AXION3D && window.AXION3D.ready) window.AXION3D.setTheme(THEMES.indexOf(t));
    window.dispatchEvent(new CustomEvent('axion:theme', { detail: i }));
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-theme]');
    if (t) applyTheme(+t.dataset.theme);
  });

  /* ---------------- 导航 ---------------- */
  var navBar = document.getElementById('navBar');
  var navLinks = document.getElementById('navLinks');
  var burger = document.getElementById('burger');
  var progress = document.getElementById('progress');

  function onScroll() {
    var y = window.scrollY || 0;
    if (navBar) navBar.classList.toggle('scrolled', y > 40);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    }
    parallaxUpdate();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (burger && navLinks) {
    burger.addEventListener('click', function () {
      burger.classList.toggle('open');
      navLinks.classList.toggle('open');
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        burger.classList.remove('open');
        navLinks.classList.remove('open');
      }
    });
  }

  /* ---------------- 滚动显现 ---------------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          ro.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------------- 数字计数 ---------------- */
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function countUp(el) {
    var target = parseFloat(el.dataset.target || '0');
    var decimals = parseInt(el.dataset.decimals || '0', 10);
    var dur = 1600, t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      el.textContent = (target * easeOutCubic(p)).toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
    }
    if (reduceMotion) { el.textContent = target.toFixed(decimals); return; }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('.counter');
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { countUp(en.target); co.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  } else {
    counters.forEach(countUp);
  }

  /* ---------------- 对比条 ---------------- */
  var meters = document.querySelectorAll('.meter');
  if ('IntersectionObserver' in window) {
    var mo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.style.setProperty('--w', en.target.dataset.w || '0');
          en.target.classList.add('in');
          mo.unobserve(en.target);
        }
      });
    }, { threshold: 0.4 });
    meters.forEach(function (el) { mo.observe(el); });
  } else {
    meters.forEach(function (el) {
      el.style.setProperty('--w', el.dataset.w || '0');
      el.classList.add('in');
    });
  }

  /* ---------------- 卡片 3D 倾斜 ---------------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.tilt').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-py * 9).toFixed(2) +
          'deg) rotateY(' + (px * 11).toFixed(2) + 'deg) translateY(-4px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------- 磁吸按钮 ---------------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + dx * 0.18 + 'px,' + dy * 0.28 + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------- 自定义光标 ---------------- */
  if (finePointer && !reduceMotion) {
    document.body.classList.add('has-cursor');
    var dot = document.getElementById('cursor');
    var ring = document.getElementById('cursorRing');
    if (dot && ring) {
      var mx = -100, my = -100, rx = -100, ry = -100;
      window.addEventListener('mousemove', function (e) {
        mx = e.clientX; my = e.clientY;
        dot.style.transform = 'translate(' + mx + 'px,' + my + 'px) translate(-50%,-50%)';
        var hit = e.target.closest && e.target.closest('a,button,.swatch,.tilt');
        ring.classList.toggle('on', !!hit);
      }, { passive: true });
      (function ringLoop() {
        rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
        ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
        requestAnimationFrame(ringLoop);
      })();
    }
  }

  /* ---------------- Hero 粒子星空 ---------------- */
  var canvas = document.getElementById('particleCanvas');
  if (canvas && canvas.getContext && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    var stars = [], W = 0, H = 0, accentRGB = '0,229,255';
    function readAccent() {
      var v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
      var m = v.match(/^#([0-9a-f]{6})$/i);
      if (m) {
        var n = parseInt(m[1], 16);
        accentRGB = ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255);
      }
    }
    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      W = canvas.width = rect.width * (window.devicePixelRatio > 1 ? 1.5 : 1);
      H = canvas.height = rect.height * (window.devicePixelRatio > 1 ? 1.5 : 1);
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
    }
    function makeStars() {
      stars = [];
      var n = Math.min(150, Math.floor(W * H / 14000));
      for (var i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * W, y: Math.random() * H,
          r: (Math.random() * 1.2 + 0.4) * (window.devicePixelRatio > 1 ? 1.5 : 1),
          sp: Math.random() * 0.25 + 0.06,
          tw: Math.random() * Math.PI * 2,
          ts: Math.random() * 2 + 0.6,
          accent: Math.random() < 0.32
        });
      }
    }
    function drawStars(t) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.y -= s.sp; if (s.y < -4) { s.y = H + 4; s.x = Math.random() * W; }
        var a = 0.25 + 0.75 * Math.pow(Math.sin(t * 0.001 * s.ts + s.tw), 2);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + (s.accent ? accentRGB : '235,240,255') + ',' + a.toFixed(3) + ')';
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(drawStars);
    }
    readAccent(); resize(); makeStars();
    window.addEventListener('resize', function () { resize(); makeStars(); });
    window.addEventListener('axion:theme', readAccent);
    requestAnimationFrame(drawStars);
  }

  /* ---------------- 视差 ---------------- */
  var plxEls = [];
  if (!reduceMotion) {
    document.querySelectorAll('[data-plx]').forEach(function (el) { plxEls.push(el); });
  }
  function parallaxUpdate() {
    if (!plxEls || !plxEls.length) return;
    var vh = window.innerHeight;
    for (var i = 0; i < plxEls.length; i++) {
      var el = plxEls[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) continue;
      var off = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.plx || '0');
      el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    }
  }

  /* ---------------- 爆炸结构按钮 ---------------- */
  var explodeBtn = document.getElementById('explodeBtn');
  if (explodeBtn) {
    explodeBtn.addEventListener('click', function () {
      var on = explodeBtn.getAttribute('aria-pressed') !== 'true';
      explodeBtn.setAttribute('aria-pressed', String(on));
      explodeBtn.textContent = on ? '🔓 收起结构' : '🧩 爆炸结构';
      if (window.AXION3D && window.AXION3D.ready) window.AXION3D.setExplode(on);
    });
  }

  /* ---------------- 年份 ---------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------------- 初始主题 ---------------- */
  applyTheme(0);
})();
