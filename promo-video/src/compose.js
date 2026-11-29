/* A-Cut 2Dpro — کامپوزیتور فریم‌به‌فریم ویدیوی تبلیغاتی
 * render(t) صحنه را برای زمان t (ثانیه) می‌چیند؛ ضبط‌کننده از هر فریم اسکرین‌شات می‌گیرد.
 * همهٔ تصاویر برنامه، اسکرین‌شات/خروجی واقعی برنامه‌اند (cap/…)؛ هیچ عددی ساختگی نیست.
 */
(async () => {
  const MODE = new URLSearchParams(location.search).get('mode') || 'main';
  const W = MODE === 'story' ? 1080 : 1920;
  const H = MODE === 'story' ? 1920 : 1080;
  if (MODE === 'story') document.body.classList.add('story');
  const stage = document.getElementById('stage');
  const J = (u) => fetch(u).then((r) => r.json());
  const T = (u) => fetch(u).then((r) => r.text());
  const [manifest, cues, logoSvg, fullSvg, dxfSvg, cmp] = await Promise.all([
    J('/cap/manifest.json'), J('/cues.json'), T('/repo/public/logo.svg'), T('/repo/public/logo-full.svg'),
    T('/assets/dxf.svg'), J('/cap/comparison.json'),
  ]);

  /* ---------------- ابزار ---------------- */
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;
  /** کلیدفریم: [[t, v], …] با v عدد یا آرایه */
  const kf = (t, keys, fn = ease) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
        const p = fn(prog(t, t0, t1));
        return Array.isArray(v0) ? v0.map((v, j) => lerp(v, v1[j], p)) : lerp(v0, v1, p);
      }
    }
    return keys[keys.length - 1][1];
  };
  /** شفافیت ورود/خروج صحنه */
  const vis = (t, a, b, f = 0.4) => clamp(Math.min((t - a) / f + 1, (b - t) / f + 1, 1));
  const el = (tag, attrs = {}, parent = stage, html = '') => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (html) e.innerHTML = html;
    parent.appendChild(e);
    return e;
  };
  const css = (e, o) => Object.assign(e.style, o);
  const pending = new Set();
  const setSrc = (img, src) => {
    if (img.dataset.src === src) return;
    img.dataset.src = src;
    img.src = src;
    const p = img.decode().catch(() => {});
    pending.add(p);
    p.then(() => pending.delete(p));
  };
  const faNum = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

  /* ---------------- لایه‌های مشترک ---------------- */
  const layer = (id, cls = '') => el('div', { id, class: 'layer ' + cls });
  const sub = el('div', { id: 'sub' });
  const subSpan = el('span', {}, sub);
  const bug = el('div', { id: 'bug' }, stage, logoSvg);
  bug.querySelector('svg').setAttribute('width', '100%');
  bug.querySelector('svg').setAttribute('height', '100%');

  /** «دوربین» روی یک تصویر: نقطهٔ (cx,cy) تصویر در مرکز قاب با بزرگنمایی z */
  function camLayer(parent, w, h) {
    const cam = el('div', { class: 'cam' }, parent);
    const img = el('img', { width: w, height: h }, cam);
    css(img, { width: w + 'px', height: h + 'px' });
    const o = { cam, img, cx: w / 2, cy: h / 2, z: 1, ox: W / 2, oy: H / 2 };
    o.set = (cx, cy, z, ox = W / 2, oy = H / 2) => {
      Object.assign(o, { cx, cy, z, ox, oy });
      cam.style.transform = `translate(${ox - cx * z}px, ${oy - cy * z}px) scale(${z})`;
    };
    o.map = (x, y) => [o.ox + (x - o.cx) * o.z, o.oy + (y - o.cy) * o.z];
    return o;
  }

  /** پخش دنبالهٔ ضبط‌شده: τ ثانیهٔ منطقی ← فریم */
  function seq(name) {
    const frames = manifest[name].frames;
    const cum = [];
    let c = 0;
    for (const f of frames) { cum.push(c); c += f.d; }
    const total = c;
    const at = (tau) => {
      let i = 0;
      while (i + 1 < frames.length && cum[i + 1] <= tau) i++;
      return i;
    };
    const cursorAt = (tau) => {
      const i = at(tau);
      const prev = frames[Math.max(0, i - 1)].cursor, cur = frames[i].cursor;
      const p = ease(clamp((tau - cum[i]) / 0.22));
      return [lerp(prev[0], cur[0], p), lerp(prev[1], cur[1], p)];
    };
    return { frames, cum, total, at, cursorAt, rects: manifest[name].rects };
  }

  const CURSOR_SVG = '<svg viewBox="0 0 24 24"><path d="M4 2l15 10.5-6.6 1.3 3.9 7.4-2.9 1.5-3.9-7.5L4 20z" fill="#fff" stroke="#0B2545" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  /** لایهٔ ضبط صفحه + نشانگر + موج کلیک + کلید Enter */
  function capLayer(id) {
    const L = layer(id, 'bg-soft');
    const c = camLayer(L, 1920, 1080);
    const cursor = el('div', { id: id + '-cursor', class: 'cursor' }, L, CURSOR_SVG);
    css(cursor, { position: 'absolute', width: '34px', height: '34px', zIndex: 30, filter: 'drop-shadow(0 3px 5px rgba(0,0,0,.4))' });
    const ripple = el('div', {}, L);
    css(ripple, { position: 'absolute', width: '90px', height: '90px', marginLeft: '-45px', marginTop: '-45px', borderRadius: '50%', border: '5px solid #F59E0B', zIndex: 29, opacity: 0 });
    const key = el('div', { class: 'keycap' }, L, 'Enter ↵');
    css(key, { position: 'absolute', left: '70px', bottom: '200px', zIndex: 31, opacity: 0, font: "800 40px 'Vaz'", color: '#0B2545', background: '#fff', borderRadius: '16px', padding: '8px 26px 12px', boxShadow: '0 8px 0 #94a3b8, 0 18px 40px rgba(0,0,0,.35)', direction: 'ltr' });
    return {
      L, c,
      draw(s, tau, cam) {
        const i = s.at(tau);
        setSrc(c.img, '/cap/' + s.frames[i].f);
        c.set(...cam);
        const [x, y] = c.map(...s.cursorAt(tau));
        css(cursor, { left: x - 6 + 'px', top: y - 4 + 'px' });
        // موج کلیک
        let rp = 0, rx = 0, ry = 0;
        for (let k = i; k >= Math.max(0, i - 3); k--) {
          if (s.frames[k].click) {
            const dt = tau - s.cum[k];
            if (dt < 0.45) { rp = dt / 0.45; [rx, ry] = c.map(...s.frames[k].cursor); }
            break;
          }
        }
        css(ripple, { left: rx + 'px', top: ry + 'px', opacity: rp ? (1 - rp) : 0, transform: `scale(${0.3 + rp})` });
        // کلید Enter
        let kv = 0;
        for (let k = i; k >= Math.max(0, i - 6); k--) {
          if (s.frames[k].key === 'Enter') { const dt = tau - s.cum[k]; if (dt < 0.5) kv = 1 - dt / 0.5; break; }
        }
        css(key, { opacity: kv ? Math.min(1, kv * 2) : 0, transform: `translateY(${(1 - kv) * 10}px)` });
      },
    };
  }

  function chip(parent, text, cls = '') {
    return el('div', { class: 'chip ' + cls }, parent, text);
  }
  /** نمایش چیپ در (x,y) با ورود فنری */
  function showChip(c, t, t0, t1, x, y, anchor = 'center') {
    const v = vis(t, t0, t1, 0.3);
    const p = back(clamp((t - t0) / 0.45));
    const tx = anchor === 'center' ? '-50%' : anchor === 'right' ? '-100%' : '0';
    css(c, { left: x + 'px', top: y + 'px', opacity: v, transform: `translate(${tx}, -50%) scale(${0.6 + 0.4 * p})` });
  }
  function hlBox(parent) { return el('div', { class: 'hl' }, parent); }
  function showBox(b, t, t0, t1, rect) {
    const v = vis(t, t0, t1, 0.3);
    const pulse = 1 + 0.015 * Math.sin((t - t0) * 6);
    css(b, { left: rect[0] + 'px', top: rect[1] + 'px', width: rect[2] + 'px', height: rect[3] + 'px', opacity: v, transform: `scale(${pulse})` });
  }

  function setSub(t, list) {
    let text = '';
    for (const [a, b, s] of list) if (t >= a && t < b) text = s;
    subSpan.textContent = text;
    sub.style.opacity = text ? 1 : 0;
  }
  /** زیرنویس‌های یک کلیپ گوینده با شروع `at` */
  const cueList = (key, at) => cues[key].map(([a, b, s]) => [a + at, b + at, s]);

  /* ---------------- لوگوی متحرک (صحنهٔ ۲) ---------------- */
  function animLogo(parent, size) {
    const wrap = el('div', {}, parent);
    css(wrap, { position: 'absolute', width: size + 'px', height: size + 'px' });
    wrap.innerHTML = `<svg viewBox="0 0 512 512" width="${size}" height="${size}" style="overflow:visible">
      <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B2545"/><stop offset="1" stop-color="#1D4E89"/></linearGradient>
      <mask id="cutMask" maskUnits="userSpaceOnUse"><path id="cutM" d="M256 84V428M90 232H256M256 300H422" stroke="#fff" stroke-width="14" fill="none" stroke-dasharray="676" stroke-dashoffset="676"/></mask></defs>
      <rect id="lbg" width="512" height="512" rx="112" fill="url(#lg)" stroke="#38BDF8" stroke-opacity=".35" stroke-width="3"/>
      <g id="p1"><rect x="96" y="96" width="154" height="130" rx="14" fill="#FFFFFF"/></g>
      <g id="p2"><rect x="96" y="238" width="154" height="178" rx="14" fill="#38BDF8"/></g>
      <g id="p3"><rect x="262" y="96" width="154" height="198" rx="14" fill="#7DD3FC"/></g>
      <g id="p4"><rect x="262" y="306" width="154" height="110" rx="14" fill="#FFFFFF"/></g>
      <path d="M256 84V428M90 232H256M256 300H422" stroke="#F59E0B" stroke-width="7" stroke-linecap="round" stroke-dasharray="14 10" fill="none" mask="url(#cutMask)"/>
      <path id="Apath" d="M305 262L339 152L373 262M318 228H360" stroke="#0B2545" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="290" stroke-dashoffset="290"/>
    </svg>`;
    const q = (s) => wrap.querySelector(s);
    const from = { p1: [-420, -260, -25], p2: [-460, 320, 18], p3: [430, -300, 22], p4: [460, 300, -20] };
    return {
      wrap,
      draw(t, t0) {
        const tt = t - t0;
        q('#lbg').style.opacity = clamp(tt / 0.6);
        q('#lbg').style.transformOrigin = '256px 256px';
        q('#lbg').style.transform = `scale(${0.85 + 0.15 * easeOut(clamp(tt / 0.8))})`;
        Object.entries(from).forEach(([id, [dx, dy, r]], k) => {
          const p = back(clamp((tt - 0.25 - k * 0.22) / 0.65));
          const g = q('#' + id);
          g.style.transformOrigin = '256px 256px';
          g.style.transform = `translate(${dx * (1 - p)}px, ${dy * (1 - p)}px) rotate(${r * (1 - p)}deg)`;
          g.style.opacity = clamp((tt - 0.25 - k * 0.22) / 0.25);
        });
        q('#cutM').setAttribute('stroke-dashoffset', 676 * (1 - ease(clamp((tt - 1.45) / 0.9))));
        q('#Apath').setAttribute('stroke-dashoffset', 290 * (1 - ease(clamp((tt - 2.2) / 0.7))));
      },
    };
  }

  /* ================================================================== */
  /*  ویدیوی اصلی ۱۶:۹                                                   */
  /* ================================================================== */
  const scenes = [];
  let DURATION = 0;

  if (MODE === 'main') {
    DURATION = 95.0;
    const S = { s1: [0, 13.8], s2: [13.8, 21.6], s3: [21.6, 39.4], s4: [39.4, 50.4], s5: [50.4, 65.4], s6: [65.4, 79.4], s7: [79.4, 85.4], s8: [85.4, 95.0] };
    const VO = { '01': 0.5, '02': 14.4, '03': 22.1, '04': 39.8, '05': 50.8, '06': 65.8, '07': 79.8, '08': 85.8 };
    const SUBS = Object.entries(VO).flatMap(([k, at]) => cueList(k, at));
    window.TIMELINE = { VO, S, SUBS };

    /* ---- صحنهٔ ۱: مسئله ---- */
    const L1 = layer('s1');
    const bg1 = el('img', { class: 'bg', src: '/assets/workshop.jpg' }, L1);
    el('div', { class: 'shade' }, L1);
    const q1 = el('div', { class: 'q', id: 'q1' }, L1, 'کدام قطعه <b>نوار</b> می‌خواهد؟');
    const q2 = el('div', { class: 'q', id: 'q2' }, L1, 'کدام لبه <b>فارسی</b>؟');
    const q3 = el('div', { class: 'q', id: 'q3' }, L1, '<b>شیار</b> کجاست؟');
    const q4 = el('div', { class: 'q', id: 'q4' }, L1, 'هر اشتباه = یک ورق دور ریخته');
    scenes.push((t) => {
      const [a, b] = S.s1;
      L1.style.opacity = vis(t, a - 1, b, 0.5);
      const z = 1.04 + 0.12 * prog(t, a, b);
      bg1.style.transform = `scale(${z}) translateX(${-20 * prog(t, a, b)}px)`;
      bg1.style.filter = `saturate(${1 - 0.5 * prog(t, 9.6, 11)}) brightness(${1 - 0.25 * prog(t, 9.6, 11)})`;
      const qs = [[q1, 0.6, 210], [q2, 2.6, 350], [q3, 4.4, 490]];
      for (const [q, t0, y] of qs) {
        const p = easeOut(prog(t, t0, t0 + 0.5));
        css(q, { top: y + 'px', opacity: p * (t > 9.2 ? 1 - prog(t, 9.2, 9.7) * 0.6 : 1), transform: `translateX(${(1 - p) * -60}px)` });
      }
      const p4 = back(prog(t, 10.0, 10.5));
      css(q4, { top: '660px', opacity: prog(t, 10.0, 10.25), transform: `scale(${0.7 + 0.3 * p4}) rotate(${-2 * p4}deg)` });
    });

    /* ---- صحنهٔ ۲: لوگو ---- */
    const L2 = layer('s2', 'bg-navy');
    el('div', { class: 'grid-bg' }, L2);
    const logo2 = animLogo(L2, 430);
    css(logo2.wrap, { left: (W - 430) / 2 + 'px', top: '150px' });
    const brand = el('div', { id: 'brand' }, L2, '<div class="name">A-Cut <i>2D</i>pro</div><div class="tag">بهینه‌ساز برش ورق — فارسی، مخصوص کارگاه‌های کابینت و مبلمان</div>');
    scenes.push((t) => {
      const [a, b] = S.s2;
      L2.style.opacity = vis(t, a, b);
      logo2.draw(t, a + 0.1);
      const p = easeOut(prog(t, a + 2.6, a + 3.3));
      css(brand, { top: '620px', opacity: p, transform: `translateY(${(1 - p) * 30}px)` });
      const tg = brand.querySelector('.tag');
      tg.style.opacity = prog(t, a + 3.4, a + 3.9);
    });

    /* ---- صحنهٔ ۳: ورود اطلاعات (ضبط واقعی) ---- */
    const s3 = seq('s3');
    const C3 = capLayer('s3');
    const TS = s3.cum[19]; // پایان تنظیم ورق/تیغه/نوار
    const chip3a = chip(C3.L, 'ورق ۳۶۶۰×۱۸۳۰ · تیغه ۴ · نوار ۱ میلی‌متر', 'navy');
    const chip3b = chip(C3.L, 'نوار · فارسی · شیار ← ۰ / ۱ / ۲');
    const box3 = hlBox(C3.L);
    // کارت لیبل واقعی S1-01 (۷۲۰×۵۶۰ ← بعد از کسر نوار: ۵۵۸×۷۲۰)
    const labelCard = el('div', { class: 'paper' }, C3.L);
    css(labelCard, { width: '620px', height: '520px', overflow: 'hidden', borderRadius: '18px', zIndex: 33, opacity: 0 });
    const lcImg = el('img', { src: '/cap/print-labels-0.png' }, labelCard);
    css(lcImg, { position: 'absolute', width: '1819px', left: '-1205px', top: '-55px' });
    const chip3c = chip(C3.L, 'ابعاد برش = ابعاد قطعه − ضخامت نوار', 'white');
    scenes.push((t) => {
      const [a, b] = S.s3;
      C3.L.style.opacity = vis(t, a, b);
      if (t < a - 0.5 || t > b + 0.5) return;
      const tau = clamp((t - a) * 1.12, 0, s3.total);
      // دوربین: اول روی تنظیمات کناری، بعد روی جدول
      const camKeys = [
        [0, [960, 540, 1]],
        [0.9, [1500, 640, 1.55]],
        [TS - 0.2, [1500, 640, 1.55]],
        [TS + 0.6, [790, 360, 1.25]],
        [s3.total - 2.4, [790, 380, 1.25]],
        [s3.total - 1.2, [620, 330, 1.45]],
      ];
      // پس از پایان ضبط: نمای ستون‌های رنگی
      C3.draw(s3, tau, kf(tau, camKeys));
      showChip(chip3a, t, a + 1.2, a + TS / 1.12 + 0.3, 760, 130);
      const tEnd = a + s3.total / 1.12;
      // هایلایت ستون‌های رنگی (مختصات قاب آخر)
      const fh = s3.rects.flagHead.rect;
      const [x0, y0] = C3.c.map(fh[0], fh[1]);
      showBox(box3, t, a + 8.5, tEnd + 0.4, [x0 - 8, y0 - 8, fh[2] * C3.c.z + 16, fh[3] * C3.c.z + 16]);
      showChip(chip3b, t, a + 8.6, tEnd + 0.4, x0 + fh[2] * C3.c.z / 2, Math.min(y0 + fh[3] * C3.c.z + 60, 900));
      const lp = back(prog(t, 35.4, 35.9));
      css(labelCard, { left: '1180px', top: '170px', opacity: prog(t, 35.4, 35.7) * vis(t, 35.4, b), transform: `scale(${0.7 + 0.3 * lp}) rotate(${-1.5 * lp}deg)` });
      showChip(chip3c, t, 35.9, b, 1490, 760);
    });

    /* ---- صحنهٔ ۴: محاسبه و مقایسه ---- */
    const s4 = seq('s4');
    const C4 = capLayer('s4');
    const best = cmp[0].text; // «گیوتینی … ۱ … ۴۸٫۷۲ …»
    const chip4a = chip(C4.L, 'گیوتینی + ۴ الگوریتم دیگر · تیغه ۴ mm', 'navy');
    const chip4b = chip(C4.L, '🏆 بهترین: گیوتینی — ۱ ورق · پرت ۴۸٫۷۲٪');
    const box4 = hlBox(C4.L);
    void best;
    scenes.push((t) => {
      const [a, b] = S.s4;
      C4.L.style.opacity = vis(t, a, b);
      if (t < a - 0.5 || t > b + 0.5) return;
      const tau = clamp((t - a) * 0.75, 0, s4.total);
      const i6 = s4.frames.findIndex((f, k) => k > 4 && f.d >= 0.7); // ورود به خروجی‌ها
      const tRes = s4.cum[i6];
      const camKeys = [
        [0, [1700, 260, 1.7]],
        [0.6, [1700, 260, 1.7]],
        [1.4, [960, 540, 1]],
        [tRes - 0.05, [960, 540, 1]],
        [tRes + 0.3, [960, 540, 1]],
        [s4.total - 1.3, [960, 560, 1]],
        [s4.total, [800, 780, 1.18]],
      ];
      C4.draw(s4, tau, kf(tau, camKeys));
      showChip(chip4a, t, 43.0, 47.0, 960, 150);
      const r = s4.rects.cmpTable.rect;
      const [x0, y0] = C4.c.map(r[0], r[1]);
      // ردیف اول جدول (گیوتینی) — بعد از سرستون
      const rowH = 64 * C4.c.z, headH = 48 * C4.c.z;
      showBox(box4, t, 47.2, b, [x0 - 6, y0 + headH - 6, r[2] * C4.c.z + 12, rowH + 12]);
      showChip(chip4b, t, 47.4, b, 960, 130);
    });

    /* ---- صحنهٔ ۵: نقشه (سند چاپی واقعی) + کارت‌های نتیجه ---- */
    const L5 = layer('s5', 'bg-soft');
    const pm = camLayer(L5, 1819, 2573);
    setSrc(pm.img, '/cap/print-map-0.png');
    pm.img.style.boxShadow = '0 40px 90px rgba(0,0,0,.5)';
    const D = 1819 / 1100; // مختصات تصویر نمایشی ← پیکسل PNG
    const chip5 = {
      band: chip(L5, 'نوار = خط مشکی'),
      groove: chip(L5, 'شیار = کانال دوخطی'),
      farsi: chip(L5, 'فارسی = زیگزاگ'),
      marks: chip(L5, 'برچسب لبه: ن · ش · ف', 'navy'),
    };
    const dots5 = { band: el('div', { class: 'dot' }, L5), groove: el('div', { class: 'dot' }, L5), farsi: el('div', { class: 'dot' }, L5), marks: el('div', { class: 'dot' }, L5) };
    const s5 = seq('s5');
    const C5 = capLayer('s5b');
    const box5 = hlBox(C5.L);
    const chip5b = chip(C5.L, '۱ ورق · پرت ۴۸٫۷۲٪ · بهره‌وری ۵۱٫۲۸٪', 'navy');
    scenes.push((t) => {
      const [a, b] = S.s5;
      const split = 60.0;
      L5.style.opacity = vis(t, a, split + 0.2);
      if (t > a - 0.5 && t < split + 0.6) {
        const cam = kf(t, [
          [a, [915, 900, 0.62]],
          [52.6, [915, 888, 1.05]],
          [54.0, [300 * D, 420 * D, 1.9]],
          [57.6, [300 * D, 420 * D, 1.9]],
          [58.3, [560 * D, 400 * D, 1.9]],
        ]);
        pm.set(...cam);
        const pts = { band: [195, 380], groove: [272, 306], marks: [48, 336], farsi: [512, 430] };
        const times = { band: [54.2, 57.6], groove: [55.4, 57.6], marks: [56.4, 57.6], farsi: [58.3, 60.0] };
        const offs = { band: [210, 30], groove: [80, -80], marks: [170, 160], farsi: [-250, 100] };
        for (const k of Object.keys(pts)) {
          const [x, y] = pm.map(pts[k][0] * D, pts[k][1] * D);
          const v = vis(t, times[k][0], times[k][1], 0.25);
          css(dots5[k], { left: x + 'px', top: y + 'px', opacity: v });
          showChip(chip5[k], t, times[k][0], times[k][1], x + offs[k][0], y + offs[k][1]);
        }
      }
      C5.L.style.opacity = vis(t, split, b);
      if (t > split - 0.5 && t < b + 0.5) {
        const tau = 0.01; // قاب کارت‌های نتیجه (بالای صفحهٔ نقشه)
        const cr = s5.rects.cards.rect;
        const cam = kf(t, [[split, [960, 540, 1]], [61.4, [cr[0] + cr[2] / 2, cr[1] + cr[3] / 2 + 60, 1.18]]]);
        C5.draw(s5, tau, cam);
        const [x0, y0] = C5.c.map(cr[0], cr[1]);
        showBox(box5, t, 61.6, b, [x0 - 8, y0 - 8, cr[2] * C5.c.z + 16, cr[3] * C5.c.z + 16]);
        showChip(chip5b, t, 62.0, b, 960, y0 + cr[3] * C5.c.z + 90);
      }
    });

    /* ---- صحنهٔ ۶: لیبل، برگهٔ کنترل، DXF ---- */
    const L6a = layer('s6a', 'bg-soft');
    const lab = camLayer(L6a, 1819, 2573);
    setSrc(lab.img, '/cap/print-labels-0.png');
    lab.img.style.boxShadow = '0 40px 90px rgba(0,0,0,.5)';
    const chip6a = chip(L6a, '۱۵ لیبل روی هر برگهٔ A4', '');
    const s6 = seq('s6');
    const C6 = capLayer('s6b');
    const box6 = hlBox(C6.L);
    const chip6b = chip(C6.L, 'نوار ۱۵٫۷۲ m · فارسی ۵٫۷۲ m · شیار ۲٫۵۶ m', 'navy');
    const L6c = layer('s6c', 'bg-navy');
    el('div', { class: 'grid-bg' }, L6c);
    const dxfWin = el('div', { id: 'dxfWin' }, L6c, `<div class="bar"><span>ACut_3660x1830_1sheets.dxf</span><span class="legend"><span style="color:#f8fafc">CUT</span><span style="color:#f59e0b">GROOVE</span><span style="color:#ef4444">FARSI_45</span><span style="color:#38bdf8">LABEL</span><span style="color:#9ca3af">SHEET</span></span></div>${dxfSvg}`);
    const dxfEls = [...dxfWin.querySelectorAll('svg .e')];
    dxfEls.forEach((e) => {
      if (e.tagName !== 'text') {
        const len = e.getTotalLength ? e.getTotalLength() : 4000;
        e.dataset.len = len;
        e.setAttribute('stroke-dasharray', len);
      }
    });
    const chip6c = chip(L6c, 'خروجی DXF برای CNC', '');
    scenes.push((t) => {
      const [a, b] = S.s6;
      const t1 = 70.7, t2 = 75.4;
      L6a.style.opacity = vis(t, a, t1);
      if (t < t1 + 0.6) {
        lab.set(...kf(t, [[a, [910, 1290, 0.4]], [67.6, [910, 1290, 0.4]], [68.6, [910, 760, 0.82]]]));
        showChip(chip6a, t, 66.4, t1, 960, 120);
      }
      C6.L.style.opacity = vis(t, t1, t2);
      if (t > t1 - 0.5 && t < t2 + 0.5) {
        const tau = t < 72.6 ? s6.cum[1] + 0.01 : s6.cum[2] + 0.01;
        const mr = s6.rects.material.rect;
        const cam = t < 72.6 ? kf(t, [[t1, [960, 560, 1]], [72.5, [900, 600, 1.08]]]) : kf(t, [[72.6, [960, 540, 1]], [73.4, [mr[0] + mr[2] / 2, mr[1] + mr[3] / 2, 1.22]]]);
        C6.draw(s6, tau, cam);
        const [x0, y0] = C6.c.map(mr[0], mr[1]);
        showBox(box6, t, 73.6, t2, [x0 - 8, y0 - 8, mr[2] * C6.c.z + 16, mr[3] * C6.c.z + 16]);
        showChip(chip6b, t, 73.8, t2, 960, Math.min(y0 + mr[3] * C6.c.z + 80, 930));
      }
      L6c.style.opacity = vis(t, t2, b);
      if (t > t2 - 0.5) {
        const p = prog(t, t2 + 0.3, t2 + 2.6);
        dxfEls.forEach((e, k) => {
          const pk = clamp(p * dxfEls.length - k * 0.55, 0, 1);
          if (e.tagName === 'text') e.style.opacity = pk;
          else e.setAttribute('stroke-dashoffset', e.dataset.len * (1 - pk));
        });
        const wp = easeOut(prog(t, t2, t2 + 0.6));
        css(dxfWin, { transform: `translateY(${(1 - wp) * 40}px) scale(${0.96 + 0.04 * wp})` });
        showChip(chip6c, t, t2 + 1.2, b, 960, 85);
      }
    });

    /* ---- صحنهٔ ۷: مرورگر / موبایل / ویندوز + آفلاین ---- */
    const L7 = layer('s7', 'bg-navy');
    el('div', { class: 'grid-bg' }, L7);
    const browser = el('div', { class: 'window' }, L7, '<div class="bar"><span class="d" style="background:#ef4444"></span><span class="d" style="background:#f59e0b"></span><span class="d" style="background:#22c55e"></span><div class="url">gase99.github.io/Webxplusx</div></div><img src="/cap/s7/desktop.jpg" style="width:100%;display:block">');
    css(browser, { width: '700px', left: '1150px', top: '330px' });
    const winw = el('div', { class: 'window win' }, L7, '<div class="bar"><span>A-Cut 2Dpro</span><span>—  ☐  ✕</span></div><img src="/cap/s7/windows.jpg" style="width:100%;display:block">');
    css(winw, { width: '700px', left: '70px', top: '330px' });
    const phone = el('div', { class: 'phone' }, L7, '<div class="screen"><img src="/cap/s7/phone.jpg"></div>');
    css(phone, { left: (W - 300) / 2 + 'px', top: '200px' });
    const lab7 = [['ویندوز', 420], ['اندروید', 960], ['مرورگر', 1500]].map(([s, x]) => {
      const d = el('div', { class: 'dev-label' }, L7, s);
      css(d, { left: x - 150 + 'px', width: '300px', top: '845px' });
      return d;
    });
    const off = el('div', { id: 'offline' }, L7, '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#0B2545" stroke-width="2.4" stroke-linecap="round"><path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.58 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M12 20h.01"/></svg><span>آفلاین هم کار می‌کند</span>');
    scenes.push((t) => {
      const [a, b] = S.s7;
      L7.style.opacity = vis(t, a, b);
      const items = [[winw, 0.2, -80], [phone, 0.45, 80], [browser, 0.7, -80]];
      for (const [e, d, dy] of items) {
        const p = back(prog(t, a + d, a + d + 0.7));
        css(e, { opacity: prog(t, a + d, a + d + 0.3), transform: `translateY(${(1 - p) * dy}px) scale(${0.9 + 0.1 * p})` });
      }
      lab7.forEach((e, k) => { e.style.opacity = prog(t, a + 1.0 + k * 0.25, a + 1.4 + k * 0.25); });
      const po = back(prog(t, 83.1, 83.6));
      css(off, { opacity: prog(t, 83.1, 83.3), transform: `translateX(-50%) scale(${0.6 + 0.4 * po})` });
    });

    /* ---- صحنهٔ ۸: لوگوی کامل + دعوت ---- */
    const L8 = layer('s8');
    const full = el('div', { id: 'fullLogo', class: 'center' }, L8, fullSvg);
    css(full, { width: '1320px', top: '420px' });
    full.querySelector('svg').setAttribute('width', '1320');
    full.querySelector('svg').removeAttribute('height');
    full.querySelectorAll('text').forEach((tx) => tx.setAttribute('font-family', "'Segoe UI', 'Vaz', Arial, sans-serif"));
    const slogan = el('div', { id: 'slogan' }, L8, 'ورق را کامل ببر، پرت را به حداقل برسان');
    const cta = el('div', { id: 'cta' }, L8, '<span class="pill free">۳ پروژه رایگان</span><span class="pill url">gase99.github.io/Webxplusx</span>');
    scenes.push((t) => {
      const [a, b] = S.s8;
      L8.style.opacity = vis(t, a, b + 1, 0.5);
      const p = easeOut(prog(t, a + 0.1, a + 1.0));
      css(full, { opacity: p, transform: `translate(-50%, -50%) scale(${0.92 + 0.08 * p})` });
      const ps = easeOut(prog(t, 88.8, 89.5));
      css(slogan, { opacity: ps, transform: `translateY(${(1 - ps) * -20}px)` });
      const pc = back(prog(t, 86.2, 86.8));
      css(cta, { top: '790px', opacity: prog(t, 86.2, 86.5), transform: `scale(${0.8 + 0.2 * pc})` });
    });

    scenes.push((t) => {
      bug.style.opacity = vis(t, S.s3[0] + 0.3, S.s7[1] - 0.2, 0.4) * 0.92;
      setSub(t, SUBS);
      // زیرنویس انتهایی «۳ پروژه رایگان» هم‌زمان با دعوت
    });
  }

  /* ================================================================== */
  /*  نسخهٔ استوری ۹:۱۶ — ۱۵ ثانیه                                       */
  /* ================================================================== */
  if (MODE === 'story') {
    DURATION = 15.0;
    const VO = { '09-story': 10.4 };
    const SUBS = cueList('09-story', 10.4);
    window.TIMELINE = { VO, SUBS };
    const title = (parent, text, top) => {
      const d = el('div', {}, parent, text);
      css(d, { position: 'absolute', left: 0, right: 0, top: top + 'px', textAlign: 'center', font: "900 76px 'Vaz'", color: '#fff', direction: 'rtl', opacity: 0 });
      return d;
    };
    const showTitle = (d, t, t0) => { const p = easeOut(prog(t, t0, t0 + 0.5)); css(d, { opacity: p, transform: `translateY(${(1 - p) * 30}px)` }); };
    const card = (parent, w, h, top) => {
      const c = el('div', {}, parent);
      css(c, { position: 'absolute', left: (W - w) / 2 + 'px', top: top + 'px', width: w + 'px', height: h + 'px', overflow: 'hidden', borderRadius: '28px', background: '#fff', boxShadow: '0 40px 90px rgba(0,0,0,.5)' });
      return c;
    };

    // ۱) جدول رنگی
    const A = layer('a', 'bg-navy');
    el('div', { class: 'grid-bg' }, A);
    const tA = title(A, 'ورود قطعات با ستون‌های رنگی', 300);
    const cA = card(A, 980, 760, 520);
    const iA = el('img', { src: '/cap/' + manifest.s3.frames[manifest.s3.frames.length - 1].f }, cA);
    const fh = manifest.s3.rects.table.rect;
    // ۲) نقشه با علائم
    const B = layer('b', 'bg-navy');
    el('div', { class: 'grid-bg' }, B);
    const tB = title(B, 'نقشهٔ برش با علائم ن · ش · ف', 300);
    const cB = card(B, 980, 860, 500);
    const iB = el('img', { src: '/cap/print-map-0.png' }, cB);
    // ۳) لیبل + DXF
    const C = layer('c', 'bg-navy');
    el('div', { class: 'grid-bg' }, C);
    const tC = title(C, 'لیبل A4 و خروجی DXF', 260);
    const cC = card(C, 760, 560, 430);
    const iC = el('img', { src: '/cap/print-labels-0.png' }, cC);
    css(iC, { position: 'absolute', width: '1260px', left: '-250px', top: '-20px' });
    const cD = card(C, 900, 520, 1060);
    css(cD, { background: '#0b1220' });
    cD.innerHTML = `<div style="height:44px;background:#111a2e;color:#cbd5e1;font:600 20px Vaz;display:flex;align-items:center;padding:0 20px;direction:ltr">ACut_3660x1830_1sheets.dxf</div>` + dxfSvg;
    const dsvg = cD.querySelector('svg');
    css(dsvg, { position: 'absolute', left: '30px', top: '64px', width: '840px', height: '430px' });
    const dEls = [...cD.querySelectorAll('svg .e')];
    dEls.forEach((e) => { if (e.tagName !== 'text') { const len = e.getTotalLength(); e.dataset.len = len; e.setAttribute('stroke-dasharray', len); } });
    // ۴) لوگو و شعار
    const Dl = layer('d', 'bg-navy');
    el('div', { class: 'grid-bg' }, Dl);
    const lg = animLogo(Dl, 460);
    css(lg.wrap, { left: (W - 460) / 2 + 'px', top: '420px' });
    const nm = el('div', {}, Dl, '<div style="font:900 120px Vaz;direction:ltr">A-Cut <span style="color:#F59E0B">2D</span>pro</div><div style="font:800 54px Vaz;color:#bae6fd;margin-top:10px">ورق را کامل ببر،<br>پرت را به حداقل برسان</div><div style="display:inline-block;margin-top:40px;font:900 50px Vaz;background:#F59E0B;color:#0B2545;border-radius:999px;padding:10px 44px 16px">۳ پروژه رایگان</div>');
    css(nm, { position: 'absolute', left: 0, right: 0, top: '930px', textAlign: 'center', opacity: 0 });

    scenes.push((t) => {
      A.style.opacity = vis(t, -1, 3.6, 0.35);
      showTitle(tA, t, 0.2);
      // زوم آرام روی جدول (ستون‌های رنگی سمت چپ تصویر)
      const z = kf(t, [[0, 0.64], [3.6, 0.8]]);
      const cx = kf(t, [[0, fh[0] + fh[2] / 2], [3.6, 520]]);
      const cy = fh[1] + 200;
      css(iA, { position: 'absolute', width: 1920 * z + 'px', left: 490 - cx * z + 'px', top: 380 - cy * z + 'px' });
      const pa = back(prog(t, 0.3, 0.9));
      css(cA, { opacity: prog(t, 0.3, 0.5), transform: `scale(${0.85 + 0.15 * pa})` });

      B.style.opacity = vis(t, 3.6, 7.5, 0.35);
      showTitle(tB, t, 3.8);
      const zb = kf(t, [[3.6, 0.62], [7.5, 1.25]]);
      const [bx, by] = kf(t, [[3.6, [915, 900]], [7.5, [380 * 1.6536, 420 * 1.6536]]]);
      css(iB, { position: 'absolute', width: 1819 * zb + 'px', left: 490 - bx * zb + 'px', top: 430 - by * zb + 'px' });

      C.style.opacity = vis(t, 7.5, 10.5, 0.35);
      showTitle(tC, t, 7.6);
      const pc = back(prog(t, 7.6, 8.2));
      css(cC, { opacity: prog(t, 7.6, 7.8), transform: `rotate(${-2 * pc}deg) scale(${0.85 + 0.15 * pc})` });
      const pd = back(prog(t, 8.3, 8.9));
      css(cD, { opacity: prog(t, 8.3, 8.5), transform: `translateY(${(1 - pd) * 60}px)` });
      const pdx = prog(t, 8.6, 10.2);
      dEls.forEach((e, k) => {
        const pk = clamp(pdx * dEls.length - k * 0.55, 0, 1);
        if (e.tagName === 'text') e.style.opacity = pk;
        else e.setAttribute('stroke-dashoffset', e.dataset.len * (1 - pk));
      });

      Dl.style.opacity = vis(t, 10.5, 16, 0.35);
      lg.draw(t, 10.5);
      const pn = easeOut(prog(t, 12.4, 13.0));
      css(nm, { opacity: pn, transform: `translateY(${(1 - pn) * 30}px)` });
      bug.style.opacity = vis(t, 0.2, 10.4, 0.3) * 0.92;
      css(bug, { top: '60px', left: '60px', width: '96px', height: '96px' });
      setSub(t, SUBS);
    });
  }

  window.DURATION = DURATION;
  window.render = async (t) => {
    for (const s of scenes) s(t);
    await new Promise((r) => requestAnimationFrame(() => r()));
    if (pending.size) await Promise.all([...pending]);
    return true;
  };
  await document.fonts.load("900 40px 'Vaz'");
  await document.fonts.load("700 40px 'Vaz'");
  await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  window.READY = true;
})().catch((e) => { window.READY_ERROR = String(e && e.stack || e); });
