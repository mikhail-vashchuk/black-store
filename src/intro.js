/* BLACK STORE — вхід: світло у вітрині.
   Сайт відкривається ще в темряві: ледь видно полиці й картки, на полиці світяться золоті очі чорного кота.
   Один дотик «Увімкнути світло»: клац вимикача, лампи загоряються з мерехтінням, гірлянда вмикається
   лампочка за лампочкою, кіт на полиці — вже у світлі. Це той самий перший екран, просто при світлі.
   Близько пів секунди. Раз за сесію. */
(function () {
  var A = window.BSApp; if (!A) return;
  var html = document.documentElement;
  if (!html.classList.contains('intro')) return;
  var R = A.R, t = function (k, v) { return R.t(k, v); };
  var SND = window.BSSound;
  window.scrollTo(0, 0);

  var open = A.isOpen(), h = A.hour();
  var st = t(open ? 'status_open' : (h < 10 ? 'status_before' : 'status_after'));
  var ov = document.createElement('div');
  ov.id = 'intro'; ov.className = 'lt-ov';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t('intro_lights'));
  ov.innerHTML =
    '<div class="lt-dark" aria-hidden="true"></div>' +
    '<button type="button" class="in-snd" data-in="snd" aria-pressed="' + SND.isOn() + '" aria-label="' + R.esc(t('sound_label')) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="w1" d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path class="w2" d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button>' +
    '<div class="lt-foot"><button type="button" class="lt-go" data-in="go"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><rect class="lt-knob" x="9.6" y="6" width="4.8" height="6.4" rx="1.2" fill="currentColor"/></svg><span>' + R.esc(t('intro_lights')) + '</span></button>' +
    '<p class="lt-st' + (open ? ' is-open' : '') + '"><b class="dot"></b>' + R.esc(st) + '</p></div>';
  document.body.appendChild(ov);

  /* кіт лишається на своїй полиці; на час темряви його полотно лежить над затемненням,
     щоб світилися тільки очі */
  var holder = document.createElement('div'); holder.className = 'lt-cat'; ov.appendChild(holder);
  var box = document.querySelector('#app .cat-box'), live = false, state = 'dark';
  function place() {
    if (!box) return;
    var r = box.getBoundingClientRect();
    holder.style.left = r.left + 'px'; holder.style.top = r.top + 'px'; holder.style.width = r.width + 'px'; holder.style.height = r.height + 'px';
    if (live) A.Cat.resize(r.width);
  }
  place(); addEventListener('resize', place);
  var placeT = setInterval(place, 300);                  // шрифти й картинки ще можуть зсунути полицю
  requestAnimationFrame(function () { ov.classList.add('on'); });

  /* очі відкриваються в темряві, щойно 3D-кіт готовий */
  function goLive() {
    if (live || state !== 'dark' || !box) return;
    var r = box.getBoundingClientRect();
    place();
    if (!A.Cat.borrow(holder, r.width)) return;
    live = true; A.Cat.night(1);
    requestAnimationFrame(function () { holder.classList.add('live'); });
  }
  A.Cat.onReady(goLive);

  /* ---------- вмикаємо світло ---------- */
  function lightsOn() {
    if (state !== 'dark') return; state = 'on';
    clearInterval(placeT); place();
    SND.unlock(); SND.lights();
    if (!live) goLive();
    ov.classList.add('flick');
    html.classList.add('lights-on');
    html.classList.remove('intro');
    /* лампи загоряються не одразу: коротке мерехтіння, у такт з ним — світло на коті */
    var steps = [[0, .7], [45, .15], [95, .8], [150, .1], [215, .55], [330, 0]];
    if (live) steps.forEach(function (s) { setTimeout(function () { A.Cat.night(s[1]); }, s[0]); });
    /* гірлянда: лампочка за лампочкою, зліва направо */
    var bulbs = document.querySelectorAll('#app .garland .b');
    for (var i = 0; i < bulbs.length; i++) bulbs[i].style.setProperty('--on', (0.18 + i * 0.012).toFixed(3) + 's');
    setTimeout(function () { if (live) A.Cat.tap(); }, 380);
    setTimeout(done, 520);
  }
  function done() {
    if (state === 'done') return; state = 'done';
    place();
    A.Cat.giveBack();
    ov.classList.add('gone');
    setTimeout(function () { removeEventListener('resize', place); if (ov.parentNode) ov.parentNode.removeChild(ov); html.classList.remove('lights-on'); }, 1400);
    try { sessionStorage.setItem('bs-intro', '1'); } catch (e) { }
  }

  ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-in]');
    if (b && b.dataset.in === 'snd') { var v = !SND.isOn(); SND.set(v); b.setAttribute('aria-pressed', v); A.syncSound && A.syncSound(); return; }
    lightsOn();
  });
  document.addEventListener('keydown', function (e) {
    if (state !== 'dark') return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); lightsOn(); }
  });
  setTimeout(function () { try { ov.querySelector('.lt-go').focus({ preventScroll: true }); } catch (e) { } }, 60);
})();
