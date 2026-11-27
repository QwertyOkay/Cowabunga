/* Cowabunga — home page interactions (no jQuery):
   portfolio grid with "show more", photo lightbox, paintings carousel,
   FAQ deep links and the back-to-top button. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  function toArray(list) {
    return Array.prototype.slice.call(list);
  }

  /* ---------- Portfolio grid: whole rows only, "show more" adds a batch ---------- */
  var grid = document.querySelector('[data-works]');
  var links = grid ? toArray(grid.querySelectorAll('a')) : [];

  if (grid) {
    var items = toArray(grid.children);
    var moreButton = document.querySelector('[data-works-more]');
    var moreCount = document.querySelector('[data-works-count]');
    var shown = 0;

    var columns = function () {
      var template = getComputedStyle(grid).gridTemplateColumns;
      var count = template && template !== 'none' ? template.split(' ').filter(Boolean).length : 2;
      return count || 2;
    };

    // 2 columns → 8 photos, 3 → 9, 4 → 12: the visible block always ends on a full row
    var batchSize = function () {
      var cols = columns();
      return cols * (cols === 2 ? 4 : 3);
    };

    var render = function (animate) {
      items.forEach(function (item, i) {
        var hide = i >= shown;
        if (!hide && animate && item.classList.contains('is-collapsed')) item.classList.add('is-new');
        item.classList.toggle('is-collapsed', hide);
      });
      var rest = items.length - shown;
      if (moreButton) moreButton.hidden = rest <= 0;
      if (moreCount) moreCount.textContent = rest > 0 ? '+' + rest : '';
    };

    shown = Math.min(items.length, batchSize());
    render(false);

    if (moreButton) {
      moreButton.addEventListener('click', function () {
        var firstNew = items[shown];
        shown = Math.min(items.length, shown + batchSize());
        render(true);
        var link = firstNew && firstNew.querySelector('a');
        if (link) link.focus({ preventScroll: true });
      });
    }
  }

  /* ---------- Lightbox ---------- */
  var box = document.querySelector('[data-lightbox]');

  if (box && links.length) {
    var image = box.querySelector('[data-lb-img]');
    var counter = box.querySelector('[data-lb-counter]');
    var closeButton = box.querySelector('[data-lb-close]');
    var prevButton = box.querySelector('[data-lb-prev]');
    var nextButton = box.querySelector('[data-lb-next]');
    var focusables = [closeButton, prevButton, nextButton];
    var index = 0;
    var lastFocus = null;
    var touchX = null;
    var touchY = null;

    var srcAt = function (i) {
      return links[(i + links.length) % links.length].getAttribute('href');
    };

    var show = function (i) {
      index = (i + links.length) % links.length;
      var src = srcAt(index);
      var thumb = links[index].querySelector('img');
      counter.textContent = index + 1 + ' / ' + links.length;
      image.classList.add('is-loading');

      var loader = new Image();
      loader.onload = loader.onerror = function () {
        if (srcAt(index) !== src) return; // the visitor already moved on
        image.src = src;
        image.alt = thumb ? thumb.alt : '';
        image.classList.remove('is-loading');
      };
      loader.src = src;

      // warm up the neighbours so arrows and swipes feel instant
      new Image().src = srcAt(index + 1);
      new Image().src = srcAt(index - 1);
    };

    var open = function (i) {
      lastFocus = document.activeElement;
      box.classList.add('is-open');
      box.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('lb-open');
      show(i);
      closeButton.focus({ preventScroll: true });
    };

    var close = function () {
      box.classList.remove('is-open');
      box.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('lb-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };

    links.forEach(function (link, i) {
      link.addEventListener('click', function (event) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(i);
      });
    });

    closeButton.addEventListener('click', close);
    prevButton.addEventListener('click', function () {
      show(index - 1);
    });
    nextButton.addEventListener('click', function () {
      show(index + 1);
    });

    // A click on the dark backdrop (not on the photo or buttons) closes
    box.addEventListener('click', function (event) {
      if (event.target === box || event.target.hasAttribute('data-lb-stage')) close();
    });

    document.addEventListener('keydown', function (event) {
      if (!box.classList.contains('is-open')) return;
      if (event.key === 'Escape') {
        close();
      } else if (event.key === 'ArrowLeft') {
        show(index - 1);
      } else if (event.key === 'ArrowRight') {
        show(index + 1);
      } else if (event.key === 'Tab') {
        var at = focusables.indexOf(document.activeElement);
        var next = event.shiftKey ? at - 1 : at + 1;
        event.preventDefault();
        focusables[(next + focusables.length) % focusables.length].focus();
      }
    });

    // Swipe left / right to change photo, swipe down to close
    box.addEventListener('touchstart', function (event) {
      if (event.touches.length !== 1) return;
      touchX = event.touches[0].clientX;
      touchY = event.touches[0].clientY;
    }, { passive: true });

    box.addEventListener('touchend', function (event) {
      if (touchX === null) return;
      var dx = event.changedTouches[0].clientX - touchX;
      var dy = event.changedTouches[0].clientY - touchY;
      touchX = touchY = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        show(index + (dx < 0 ? 1 : -1));
      } else if (dy > 90 && dy > Math.abs(dx) * 1.5) {
        close();
      }
    });
  }

  /* ---------- Paintings carousel (native scroll-snap + arrows + progress) ---------- */
  toArray(document.querySelectorAll('[data-carousel]')).forEach(function (root) {
    var track = root.querySelector('[data-carousel-track]');
    var prev = root.querySelector('[data-carousel-prev]');
    var next = root.querySelector('[data-carousel-next]');
    var bar = root.querySelector('[data-carousel-progress]');
    if (!track) return;

    var pageWidth = function () {
      var first = track.children[0];
      if (!first) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var slide = first.getBoundingClientRect().width + gap;
      var perView = Math.max(1, Math.floor((track.clientWidth + gap) / slide));
      return slide * perView;
    };

    var update = function () {
      var max = track.scrollWidth - track.clientWidth;
      var x = track.scrollLeft;
      if (prev) prev.disabled = x <= 2;
      if (next) next.disabled = x >= max - 2;
      if (bar) {
        var ratio = Math.min(1, track.clientWidth / track.scrollWidth);
        var offset = max > 0 ? (x / max) * (1 / ratio - 1) * 100 : 0;
        bar.style.width = ratio * 100 + '%';
        bar.style.transform = 'translateX(' + offset + '%)';
      }
    };

    // scroll events already fire at most once per frame; update() is a few reads/writes
    var onScroll = update;

    if (prev) {
      prev.addEventListener('click', function () {
        track.scrollBy({ left: -pageWidth(), behavior: scrollBehavior });
      });
    }
    if (next) {
      next.addEventListener('click', function () {
        track.scrollBy({ left: pageWidth(), behavior: scrollBehavior });
      });
    }

    track.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', update);
    update();
  });

  /* ---------- About: painting video, loaded only when the section comes near ---------- */
  toArray(document.querySelectorAll('[data-lazy-video]')).forEach(function (video) {
    var source = video.querySelector('source[data-src]');
    var toggle = video.parentNode.querySelector('[data-video-toggle]');
    var connection = navigator.connection || {};
    var lowData = connection.saveData || /(^|-)2g$/.test(connection.effectiveType || '');

    // Reduced motion or data saver: keep the still poster frame, download nothing
    if (!source || reduceMotion || lowData || !('IntersectionObserver' in window)) return;

    var loaded = false;
    var pausedByUser = false;

    var play = function () {
      var attempt = video.play();
      if (attempt && attempt.catch) attempt.catch(function () {});
    };

    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          if (!loaded) {
            loaded = true;
            source.src = source.getAttribute('data-src');
            video.load();
            if (toggle) toggle.hidden = false;
          }
          if (!pausedByUser) play();
        } else if (loaded) {
          video.pause(); // off screen: stop decoding
        }
      });
    }, { rootMargin: '200px 0px' }).observe(video);

    if (toggle) {
      toggle.addEventListener('click', function () {
        pausedByUser = !video.paused;
        if (pausedByUser) {
          video.pause();
        } else {
          play();
        }
        toggle.setAttribute('aria-pressed', pausedByUser ? 'true' : 'false');
      });
    }
  });

  /* ---------- Links that should open a specific FAQ answer (e.g. healing) ---------- */
  toArray(document.querySelectorAll('[data-open-faq]')).forEach(function (link) {
    link.addEventListener('click', function () {
      var button = document.getElementById(link.getAttribute('data-open-faq'));
      if (button && button.getAttribute('aria-expanded') !== 'true') button.click();
    });
  });

  /* ---------- Back to top ---------- */
  var toTop = document.querySelector('[data-to-top]');
  if (toTop) {
    var toggleToTop = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 600);
    };
    window.addEventListener('scroll', toggleToTop, { passive: true });
    toggleToTop();
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: scrollBehavior });
    });
  }
})();
