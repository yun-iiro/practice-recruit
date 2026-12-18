(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initLoader() {
    var loader = document.getElementById('loader');
    if (!loader) return;

    if (reducedMotion) {
      loader.remove();
      return;
    }

    var bar = document.getElementById('loader-bar');
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;

      if (bar) {
        bar.style.width = getComputedStyle(bar).width;
        void bar.offsetWidth;
        bar.classList.add('is-done');
        bar.style.width = '';
      }

      setTimeout(function () {
        loader.classList.add('is-hidden');
        document.dispatchEvent(new CustomEvent('loader:hide'));
        loader.addEventListener('transitionend', function () {
          loader.remove();
        }, { once: true });
        setTimeout(function () { loader.remove(); }, 1200);
      }, 250);
    }

    if (document.readyState === 'complete') {
      finish();
    } else {
      window.addEventListener('load', finish, { once: true });
    }

    setTimeout(finish, 8000);
  }

  function initHeaderScroll() {
    var header = document.getElementById('header');
    if (!header) return;

    var ticking = false;
    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function initMenu() {
    var header = document.getElementById('header');
    var toggle = document.getElementById('menu-toggle');
    var label = document.getElementById('menu-toggle-label');
    var nav = document.getElementById('global-nav');
    var main = document.querySelector('main');
    if (!header || !toggle || !nav) return;

    var pcQuery = window.matchMedia('(min-width: 1080px)');

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'メニューを閉じる' : 'メニューを開く';
      header.classList.toggle('is-open', open);
      document.body.classList.toggle('is-menu-open', open);
      if (main) main.inert = open;
    }

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });

    pcQuery.addEventListener('change', function (e) {
      if (e.matches) setOpen(false);
    });
  }

  function freezeSvgImage(img) {
    function draw() {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      var scale = 2;
      var canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      canvas.className = img.className;
      canvas.setAttribute('aria-hidden', 'true');
      try {
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        img.replaceWith(canvas);
      } catch (err) {
      }
    }
    if (img.complete && img.naturalWidth) {
      draw();
    } else {
      img.addEventListener('load', draw, { once: true });
    }
  }

  function initReducedMotion() {
    if (!reducedMotion) return;
    document.querySelectorAll('.fv__illust-img, .use-card__visual img, .saiseki__figure img, .work-illust img, .recruit-cta__town-img').forEach(freezeSvgImage);
  }

  function initCatchcopy() {
    var title = document.querySelector('.fv__title');
    if (!title || reducedMotion) return;

    var full = '';
    var i = 0;
    title.querySelectorAll('.fv__title-line').forEach(function (line) {
      var text = line.textContent.trim();
      full += text;
      line.textContent = '';
      line.setAttribute('aria-hidden', 'true');
      Array.from(text).forEach(function (ch) {
        var span = document.createElement('span');
        span.className = 'fv__char';
        span.textContent = ch;
        span.style.setProperty('--i', i++);
        line.appendChild(span);
      });
    });
    var sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = full;
    title.insertBefore(sr, title.firstChild);
    title.classList.add('is-ready');

    var started = false;
    function start() {
      if (started) return;
      started = true;
      title.classList.add('is-animated');
    }
    if (!document.getElementById('loader')) {
      start();
    } else {
      document.addEventListener('loader:hide', start, { once: true });
      setTimeout(start, 6000);
    }
  }

  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      var batch = entries
        .filter(function (entry) { return entry.isIntersecting; })
        .map(function (entry) { return entry.target; })
        .sort(function (a, b) {
          return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
        });

      batch.forEach(function (el, i) {
        el.style.setProperty('--reveal-delay', (i * 0.15) + 's');
        el.classList.add('is-visible');
        observer.unobserve(el);
      });
    }, { rootMargin: '0px 0px -12% 0px' });

    items.forEach(function (el) { observer.observe(el); });
  }

  function initFactoryStack() {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.factory'));
    if (!cards.length) return;

    function update() {
      var tops = [];
      var bottom = 0;
      cards.forEach(function (card) {
        card.style.top = '';
        card.style.minHeight = '';
      });
      cards.forEach(function (card, i) {
        tops[i] = parseFloat(getComputedStyle(card).top) || 0;
        bottom = Math.max(bottom, tops[i] + card.offsetHeight);
      });
      var limit = window.innerHeight - 16;
      if (bottom > limit) {
        var shift = limit - bottom;
        tops = tops.map(function (t) { return t + shift; });
        bottom = limit;
      }
      cards.forEach(function (card, i) {
        card.style.top = tops[i] + 'px';
        card.style.minHeight = (bottom - tops[i]) + 'px';
      });
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
  }

  function initCollage() {
    var items = document.querySelectorAll('.voice-hero');
    if (!items.length) return;

    if (reducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -25% 0px' });
    items.forEach(function (el) { observer.observe(el); });
  }

  function initModals() {
    var openers = document.querySelectorAll('[data-modal-open]');
    if (!openers.length) return;

    openers.forEach(function (btn) {
      var dialog = document.getElementById(btn.getAttribute('data-modal-open'));
      if (!dialog || typeof dialog.showModal !== 'function') return;

      function closeModal() {
        if (dialog.open) dialog.close();
        document.documentElement.classList.remove('has-modal');
        btn.focus();
      }

      btn.addEventListener('click', function () {
        dialog.showModal();
        document.documentElement.classList.add('has-modal');
      });

      if (dialog.dataset.modalReady) return;
      dialog.dataset.modalReady = '1';

      dialog.querySelectorAll('[data-modal-close]').forEach(function (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
      });
      dialog.addEventListener('click', function (e) {
        if (e.target === dialog) closeModal();
      });
      dialog.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeModal();
        }
      });
      dialog.addEventListener('close', function () {
        document.documentElement.classList.remove('has-modal');
      });
    });
  }

  function initAccordions() {
    document.querySelectorAll('[data-accordion]').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        panel.hidden = !open;
        var label = btn.querySelector('span');
        if (label && btn.dataset.labelOpen) label.textContent = open ? btn.dataset.labelOpen : btn.dataset.labelClosed;
      });
    });
  }

  function initCountUp() {
    var nums = document.querySelectorAll('[data-count]');
    if (!nums.length || !('IntersectionObserver' in window)) return;
    if (reducedMotion) return;

    function run(el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var start = null;
      var dur = 1200;
      function step(t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        run(entry.target);
      });
    }, { rootMargin: '0px 0px -15% 0px' });

    nums.forEach(function (el) {
      el.textContent = '0';
      observer.observe(el);
    });
  }

  function initPrint() {
    document.querySelectorAll('[data-print]').forEach(function (btn) {
      btn.addEventListener('click', function () { window.print(); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initLoader();
    initHeaderScroll();
    initMenu();
    initReducedMotion();
    initCatchcopy();
    initReveal();
    initFactoryStack();
    initCollage();
    initModals();
    initAccordions();
    initCountUp();
    initPrint();
  });
})();
