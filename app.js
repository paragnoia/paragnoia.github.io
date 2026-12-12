(function () {
  var store = {
    get: function (k, d) {
      try {
        var v = localStorage.getItem(k);
        return v ? JSON.parse(v) : d;
      } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { return false; }
    }
  };

  window.PG = { store: store };

  var themeBtn = document.getElementById('themeBtn');
  var savedTheme = store.get('pg_theme_v2', null);
  if (savedTheme === 'amber' || savedTheme === 'green') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'amber' ? 'green' : 'amber';
      document.documentElement.setAttribute('data-theme', next);
      store.set('pg_theme_v2', next);
    });
  }

  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var clock = document.getElementById('clock');
  if (clock) {
    var tick = function () {
      var d = new Date();
      var p = function (n) { return n < 10 ? '0' + n : '' + n; };
      clock.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    };
    tick();
    setInterval(tick, 1000);
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var typed = document.querySelector('[data-typed]');
  if (typed) {
    var phrase = typed.getAttribute('data-typed');
    if (reduce || !phrase) {
      typed.textContent = phrase || typed.textContent;
    } else {
      var i = 0;
      var cursor = document.createElement('span');
      cursor.className = 'cursor';
      typed.textContent = '';
      typed.appendChild(cursor);
      var step = function () {
        if (i <= phrase.length) {
          cursor.remove();
          typed.textContent = phrase.slice(0, i);
          typed.appendChild(cursor);
          i++;
          setTimeout(step, 32);
        }
      };
      step();
    }
  }

  document.addEventListener('keydown', function (e) {
    var t = document.querySelector('[data-slash-focus]');
    if (!t) return;
    if (e.key === '/' && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      t.focus();
      t.scrollIntoView({ block: 'center' });
    }
  });
})();
