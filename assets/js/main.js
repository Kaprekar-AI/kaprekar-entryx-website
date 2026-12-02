/* ==========================================================================
   Kaprekar EntryX — Frontend logic (vanilla JS)
   Preloader, navigation, reveals, clocks, ticker, contact form, i18n toggle.
   ========================================================================== */

import { applyLang, getLang, initI18n } from './i18n.js';

(function () {
  'use strict';

  /* ---------- Preloader ---------- */
  const preloader = document.getElementById('preloader');
  const preSkip = document.getElementById('preSkip');
  const page = document.getElementById('page');
  let preloadDone = false;

  function endPreloader() {
    if (preloadDone) return;
    preloadDone = true;
    if (preloader) {
      preloader.style.transition = 'opacity 0.6s ease';
      preloader.style.opacity = '0';
      setTimeout(() => {
        preloader.style.display = 'none';
        if (page) page.style.opacity = '1';
        document.body.classList.add('is-loaded');
        initReveals();
      }, 600);
    }
  }

  if (preSkip) preSkip.addEventListener('click', endPreloader);
  if (preloader) {
    window.addEventListener('load', endPreloader);
  }

  /* ---------- Navigation (mobile) ---------- */
  const navToggle = document.getElementById('navToggle');
  const primary = document.querySelector('.primary');
  if (navToggle && primary) {
    navToggle.addEventListener('click', () => {
      const open = primary.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open);
    });
    // Close mobile nav on link click
    primary.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        primary.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
    // Toggle dropdowns on mobile via button
    document.querySelectorAll('.nav-gbtn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (window.innerWidth <= 900) {
          e.preventDefault();
          const drop = document.getElementById(btn.getAttribute('aria-controls'));
          const open = drop.classList.toggle('open');
          btn.setAttribute('aria-expanded', open);
        }
      });
    });
  }

  /* ---------- Scroll reveal ---------- */
  function initReveals() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  /* ---------- Progress line ---------- */
  const progressBar = document.getElementById('progress-bar');
  if (progressBar) {
    window.addEventListener('scroll', () => {
      const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrolled = height ? (winScroll / height) * 100 : 0;
      progressBar.style.width = scrolled + '%';
    }, { passive: true });
  }

  /* ---------- World clocks ---------- */
  function updateClocks() {
    const now = new Date();
    document.querySelectorAll('.clock-time').forEach(el => {
      const tz = el.getAttribute('data-tz');
      const timeStr = now.toLocaleTimeString('en-GB', {
        timeZone: tz, hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
      el.textContent = timeStr;
      // State: office hours heuristic for Bilbao only
      const state = el.closest('.clock-unit')?.querySelector('.clock-state');
      if (tz === 'Europe/Madrid' && state) {
        const h = now.getUTCHours() + 1; // rough CET offset
        state.textContent = (h >= 9 && h < 18) ? 'Abierto · CET' : 'Cerrado · CET';
      }
    });
  }
  setInterval(updateClocks, 1000);
  updateClocks();

  /* ---------- Ticker pause on hover ---------- */
  const tickerTrack = document.querySelector('.ticker-track');
  if (tickerTrack) {
    tickerTrack.addEventListener('mouseenter', () => tickerTrack.style.animationPlayState = 'paused');
    tickerTrack.addEventListener('mouseleave', () => tickerTrack.style.animationPlayState = 'running');
  }

  /* ---------- i18n ---------- */
  initI18n();

  /* ---------- Contact form ---------- */
  const form = document.getElementById('contactForm');
  const submitBtn = document.getElementById('submitBtn');
  const btnText = document.getElementById('btnText');

  function showError(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg;
  }
  function clearErrors() {
    document.querySelectorAll('.err').forEach(el => el.textContent = '');
  }

  function validate() {
    clearErrors();
    let ok = true;
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const consent = document.getElementById('consent').checked;
    if (!name) { showError('err-name', getLang() === 'es' ? 'Campo obligatorio.' : 'Required field.'); ok = false; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showError('err-email', 'Email inválido.'); ok = false; }
    if (!consent) { showError('err-consent', getLang() === 'es' ? 'Debe aceptar el NDA preliminar.' : 'You must accept the preliminary NDA.'); ok = false; }
    return ok;
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validate()) return;
      const loader = submitBtn.querySelector('.btn-loader');
      const original = btnText ? btnText.textContent : '';
      submitBtn.disabled = true;
      if (loader) loader.style.display = 'inline-block';
      if (btnText) btnText.textContent = 'Enviando…';
      try {
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(form)).toString()
        });
        if (response.ok) {
          form.reset();
          const toast = document.getElementById('toast');
          const msg = getLang() === 'es' ? 'Solicitud enviada. Responderemos en 24-48h.' : 'Request sent. We will reply within 24-48h.';
          if (toast) {
            toast.textContent = msg;
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 4000);
          }
        } else {
          throw new Error('Response not ok');
        }
      } catch (err) {
        const toast = document.getElementById('toast');
        const msg = getLang() === 'es' ? 'Error al enviar. Inténtelo de nuevo.' : 'Error sending. Please try again.';
        if (toast) {
          toast.textContent = msg;
          toast.classList.add('show');
          setTimeout(() => toast.classList.remove('show'), 4000);
        }
      } finally {
        submitBtn.disabled = false;
        if (loader) loader.style.display = 'none';
        if (btnText) btnText.textContent = original;
      }
    });
  }

  /* ---------- Lang buttons in header ---------- */
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      applyLang(lang);
    });
  });

  /* ---------- Dotnav: click + active state on scroll ---------- */
  const dotNav = document.querySelector('.dotnav');
  const dotButtons = dotNav ? Array.from(dotNav.querySelectorAll('button')) : [];
  const sectionIds = dotButtons.map(b => b.getAttribute('data-target')).filter(Boolean);

  function setDotActive(targetId) {
    dotButtons.forEach(b => {
      const isActive = b.getAttribute('data-target') === targetId;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-current', isActive ? 'true' : 'false');
    });
  }

  dotButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      if (!target) return;
      const el = document.querySelector(target);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setDotActive(target);
        // Close mobile nav if open
        const primary = document.querySelector('.primary');
        if (primary) primary.classList.remove('open');
        const navToggle = document.getElementById('navToggle');
        if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Activate dot based on visible section
  if (sectionIds.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.25) {
          const id = '#' + entry.target.getAttribute('id');
          setDotActive(id);
        }
      });
    }, { threshold: 0.25 });
    sectionIds.forEach(id => {
      const el = document.querySelector(id);
      if (el) observer.observe(el);
    });
  }

})();
