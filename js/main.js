/* Suzy Q's Navi Glow Salon and Spa — interface behaviour */
(function () {
  'use strict';

  var doc = document;
  var body = doc.body;

  /* ---------- Header state ---------- */
  var header = doc.getElementById('site-header');
  var lastY = 0;
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) {
      header.classList.toggle('is-scrolled', y > 8);
    }
    lastY = y;
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  onScroll();

  /* ---------- Mobile navigation ---------- */
  var toggle = doc.querySelector('.nav-toggle');
  var nav = doc.getElementById('primary-nav');

  function setNav(open) {
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    body.classList.toggle('nav-open', open);
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  if (nav) {
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setNav(false);
    });
  }

  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && body.classList.contains('nav-open')) {
      setNav(false);
      if (toggle) toggle.focus();
    }
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 900 && body.classList.contains('nav-open')) {
      setNav(false);
    }
  });

  /* ---------- Scroll reveal ---------- */
  var revealItems = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.10, rootMargin: '0px 0px -6% 0px' }
    );
    revealItems.forEach(function (item) {
      io.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }

  /* ---------- Services: image backdrop follows the active service ---------- */
  var rows = doc.querySelectorAll('.service-row');
  var servicesBg = doc.getElementById('services-bg-img');
  var swapTimer = null;

  function showImage(row) {
    if (!servicesBg || !row) return;
    var src = row.getAttribute('data-image');
    if (!src || servicesBg.getAttribute('src') === src) return;

    servicesBg.classList.add('is-swapping');
    window.clearTimeout(swapTimer);
    swapTimer = window.setTimeout(function () {
      servicesBg.setAttribute('src', src);
      servicesBg.classList.remove('is-swapping');
    }, 180);
  }

  if (rows.length && servicesBg) {
    rows.forEach(function (row) {
      row.addEventListener('pointerenter', function () {
        showImage(row);
      });
      row.addEventListener('focusin', function () {
        showImage(row);
      });
    });
  }

  /* ---------- Hero background video ---------- */
  var heroVideo = doc.querySelector('.hero-video');
  if (heroVideo) {
    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var syncVideo = function () {
      if (motionQuery.matches || doc.hidden) {
        if (!heroVideo.paused) heroVideo.pause();
      } else if (heroVideo.paused) {
        var play = heroVideo.play();
        if (play && play.catch) play.catch(function () {});
      }
    };

    syncVideo();
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', syncVideo);
    doc.addEventListener('visibilitychange', syncVideo);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) syncVideo();
          else if (!heroVideo.paused) heroVideo.pause();
        });
      }, { threshold: 0.05 }).observe(heroVideo);
    }
  }


  /* ---------- Reviews: left-to-right slider ---------- */
  var reviewSlider = doc.querySelector('[data-review-slider]');
  if (reviewSlider) {
    var track = reviewSlider.querySelector('[data-review-track]');
    var slides = reviewSlider.querySelectorAll('[data-review-slide]');
    var counter = reviewSlider.querySelector('[data-review-index]');
    var prevBtn = reviewSlider.querySelector('[data-review-prev]');
    var nextBtn = reviewSlider.querySelector('[data-review-next]');
    var reviewIndex = 0;
    var reviewTimer = null;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    var goReview = function (next) {
      var count = slides.length;
      if (!count) return;
      reviewIndex = (next + count) % count;
      track.style.transform = 'translate3d(-' + reviewIndex * 100 + '%, 0, 0)';
      if (counter) counter.textContent = String(reviewIndex + 1).padStart(2, '0');
      for (var i = 0; i < count; i++) {
        if (i === reviewIndex) slides[i].removeAttribute('aria-hidden');
        else slides[i].setAttribute('aria-hidden', 'true');
      }
    };

    var stopReviews = function () {
      window.clearInterval(reviewTimer);
      reviewTimer = null;
    };
    var startReviews = function () {
      stopReviews();
      if (reduceMotion.matches) return;
      reviewTimer = window.setInterval(function () {
        if (doc.hidden) return;
        goReview(reviewIndex + 1);
      }, 3600);
    };

    if (prevBtn) prevBtn.addEventListener('click', function () { goReview(reviewIndex - 1); startReviews(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goReview(reviewIndex + 1); startReviews(); });

    reviewSlider.addEventListener('pointerenter', stopReviews);
    reviewSlider.addEventListener('pointerleave', startReviews);
    reviewSlider.addEventListener('focusin', stopReviews);
    reviewSlider.addEventListener('focusout', startReviews);

    var pointerStart = null;
    reviewSlider.addEventListener('pointerdown', function (event) {
      pointerStart = event.clientX;
    });
    reviewSlider.addEventListener('pointerup', function (event) {
      if (pointerStart === null) return;
      var delta = event.clientX - pointerStart;
      pointerStart = null;
      if (Math.abs(delta) < 44) return;
      goReview(reviewIndex + (delta < 0 ? 1 : -1));
      startReviews();
    });

    doc.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (!reviewSlider.contains(doc.activeElement)) return;
      event.preventDefault();
      goReview(reviewIndex + (event.key === 'ArrowRight' ? 1 : -1));
      startReviews();
    });

    goReview(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) startReviews();
          else stopReviews();
        });
      }, { threshold: 0.3 }).observe(reviewSlider);
    } else {
      startReviews();
    }
  }

  /* ---------- Gallery: rotating 3D ring with backdrop image ---------- */
  var gallery = doc.querySelector('[data-gallery3d]');
  if (gallery) {
    var ring = gallery.querySelector('[data-gallery-ring]');
    var cards = gallery.querySelectorAll('[data-gallery-item]');
    var backdrop = gallery.querySelector('[data-gallery-backdrop]');
    var caption = gallery.querySelector('[data-gallery-caption]');
    var gPrev = gallery.querySelector('[data-gallery-prev]');
    var gNext = gallery.querySelector('[data-gallery-next]');
    var galleryIndex = 0;
    var galleryTimer = null;
    var galleryMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var backdropTimer = null;

    var sizeRing = function () {
      var count = cards.length;
      if (!count || !ring) return;
      ring.style.setProperty('--step', (360 / count) + 'deg');
      var cardWidth = cards[0].offsetWidth;
      if (!cardWidth) return;
      var radius = (cardWidth / (2 * Math.sin(Math.PI / count))) * 1.03;
      ring.style.setProperty('--ring-r', Math.round(radius) + 'px');
    };

    var goGallery = function (next) {
      var count = cards.length;
      if (!count) return;
      galleryIndex = (next + count) % count;
      ring.style.transform = 'rotateY(' + (-galleryIndex * (360 / count)) + 'deg)';
      for (var i = 0; i < count; i++) {
        if (i === galleryIndex) cards[i].classList.add('is-active');
        else cards[i].classList.remove('is-active');
      }
      var card = cards[galleryIndex];
      if (caption) caption.textContent = card.getAttribute('data-caption') || '';
      var src = card.getAttribute('data-src');
      if (backdrop && src && backdrop.getAttribute('src') !== src) {
        backdrop.classList.add('is-swapping');
        window.clearTimeout(backdropTimer);
        backdropTimer = window.setTimeout(function () {
          backdrop.setAttribute('src', src);
          backdrop.classList.remove('is-swapping');
        }, 220);
      }
    };

    var stopGallery = function () {
      window.clearInterval(galleryTimer);
      galleryTimer = null;
    };
    var startGallery = function () {
      stopGallery();
      if (galleryMotion.matches) return;
      galleryTimer = window.setInterval(function () {
        if (doc.hidden) return;
        goGallery(galleryIndex + 1);
      }, 5000);
    };

    cards.forEach(function (card, i) {
      card.addEventListener('click', function () {
        goGallery(i);
        startGallery();
      });
      card.addEventListener('focus', function () {
        goGallery(i);
      });
    });

    if (gPrev) gPrev.addEventListener('click', function () { goGallery(galleryIndex - 1); startGallery(); });
    if (gNext) gNext.addEventListener('click', function () { goGallery(galleryIndex + 1); startGallery(); });

    gallery.addEventListener('pointerenter', stopGallery);
    gallery.addEventListener('pointerleave', startGallery);
    gallery.addEventListener('focusin', stopGallery);
    gallery.addEventListener('focusout', startGallery);

    sizeRing();
    window.addEventListener('resize', sizeRing);
    goGallery(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) startGallery();
          else stopGallery();
        });
      }, { threshold: 0.3 }).observe(gallery);
    } else {
      startGallery();
    }
  }

  /* ---------- Year ---------- */
  var year = doc.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
