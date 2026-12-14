/* Beda · wearbeda.com */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  // Navigation takes the colour of the section beneath it.
  var nav = document.getElementById('nav');
  var themed = Array.prototype.slice.call(document.querySelectorAll('[data-theme]'));
  function paintNav() {
    var y = nav.offsetHeight / 2, theme = 'dark';
    for (var i = 0; i < themed.length; i++) {
      var r = themed[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { theme = themed[i].getAttribute('data-theme'); break; }
    }
    nav.classList.toggle('on-light', theme === 'light');
  }
  var queued = false;
  addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; paintNav(); });
  }, { passive: true });
  addEventListener('resize', paintNav);
  paintNav();

  // Sections ease in as they arrive.
  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    each('.reveal', function (el) { io.observe(el); });
  } else {
    each('.reveal', function (el) { el.classList.add('in'); });
  }

  // The Accent film plays only while it's on screen, and never when motion is reduced.
  var film = document.querySelector('video.turn');
  if (film && hasIO && !reduce) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          film.preload = 'auto';
          var p = film.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          film.pause();
        }
      });
    }, { threshold: 0.2 }).observe(film);
  }

  // Inside the Accent: pointing at a part lights up its number, dot and leader line.
  function light(part) {
    each('.tag, .pin, .leaders line', function (el) { el.classList.toggle('on', el.getAttribute('data-part') === part); });
  }
  each('.parts li', function (li) {
    var part = li.getAttribute('data-part');
    li.addEventListener('mouseenter', function () { light(part); });
    li.addEventListener('mouseleave', function () { light(null); });
    li.addEventListener('click', function () { light(part); });
  });

  // Wear it your way: piece, bead colour, and stone for the Wrist.
  var names = { strand: ['The Strand', 'Necklace'], wrist: ['The Wrist', "Men's bracelet"], wrap: ['The Wrap', 'Bracelet'], drop: ['The Drop', 'Pendant'] };
  var beads = { kohl: 'Kohl', shell: 'Shell', cobalt: 'Cobalt' };
  var stones = { onyx: 'Onyx', wood: 'Wood', lava: 'Lava' };
  var img = document.getElementById('wear-img');
  var selection = document.getElementById('selection');
  var swatches = document.getElementById('swatches');
  var stoneSet = document.getElementById('stones');
  function picked(name) { var c = document.querySelector('input[name=' + name + ']:checked'); return c ? c.value : null; }
  function file(form, palette, stone) {
    var f = form === 'drop' ? 'f-drop' : form === 'wrist' ? 'f-wrist-' + stone : 'f-' + form + '-' + palette;
    return 'assets/img/' + f + '.webp?v=20261207c';
  }
  function showPiece() {
    var form = picked('form'), palette = picked('palette'), stone = picked('stone');
    var wrist = form === 'wrist', drop = form === 'drop';
    swatches.hidden = wrist;
    stoneSet.hidden = !wrist;
    swatches.disabled = drop;
    var finish = wrist ? stones[stone] : drop ? 'Fine cord' : beads[palette] + ' beads';
    var label = names[form][0] + ' · ' + names[form][1] + ' · ' + finish;
    selection.textContent = label;
    var next = new Image();
    next.onload = function () { img.src = next.src; img.alt = label.replace(/ · /g, ', ') + ', laid flat with the Accent at the front.'; };
    next.src = file(form, palette, stone);
  }
  each('input[name=form], input[name=palette], input[name=stone]', function (r) { r.addEventListener('change', showPiece); });
  // "Join for the Wrist" goes to the waitlist with the men's bracelet already picked.
  var joinWrist = document.getElementById('join-wrist');
  if (joinWrist) joinWrist.addEventListener('click', function () {
    var choice = document.querySelector('input[name=piece][value="Men\'s bracelet"]');
    if (choice) choice.checked = true;
  });
  var wear = document.getElementById('wear');
  if (wear && hasIO) {
    var warm = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      warm.disconnect();
      ['strand', 'wrap'].forEach(function (f) { Object.keys(beads).forEach(function (p) { (new Image()).src = file(f, p); }); });
      Object.keys(stones).forEach(function (s) { (new Image()).src = file('wrist', null, s); });
      (new Image()).src = file('drop');
    }, { rootMargin: '600px 0px' });
    warm.observe(wear);
  }

  // Hero status light: two quick on/off switches on load, then a slow tour of the states.
  // The CSS (.hero[data-light=...]) draws each state; the caption names it.
  var hero = document.getElementById('top');
  var heroName = document.getElementById('hero-state-name');
  if (hero && heroName && !reduce) {
    var lightNames = { listening: 'Listening', recording: 'Recording', thinking: 'Thinking', charging: 'Charging', idle: 'Idle' };
    var intro = [['listening', 1200], ['idle', 1000], ['listening', 1000], ['idle', 1000]];
    var loop = [['listening', 4500], ['recording', 4400], ['thinking', 5600], ['listening', 2500],
                ['idle', 4000], ['charging', 6400], ['idle', 3000]];
    var caption = heroName.parentNode, step = 0, heroTimer = null, inView = true;
    var showLight = function (s) {
      hero.setAttribute('data-light', s);
      if (heroName.textContent === lightNames[s]) return;
      caption.classList.add('swap');
      setTimeout(function () { heroName.textContent = lightNames[s]; caption.classList.remove('swap'); }, 250);
    };
    var next = function () {
      heroTimer = null;
      if (!inView || document.hidden) return;
      var quick = step < intro.length, item = quick ? intro[step] : loop[(step - intro.length) % loop.length];
      hero.classList.toggle('quick', quick);
      showLight(item[0]);
      step++;
      heroTimer = setTimeout(next, item[1]);
    };
    var resume = function () { if (!heroTimer && inView && !document.hidden) next(); };
    document.addEventListener('visibilitychange', resume);
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        resume();
      }).observe(hero);
    } else {
      resume();
    }
  }

  // Status light: cycle through the states while on screen, until someone picks one.
  var view = document.getElementById('status-view');
  var desc = document.getElementById('state-desc');
  if (view) {
    var texts = {
      listening: 'Listening: a steady glow while it hears you.',
      recording: 'Recording: a slow pulse for as long as it records.',
      thinking: 'Thinking: a soft shimmer while your assistant works.',
      charging: 'Charging: a gentle breath on the dock.',
      idle: 'Idle: off. Nothing is listening.'
    };
    var order = Object.keys(texts), at = 0, timer = null, chosen = false;
    var setState = function (s) { view.setAttribute('data-state', s); desc.textContent = texts[s]; };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    each('input[name=state]', function (r) {
      r.addEventListener('change', function () { chosen = true; stop(); desc.setAttribute('aria-live', 'polite'); setState(r.value); });
    });
    desc.setAttribute('aria-live', 'off');
    if (hasIO && !reduce) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting && !chosen && !timer) {
          timer = setInterval(function () {
            at = (at + 1) % order.length;
            document.querySelector('input[name=state][value=' + order[at] + ']').checked = true;
            setState(order[at]);
          }, 3200);
        } else if (!entries[0].isIntersecting) {
          stop();
        }
      }, { threshold: 0.4 }).observe(view);
    }
  }

  // Still beads: show the bead at rest, or the soft color it shows after a touch. One color at a time.
  var still = document.getElementById('still-view');
  var toneDesc = document.getElementById('tone-desc');
  if (still) {
    var tones = {
      rest: 'At rest: pale and quiet, simply a bead.',
      cobalt: 'After a touch: a soft cobalt color inside the stone.',
      saffron: 'After a touch: a soft saffron color inside the stone.'
    };
    each('input[name=tone]', function (r) {
      r.addEventListener('change', function () { still.setAttribute('data-tone', r.value); toneDesc.textContent = tones[r.value]; });
    });
  }

  // Waitlist ----------------------------------------------------------------
  var form = document.getElementById('join-form');
  if (!form || !window.fetch || !window.URLSearchParams) return; // Without these, the form posts normally.

  // Signups go to Firestore (Firebase project kedo-f2b75, collection beda_waitlist), and only
  // from the real site. Anywhere else (a preview, a file opened on your computer) the form
  // shows its success state without sending anything. Add ?live=1 to test from elsewhere.
  var host = location.hostname;
  var live = /(^|\.)wearbeda\.com$/.test(host) || /\.github\.io$/.test(host) ||
    new URLSearchParams(location.search).get('live') === '1';
  var FIRESTORE = {
    project: 'kedo-f2b75',
    key: 'AIzaSyBIMRdQeVBVsi2OqIOjyrID1Sjba4YBBlk', // Public web key; the Firestore rules decide what's allowed.
    collection: 'beda_waitlist'
  };
  function newId() {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', id = '';
    var bytes = new Uint8Array(20);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    for (var i = 0; i < bytes.length; i++) id += chars[bytes[i] % chars.length];
    return id;
  }
  function saveSignup() {
    var db = 'projects/' + FIRESTORE.project + '/databases/(default)/documents';
    var piece = form.querySelector('input[name=piece]:checked');
    var interest = form.querySelector('input[name=interest]:checked');
    return fetch('https://firestore.googleapis.com/v1/' + db + ':commit?key=' + FIRESTORE.key, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{
        update: {
          name: db + '/' + FIRESTORE.collection + '/' + newId(),
          fields: {
            email: { stringValue: email.value.toLowerCase() },
            piece: { stringValue: piece ? piece.value : '' },
            interest: { stringValue: interest ? interest.value : '' },
            source: { stringValue: form.elements.source.value }
          }
        },
        currentDocument: { exists: false },
        updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }]
      }] })
    });
  }

  var email = form.elements.email;
  var error = document.getElementById('email-error');
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type=submit]');
  var joined = document.getElementById('joined');
  form.noValidate = true;

  // Note where a visitor came from when the link says so, e.g. wearbeda.com/?utm_source=instagram
  var params = new URLSearchParams(location.search);
  var source = params.get('utm_source') || params.get('ref') || '';
  if (!source && document.referrer) {
    try { var ref = new URL(document.referrer).hostname; if (ref !== host) source = ref; } catch (e) {}
  }
  form.elements.source.value = source.slice(0, 80);

  // Every "Join the waitlist" link lands on the email field.
  each('a[href="#join"]', function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      document.getElementById('join').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(function () { (form.hidden ? joined : email).focus({ preventScroll: true }); }, reduce ? 0 : 500);
    });
  });

  function showError(message) {
    error.textContent = message;
    email.setAttribute('aria-invalid', message ? 'true' : 'false');
  }
  email.addEventListener('input', function () { if (error.textContent) showError(''); });

  // Both questions are optional, so a second tap clears the choice.
  each('input[name=piece], input[name=interest]', function (radio) {
    function remember() { radio.dataset.was = radio.checked ? '1' : ''; }
    radio.addEventListener('pointerdown', remember);
    radio.addEventListener('keydown', function (e) { if (e.key === ' ') remember(); });
    radio.addEventListener('click', function () {
      if (radio.dataset.was === '1') radio.checked = false;
      radio.dataset.was = '';
    });
  });

  function busy(on) {
    button.disabled = on;
    button.textContent = on ? 'Joining…' : 'Join the waitlist';
    form.setAttribute('aria-busy', on ? 'true' : 'false');
  }
  function done(preview) {
    form.hidden = true;
    joined.hidden = false;
    document.getElementById('preview-note').hidden = !preview;
    joined.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    var value = email.value.trim();
    email.value = value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      showError(value ? 'Enter an email like name@example.com.' : 'Enter your email to join.');
      email.focus();
      return;
    }
    busy(true);
    if (!live) { setTimeout(function () { busy(false); done(true); }, 400); return; }
    if (form.elements['bot-field'].value) { busy(false); done(false); return; } // A bot filled the hidden field.
    saveSignup().then(function (res) {
      if (!res.ok) throw new Error('Status ' + res.status);
      busy(false);
      done(false);
    }).catch(function () {
      busy(false);
      status.textContent = "We couldn't add you just now. Please try again in a moment.";
    });
  });

  // Share, with the source marked so shared signups show up in the list.
  var shareStatus = document.getElementById('share-status');
  document.getElementById('share').addEventListener('click', function () {
    var url = 'https://wearbeda.com/?utm_source=share';
    if (navigator.share) {
      navigator.share({ title: 'Beda', text: 'Beads with intelligence. The Beda waitlist is open.', url: url }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { shareStatus.textContent = 'Link copied.'; },
        function () { shareStatus.textContent = url; });
    } else {
      shareStatus.textContent = url;
    }
  });
})();
