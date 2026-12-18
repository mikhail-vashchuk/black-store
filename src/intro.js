/* BLACK STORE — вхід: розпакування.
   На екрані — чорна коробка BLACK STORE (взимку — з жовтою стрічкою й бантом), святкові вогники, сніг.
   Один дотик: бант злітає, кришка відкривається, конфеті, кіт вистрибує і стрибає на свою полицю біля підбору.
   Жодного тексту, який треба читати. Раз за сесію. */
(function () {
  var A = window.BSApp; if (!A) return;
  var html = document.documentElement;
  if (!html.classList.contains('intro')) return;
  var R = A.R, t = function (k, v) { return R.t(k, v); };
  var winter = html.classList.contains('winter');
  var SND = window.BSSound;

  /* привітання за датою: до Нового року — «З наступаючим», після — «З Новим роком» */
  var md = (function () { try { var o = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).forEach(function (p) { o[p.type] = +p.value; }); return o; } catch (e) { var d = new Date(); return { month: d.getMonth() + 1, day: d.getDate() }; } })();
  var greet = winter ? t(md.month === 12 ? 'intro_greet_pre' : 'intro_greet_ny') : '';

  /* ---------- розмітка ---------- */
  var ov = document.createElement('div');
  ov.id = 'intro'; ov.className = 'intro-ov';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'BLACK STORE');
  var bokeh = '';
  var BC = ['#FFCC00', '#FFD98A', '#FFF1D6', '#F2A15A', '#FFE7A8'];
  for (var i = 0; i < 0; i++) {
    var sz = 18 + Math.round(Math.pow(Math.random(), 1.6) * 110);
    bokeh += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 92).toFixed(1) + '%;width:' + sz + 'px;height:' + sz + 'px;--c:' + BC[i % BC.length] +
      ';--d:' + (Math.random() * 6).toFixed(2) + 's;--s:' + (7 + Math.random() * 9).toFixed(1) + 's;--o:' + (0.18 + Math.random() * 0.5).toFixed(2) + ';--b:' + (sz > 70 ? 14 : sz > 40 ? 8 : 3) + 'px"></i>';
  }
  ov.innerHTML =
    '<div class="in-bg" aria-hidden="true"><div class="in-glow"></div>' + bokeh + '</div>' +
    '<canvas class="in-snow" aria-hidden="true"></canvas>' +
    '<button type="button" class="in-snd" data-in="snd" aria-pressed="' + SND.isOn() + '" aria-label="' + R.esc(t('sound_label')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="w1" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>' +
    (greet ? '<p class="in-greet">' + R.esc(greet) + '</p>' : '') +
    '<div class="in-floor" aria-hidden="true"></div>' +
    '<svg class="in-door" viewBox="0 0 200 300" aria-hidden="true"><defs><radialGradient id="dIn" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#FFF1D2"/><stop offset=".6" stop-color="#F3C77E"/><stop offset="1" stop-color="#8a6434"/></radialGradient><linearGradient id="dP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2620"/><stop offset="1" stop-color="#121010"/></linearGradient></defs><rect x="0" y="0" width="200" height="300" rx="6" fill="#1b1a1d"/><rect x="62" y="10" width="76" height="22" rx="3" fill="#F4F4F1"/><text x="100" y="27" text-anchor="middle" font-family="Montserrat,sans-serif" font-size="16" font-weight="700" fill="#111">47</text><rect x="22" y="42" width="156" height="252" fill="url(#dIn)"/><g class="dpanel"><rect x="22" y="42" width="156" height="252" fill="url(#dP)" stroke="#34302a" stroke-width="5"/><rect x="38" y="58" width="124" height="160" rx="3" fill="#3a3226" opacity=".85"/><rect x="38" y="140" width="5" height="44" rx="2.5" fill="#C69C6E"/><g class="dplate"><path d="M80 78l20-14 20 14" fill="none" stroke="#9a968c"/><rect x="66" y="78" width="68" height="24" rx="4" fill="#FFCC00"/><text x="100" y="95" text-anchor="middle" font-family="Montserrat,sans-serif" font-size="11" font-weight="700" letter-spacing="1.5" fill="#111">OPEN</text></g></g><g class="dbell"><path d="M100 42v9" stroke="#9a968c"/><path d="M92 64c0-8 3.5-13 8-13s8 5 8 13z" fill="#D4AF5A"/></g></svg><div class="in-gift"></div>' +
    '<button type="button" class="in-open" data-in="open"><span>' + t('intro_open') + '</span></button>';
  document.body.appendChild(ov);

  /* ---------- місце коробки: по центру, «підлога» на 66% висоти екрана ---------- */
  var gift = ov.querySelector('.in-gift'), G = A.Cat.G, S = 0, live = false, state = 'idle';
  function place() {
    var vw = innerWidth, vh = innerHeight;
    S = Math.round(Math.min(vw * 1.02, vh * 0.78, 760));
    var gy = vh * (vh < 560 ? 0.7 : 0.66);
    gift.style.width = gift.style.height = S + 'px';
    gift.style.left = (vw / 2 - S * G.x) + 'px'; gift.style.top = (gy - S * G.y) + 'px';
    ov.style.setProperty('--gy', gy + 'px'); ov.style.setProperty('--gs', S + 'px');
    if (live) A.Cat.resize(S);
  }
  place(); addEventListener('resize', place);
  requestAnimationFrame(function () { ov.classList.add('on'); });

  /* живий 3D, щойно завантажиться: коробка дихає, підстрибує, з щілини зблискують очі */
  function goLive() {
    if (live || state !== 'idle') return;
    if (!A.Cat.borrow(gift, S)) return;
    live = true; A.Cat.gift('end');
  }
  A.Cat.onReady(goLive);

  /* ---------- сніг ---------- */
  var snowStop = function () { };
  if (winter) (function () {
    var cv = ov.querySelector('.in-snow'), x = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), fl = [], raf = 0, last = 0;
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var N = Math.round(Math.min(160, W * H / 5000));
    for (var i = 0; i < N; i++) fl.push({ x: Math.random() * W, y: Math.random() * H, r: .5 + Math.pow(Math.random(), 2.2) * 2.6, v: 10 + Math.random() * 24, s: Math.random() * 6.28, a: .25 + Math.random() * .55 });
    function fr(now) {
      raf = requestAnimationFrame(fr); var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      x.clearRect(0, 0, W, H); x.fillStyle = '#fff';
      for (var i = 0; i < fl.length; i++) {
        var f = fl[i]; f.y += f.v * dt * (0.5 + f.r * .35); f.s += dt * .8; f.x += Math.sin(f.s) * dt * 9;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        x.globalAlpha = f.a; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill();
      }
    }
    raf = requestAnimationFrame(fr);
    snowStop = function () { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  })();

  /* ---------- один дотик ---------- */
  function open() {
    if (state !== 'idle') return; state = 'open';
    SND.unlock(); ov.classList.add('go');
    if (!live) goLive();
    SND.bell();
    /* двері відчиняються, з теплого світла вибігає кіт */
    setTimeout(function () {
      if (live) { gift.classList.add('live', 'pop'); A.Cat.greet(); SND.whoosh(); setTimeout(function () { SND.pop(); finish(); }, 620); }
      else finish();
    }, 260);
  }
  function rectOf(el) { return el.getBoundingClientRect(); }
  function finish() {
    if (state === 'done') return; state = 'done';
    window.scrollTo(0, 0);
    html.classList.remove('intro');
    ov.classList.add('out');
    var box = document.querySelector('#app .cat-box');
    if (live && box) {
      A.Cat.gift('end');
      var a = rectOf(gift), b = rectOf(box), s = b.width / a.width;
      gift.style.transformOrigin = '0 0';
      var anim = gift.animate([
        { transform: 'translate(0,0) scale(1)' },
        { transform: 'translate(' + ((b.left - a.left) * .5) + 'px,' + ((b.top - a.top) * .5 - Math.min(140, a.height * .22)) + 'px) scale(' + ((1 + s) / 2) + ')', offset: .5 },
        { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + s + ')' }
      ], { duration: 520, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
      anim.onfinish = function () { A.Cat.giveBack(); SND.pop(); close(); };
    } else { A.Cat.giveBack(); close(); }
  }
  function close() {
    if (!ov.parentNode) return;
    html.classList.remove('intro');
    ov.classList.add('gone');
    setTimeout(function () { snowStop(); removeEventListener('resize', place); if (ov.parentNode) ov.parentNode.removeChild(ov); }, 480);
    try { sessionStorage.setItem('bs-intro', '1'); } catch (e) { }
  }

  ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-in]');
    if (b && b.dataset.in === 'snd') { var v = !SND.isOn(); SND.set(v); b.setAttribute('aria-pressed', v); A.syncSound && A.syncSound(); return; }
    if (state === 'idle') open();
  });
  document.addEventListener('keydown', function (e) {
    if (!ov.parentNode || state !== 'idle') return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    if (e.key === 'Escape') { state = 'done'; A.Cat.giveBack(); close(); }
  });
  setTimeout(function () { try { ov.querySelector('.in-open').focus({ preventScroll: true }); } catch (e) { } }, 50);
})();
