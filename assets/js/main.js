/* ==========================================================================
   Kaprekar EntryX — Frontend logic (vanilla JS)
   Preloader, navigation, reveals, clocks, ticker, contact form, i18n toggle,
   journey wizard, dossier modal, dotnav, nav rail.
   ========================================================================== */

import { applyLang, getLang, initI18n } from './i18n.js';

(function () {
  'use strict';

  /* ---------- Preloader ---------- */
  const preloader = document.getElementById('preloader');
  const preSkip = document.getElementById('preSkip');
  const preBg = document.getElementById('preBg');
  const preDim = document.getElementById('preDim');
  const page = document.getElementById('page');
  let preloadDone = false;

  function endPreloader() {
    if (preloadDone) return;
    preloadDone = true;

    if (preloader) preloader.classList.add('open');
    if (preBg) preBg.classList.add('out');
    if (preDim) preDim.classList.add('out');
    if (page) page.classList.add('no-filter');

    if (preloader) {
      setTimeout(() => {
        preloader.style.display = 'none';
        if (page) page.style.opacity = '1';
        document.body.classList.add('is-loaded');
        document.body.classList.remove('is-preloading');
        initReveals();
      }, 850);
    }
  }

  if (preSkip) preSkip.addEventListener('click', endPreloader);
  if (preloader) {
    window.addEventListener('load', endPreloader);
    // Safety net: end preloader after 5s if load event never fires
    setTimeout(endPreloader, 5000);
  }

  /* ---------- Navigation (mobile) ---------- */
  const navToggle = document.getElementById('menuToggle');
  const primary = document.querySelector('.primary');
  const mobileMenu = document.getElementById('mobileMenu');

  function closeMobileNav() {
    if (primary) primary.classList.remove('open');
    if (mobileMenu) mobileMenu.classList.remove('open');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
  }

  if (navToggle && primary && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const open = !mobileMenu.classList.contains('open');
      mobileMenu.classList.toggle('open');
      primary.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open);
      document.body.classList.toggle('menu-open', open);
    });

    // Close mobile nav on link click
    mobileMenu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', closeMobileNav);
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
          entry.target.classList.add('in-view');
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -80px 0px' });

    document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));

    // Frame reveal
    const frameObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -100px 0px' });

    document.querySelectorAll('.frame[data-frame]').forEach(el => frameObserver.observe(el));
  }

  /* ---------- Progress line ---------- */
  const progressBar = document.getElementById('progressBar');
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

  /* ---------- Contact form (Netlify Forms) ---------- */
  const form = document.getElementById('contactForm');
  const submitBtn = document.getElementById('submitBtn');
  const btnText = document.getElementById('btnText');

  function showError(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg;
  }
  function clearErrors() {
    document.querySelectorAll('.f-err, .err').forEach(el => el.textContent = '');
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

      submitBtn.disabled = true;
      submitBtn.classList.add('sent');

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
        submitBtn.classList.remove('sent');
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
        closeMobileNav();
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

  /* ---------- Nav rail ---------- */
  const railMap = document.getElementById('railMap');
  const railCmd = document.getElementById('railCmd');
  const railUp = document.getElementById('railUp');
  const railDown = document.getElementById('railDown');
  const sitemap = document.getElementById('sitemap');
  const smClose = document.getElementById('smClose');

  if (railMap && sitemap) {
    railMap.addEventListener('click', () => {
      sitemap.toggleAttribute('hidden');
      if (!sitemap.hasAttribute('hidden')) {
        populateSitemap();
      }
    });
  }
  if (smClose && sitemap) {
    smClose.addEventListener('click', () => sitemap.setAttribute('hidden', ''));
  }

  if (railUp) {
    railUp.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
  if (railDown) {
    railDown.addEventListener('click', () => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }));
  }

  function populateSitemap() {
    const smGrid = document.getElementById('smGrid');
    if (!smGrid) return;
    smGrid.innerHTML = '';
    document.querySelectorAll('section[id]').forEach(section => {
      const cell = document.createElement('div');
      cell.className = 'sm-cell';
      const title = section.getAttribute('data-num') ? `${section.getAttribute('data-num')} / ${section.id}` : section.id;
      cell.innerHTML = `<b>${title}</b><span>Ir a sección</span>`;
      cell.addEventListener('click', () => {
        document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth' });
        sitemap.setAttribute('hidden', '');
      });
      smGrid.appendChild(cell);
    });
  }

  /* ---------- Journey wizard ---------- */
  const journeyForm = document.getElementById('journeyForm');
  const jBack = document.getElementById('jBack');
  const jResult = document.getElementById('jResult');
  const jProgress = document.getElementById('jProgress');
  const jSteps = journeyForm ? journeyForm.querySelectorAll('.j-step') : [];
  let currentStep = 1;

  if (journeyForm) {
    journeyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(journeyForm);
      const data = Object.fromEntries(formData.entries());

      journeyForm.style.display = 'none';
      if (jBack) jBack.style.display = 'none';
      if (jProgress) jProgress.style.width = '0%';
      if (jResult) {
        jResult.hidden = false;
        const title = document.getElementById('jTitle');
        const text = document.getElementById('jText');
        const ref = document.getElementById('jRef');

        if (title) title.textContent = data.intent === 'directa' ? 'Entrada directa recomendada' : data.intent === 'jv' ? 'Joint venture sugerida' : data.intent === 'hub' ? 'Hub europeo desde Bilbao' : 'Adquisición evaluada';
        if (text) text.textContent = `Basado en tu selección (${data.region}, ${data.sector}, ${data.intent}), preparamos un expediente provisional.`;
        if (ref) ref.textContent = `REF KEP-${Math.floor(Math.random() * 9000) + 1000} · ${data.region.toUpperCase()}`;
      }
    });

    if (jBack) {
      jBack.addEventListener('click', () => {
        if (currentStep > 1) {
          currentStep--;
          updateJourneyStep();
        }
      });
    }

    journeyForm.querySelectorAll('input[type="radio"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const step = radio.closest('.j-step');
        const stepNum = parseInt(step.getAttribute('data-step'), 10);
        if (currentStep < stepNum) {
          currentStep = stepNum;
          updateJourneyStep();
        }
      });
    });
  }

  function updateJourneyStep() {
    jSteps.forEach(step => {
      step.classList.toggle('is-active', parseInt(step.getAttribute('data-step'), 10) === currentStep);
    });
    if (jBack) jBack.hidden = currentStep <= 1;
    const total = jSteps.length;
    if (jProgress) jProgress.style.width = `${(currentStep / total) * 100}%`;
  }

  const jReset = document.getElementById('jReset');
  const jCopy = document.getElementById('jCopy');
  const jContinue = document.getElementById('jContinue');

  if (jReset) {
    jReset.addEventListener('click', () => {
      journeyForm.reset();
      journeyForm.style.display = 'block';
      if (jBack) jBack.style.display = 'block';
      if (jResult) jResult.hidden = true;
      currentStep = 1;
      updateJourneyStep();
    });
  }
  if (jCopy) {
    jCopy.addEventListener('click', () => {
      const text = document.getElementById('jTitle').textContent + ' — ' + document.getElementById('jRef').textContent;
      navigator.clipboard.writeText(text).then(() => {
        jCopy.textContent = 'Copiado';
        setTimeout(() => jCopy.textContent = '⧉ Copiar expediente', 1500);
      });
    });
  }
  if (jContinue) {
    jContinue.addEventListener('click', () => {
      document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ---------- Dossier modal ---------- */
  const dossier = document.getElementById('dossier');
  const dossierClose = document.getElementById('dossierClose');
  const dossierBody = document.getElementById('dossierBody');
  const dossierTitle = document.getElementById('dossierTitle');
  const dossierMeta = document.getElementById('dossierMeta');
  const dossierProg = document.getElementById('dossierProg');

  const dossierContent = {
    metodologia: {
      title: 'Metodología KEP-INT',
      meta: 'Edición 26 · Trimestre I · 2026',
      body: '<h4>Marco analítico</h4><p>Cuatro marcos teóricos aplicados combinados por fase del embudo: Kondratieff (ventana de oportunidad), Minsky (fase de capital), Shiller CAPE (timing de entrada), Pirámide de Exter (jerarquía de liquidez).</p><h4>Fases de ejecución</h4><p>1. Diagnóstico confidencial · 2. Arquitectura de entrada · 3. Establecimiento operativo · 4. Consolidación y escala.</p>',
    },
    privacidad: {
      title: 'Política de Privacidad (RGPD)',
      meta: 'Última actualización · 2026',
      body: '<p>Tratamos sus datos de carácter personal únicamente para la gestión del diagnóstico confidencial y, en su caso, el seguimiento del mandato de entrada. No cedemos datos a terceros salvo obligación legal.</p>',
    },
    int_contenido: {
      title: 'Documento KEP-INT-014',
      meta: 'Referencia KEP-INT-014 · T1 2026 · Público',
      body: '<p>Radiografía del desplazamiento del capital latinoamericano hacia el tejido industrial vasco: perfil inversor, tickets y calendario.</p>',
    },
  };

  document.querySelectorAll('[data-dossier]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-dossier');
      const content = dossierContent[key] || { title: 'Documento', meta: '', body: '<p>Contenido no disponible.</p>' };
      if (dossierTitle) dossierTitle.textContent = content.title;
      if (dossierMeta) dossierMeta.textContent = content.meta;
      if (dossierBody) dossierBody.innerHTML = content.body;
      if (dossierProg) dossierProg.style.transform = 'scaleX(0)';
      if (dossier) dossier.removeAttribute('hidden');
      if (dossier) setTimeout(() => {
        dossier.classList.add('open');
        if (dossierProg) dossierProg.style.transform = 'scaleX(1)';
      }, 10);
    });
  });

  if (dossierClose && dossier) {
    dossierClose.addEventListener('click', () => {
      dossier.classList.remove('open');
      setTimeout(() => dossier.setAttribute('hidden', ''), 400);
    });
  }
  if (dossier) {
    dossier.querySelector('[data-dossier-close]').addEventListener('click', () => {
      dossier.classList.remove('open');
      setTimeout(() => dossier.setAttribute('hidden', ''), 400);
    });
  }

  /* ---------- Cursor follow ---------- */
  const cursorDot = document.querySelector('.cursor-dot');
  const cursorRing = document.querySelector('.cursor-ring');
  if (cursorDot && cursorRing && window.matchMedia('(pointer: fine)').matches) {
    document.body.classList.add('cursor-on');
    window.addEventListener('mousemove', (e) => {
      const posX = e.clientX;
      const posY = e.clientY;
      cursorDot.style.left = `${posX}px`;
      cursorDot.style.top = `${posY}px`;
      cursorRing.animate({
        left: `${posX}px`,
        top: `${posY}px`
      }, { duration: 500, fill: 'forwards' });
    });

    document.querySelectorAll('a, button, .j-option').forEach(el => {
      el.addEventListener('mouseenter', () => cursorRing.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cursorRing.classList.remove('is-hover'));
    });
  }

  /* ---------- Scroll: active dot ---------- */
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    if (scrolled > 100) {
      document.getElementById('chrome')?.classList.add('scrolled');
    } else {
      document.getElementById('chrome')?.classList.remove('scrolled');
    }
  });

})();