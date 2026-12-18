/* BLACK STORE — вхід: вивіска.
   Вечір на Маріупольській: загоряється вивіска BLACK STORE (справжній логотип магазину), на ній сидить чорний кіт.
   Один дотик «Увійти»: вивіска спалахує, ми проходимо крізь неї в магазин, кіт зістрибує на своє місце біля підбору.
   Близько секунди. Раз за сесію. */
(function () {
  var A = window.BSApp; if (!A) return;
  var html = document.documentElement;
  if (!html.classList.contains('intro')) return;
  var R = A.R, t = function (k, v) { return R.t(k, v); };
  var winter = html.classList.contains('winter');
  var SND = window.BSSound;

  /* ---------- вивіска: рамка, BLACK STORE, рисочка і SERVICE — як на логотипі магазину ---------- */
  var FONT = 'font-family="Montserrat Variable,Montserrat,sans-serif"';
  var SIGN = '<svg class="sg" viewBox="0 0 620 200" aria-hidden="true">' +
    '<defs><filter id="sgGlow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    '<g class="sg-lit" filter="url(#sgGlow)">' +
    '<rect class="sg-frame" x="12" y="40" width="596" height="112" fill="none" stroke="#F7F6F2" stroke-width="3" pathLength="1"/>' +
    '<text class="sg-word" x="310" y="111" text-anchor="middle" ' + FONT + ' font-size="46" font-weight="500" fill="#F7F6F2" textLength="500" lengthAdjust="spacing">BLACK STORE</text>' +
    '</g>' +
    '<g class="sg-sub"><path class="sg-dash" d="M448 183.5h44" stroke="#A9A7A0" stroke-width="2"/>' +
    '<text x="608" y="189" text-anchor="end" ' + FONT + ' font-size="17" font-weight="500" fill="#A9A7A0" textLength="104" lengthAdjust="spacing">SERVICE</text></g>' +
    '<circle class="sg-spark" r="4" fill="#fff"><animateMotion dur="1s" begin="indefinite" fill="freeze" path="M12 40H608V152H12V40" keyPoints="0;1" keyTimes="0;1" calcMode="linear"/></circle>' +
    '</svg>';

  var ov = document.createElement('div');
  ov.id = 'intro'; ov.className = 'intro-ov';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'BLACK STORE');
  ov.innerHTML =
    '<div class="in-bg" aria-hidden="true"></div>' +
    '<canvas class="in-snow" aria-hidden="true"></canvas>' +
    '<button type="button" class="in-snd" data-in="snd" aria-pressed="' + SND.isOn() + '" aria-label="' + R.esc(t('sound_label')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="w1" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>' +
    '<div class="in-sign"><div class="in-halo" aria-hidden="true"></div>' + SIGN + '</div>' +
    '<div class="in-cat"><img class="in-cat-img" alt="" src="' + R.esc(A.catPng) + '"></div>' +
    '<div class="in-foot"><p class="in-place">' + R.esc(t('intro_place')) + '</p>' +
    '<button type="button" class="in-go" data-in="go">' + R.esc(t('intro_enter')) + '</button></div>';
  document.body.appendChild(ov);

  var sign = ov.querySelector('.in-sign'), svg = sign.querySelector('.sg'), cat = ov.querySelector('.in-cat'), G = A.Cat.G;
  var live = false, state = 'idle', S = 0;

  /* кіт сидить на верхньому краї рамки, ближче до правого кута — як знак біля логотипа */
  function place() {
    var vw = innerWidth, vh = innerHeight, foot = ov.querySelector('.in-foot');
    var fh = foot.offsetHeight || 110, gap = Math.max(36, Math.min(80, vh * 0.07));
    var W = Math.min(vw * 0.86, 720, vh * 1.05), k, h, Sc, top;
    for (var i = 0; i < 6; i++) {                       // зменшуємо, доки все вміщається по висоті
      k = W / 620; h = 200 * k; Sc = Math.max(140, 232 * k);
      var need = 0.81 * Sc + 40 * k;                      // від верху кота до верхнього краю рамки
      top = Math.max(vh * 0.44 - h / 2, 58 + need - 40 * k);
      if (top + h + gap + fh <= vh - 20 || W < 260) break;
      W *= 0.9;
    }
    sign.style.width = W + 'px'; sign.style.left = (vw - W) / 2 + 'px'; sign.style.top = top + 'px';
    foot.style.top = (top + h + gap) + 'px'; foot.style.bottom = 'auto';
    var topY = top + 40 * k, catX = (vw - W) / 2 + 466 * k;
    S = Math.round(Sc);
    cat.style.width = cat.style.height = S + 'px';
    cat.style.left = (catX - S * G.x) + 'px'; cat.style.top = (topY - S * G.y + 1.5 * k) + 'px';
    if (live) A.Cat.resize(S);
  }
  place(); addEventListener('resize', place);

  /* ---------- запалювання вивіски ---------- */
  requestAnimationFrame(function () {
    ov.classList.add('on');
    var am = ov.querySelector('animateMotion'); setTimeout(function () { try { am.beginElement(); } catch (e) { } }, 250);
    setTimeout(function () { ov.classList.add('lit'); }, 1250);
  });

  /* живий 3D-кіт, щойно завантажиться: дивиться на людину, кліпає, ворушить вухами */
  function goLive() {
    if (live || state !== 'idle') return;
    if (!A.Cat.borrow(cat, S)) return;
    live = true; A.Cat.shadow(false);
    requestAnimationFrame(function () { requestAnimationFrame(function () { cat.classList.add('live'); }); });
  }
  A.Cat.onReady(goLive);

  /* ---------- сніг (взимку), рідкий ---------- */
  var snowStop = function () { };
  if (winter) (function () {
    var cv = ov.querySelector('.in-snow'), x = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), fl = [], raf = 0, last = 0;
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var N = Math.round(Math.min(90, W * H / 9000));
    for (var i = 0; i < N; i++) fl.push({ x: Math.random() * W, y: Math.random() * H, r: .5 + Math.pow(Math.random(), 2.4) * 2, v: 9 + Math.random() * 18, s: Math.random() * 6.28, a: .18 + Math.random() * .4 });
    function fr(now) {
      raf = requestAnimationFrame(fr); var dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
      x.clearRect(0, 0, W, H); x.fillStyle = '#fff';
      for (var i = 0; i < fl.length; i++) {
        var f = fl[i]; f.y += f.v * dt * (0.5 + f.r * .35); f.s += dt * .8; f.x += Math.sin(f.s) * dt * 8;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        x.globalAlpha = f.a; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill();
      }
    }
    raf = requestAnimationFrame(fr);
    snowStop = function () { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  })();

  /* ---------- один дотик: крізь вивіску — в магазин ---------- */
  function rectOf(el) { return el.getBoundingClientRect(); }
  function enter() {
    if (state !== 'idle') return; state = 'go';
    SND.unlock(); SND.enter();
    if (!live) goLive();
    window.scrollTo(0, 0);
    html.classList.remove('intro');
    ov.classList.add('go');
    var box = document.querySelector('#app .cat-box');
    if (live) A.Cat.jump();
    if (box) {
      var a = rectOf(cat), b = rectOf(box), s = b.width / a.width;
      cat.style.transformOrigin = '0 0';
      var anim = cat.animate([
        { transform: 'translate(0,0) scale(1)' },
        { transform: 'translate(' + ((b.left - a.left) * .5) + 'px,' + ((b.top - a.top) * .5 - Math.min(90, a.height * .35)) + 'px) scale(' + ((1 + s) / 2) + ')', offset: .45 },
        { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + s + ')' }
      ], { duration: 640, delay: 60, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
      anim.onfinish = done;
    } else setTimeout(done, 500);
    setTimeout(done, 1600);                                         // запобіжник
  }
  function done() {
    if (state === 'done') return; state = 'done';
    A.Cat.giveBack();
    html.classList.remove('intro');
    ov.classList.add('gone');
    setTimeout(function () { snowStop(); removeEventListener('resize', place); if (ov.parentNode) ov.parentNode.removeChild(ov); }, 420);
    try { sessionStorage.setItem('bs-intro', '1'); } catch (e) { }
  }

  ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-in]');
    if (b && b.dataset.in === 'snd') { var v = !SND.isOn(); SND.set(v); b.setAttribute('aria-pressed', v); A.syncSound && A.syncSound(); return; }
    enter();
  });
  document.addEventListener('keydown', function (e) {
    if (!ov.parentNode || state !== 'idle') return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); enter(); }
  });
  setTimeout(function () { try { ov.querySelector('.in-go').focus({ preventScroll: true }); } catch (e) { } }, 60);
})();
