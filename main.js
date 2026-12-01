/* ======================================================================
   THE ROAD WRENCH — main.js
   Handles: nav scroll, mobile menu, active links, form, reveal anims
   ====================================================================== */

(function () {
  'use strict';

  // ── NAV SCROLL EFFECT ─────────────────────────────────────────────
  const navbar   = document.getElementById('navbar');
  const sections = document.querySelectorAll('section[id], div[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  function onScroll() {
    // Scrolled class for navbar
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // Active link highlighting
    let current = '';
    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 120;
      if (window.scrollY >= sectionTop) {
        current = section.getAttribute('id');
      }
    });
    navLinks.forEach((link) => {
      link.classList.remove('active');
      if (link.dataset.section === current) {
        link.classList.add('active');
      }
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // run once on load

  // ── MOBILE MENU ───────────────────────────────────────────────────
  const navToggle  = document.getElementById('navToggle');
  const navLinksEl = document.getElementById('navLinks');

  navToggle.addEventListener('click', () => {
    const isOpen = navLinksEl.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
    // Animate hamburger to X
    const spans = navToggle.querySelectorAll('span');
    if (isOpen) {
      spans[0].style.transform = 'translateY(7px) rotate(45deg)';
      spans[1].style.opacity   = '0';
      spans[2].style.transform = 'translateY(-7px) rotate(-45deg)';
    } else {
      spans[0].style.transform = '';
      spans[1].style.opacity   = '';
      spans[2].style.transform = '';
    }
  });

  // Close menu when a link is clicked
  navLinksEl.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinksEl.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      const spans = navToggle.querySelectorAll('span');
      spans[0].style.transform = '';
      spans[1].style.opacity   = '';
      spans[2].style.transform = '';
    });
  });

  // ── SCROLL REVEAL ─────────────────────────────────────────────────
  function addReveal() {
    // Add reveal class to elements we want to animate
    const targets = [
      '.service-card',
      '.trust-item',
      '.about-content',
      '.about-visual',
      '.section-header',
      '.form-group',
    ];
    targets.forEach((selector) => {
      document.querySelectorAll(selector).forEach((el, i) => {
        el.classList.add('reveal');
        if (i % 3 === 1) el.classList.add('reveal-delay-1');
        if (i % 3 === 2) el.classList.add('reveal-delay-2');
      });
    });
  }

  function observeReveal() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  }

  addReveal();
  observeReveal();

  // ── QUOTE FORM — fetch → /send-quote ─────────────────────────────────
  const form       = document.getElementById('quoteForm');
  const submitBtn  = document.getElementById('submitBtn');
  const successMsg = document.getElementById('formSuccess');
  const errorMsg   = document.getElementById('formError');

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      // ── Client-side validation ──
      let valid = true;
      form.querySelectorAll('[required]').forEach((field) => {
        field.classList.remove('invalid');
        if (!field.value.trim()) {
          field.classList.add('invalid');
          valid = false;
        }
      });

      const emailField = document.getElementById('email');
      if (emailField && emailField.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value)) {
        emailField.classList.add('invalid');
        valid = false;
      }

      if (!valid) {
        const firstInvalid = form.querySelector('.invalid');
        if (firstInvalid) {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
          firstInvalid.focus();
        }
        return;
      }

      // ── Loading state ──
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="btn-spinner"></span> Sending…';
      if (errorMsg) errorMsg.style.display = 'none';

      // ── Build payload ──
      const payload = {
        firstName:        document.getElementById('firstName').value.trim(),
        lastName:         document.getElementById('lastName').value.trim(),
        phone:            document.getElementById('phone').value.trim(),
        email:            document.getElementById('email').value.trim(),
        vehicleYear:      document.getElementById('year').value.trim(),
        vehicleMake:      document.getElementById('make').value.trim(),
        vehicleModel:     document.getElementById('model').value.trim(),
        mileage:          document.getElementById('mileage').value.trim(),
        serviceType:      document.getElementById('service').value,
        serviceLocation:  document.getElementById('location').value.trim(),
        issueDescription: document.getElementById('description').value.trim(),
        preferredTime:    document.getElementById('preferred').value.trim(),
      };

      try {
        const res  = await fetch('/.netlify/functions/send-quote', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(payload),
        });
        const data = await res.json();

        if (res.ok && data.success) {
          // ── Success ──
          form.querySelector('.form-grid').style.display  = 'none';
          form.querySelector('.form-footer').style.display = 'none';
          successMsg.style.display = 'flex';
          successMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          throw new Error(data.message || 'Something went wrong.');
        }
      } catch (err) {
        // ── Error ──
        if (errorMsg) {
          errorMsg.textContent = err.message || 'Could not send your request. Please try again.';
          errorMsg.style.display = 'block';
          errorMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Submit Request`;
      }
    });

    // Clear invalid on input
    form.querySelectorAll('.form-input').forEach((field) => {
      field.addEventListener('input', () => field.classList.remove('invalid'));
    });
  }


  // ── PHONE NUMBER FORMAT ───────────────────────────────────────────
  const phoneField = document.getElementById('phone');
  if (phoneField) {
    phoneField.addEventListener('input', function () {
      let val = this.value.replace(/\D/g, '');
      if (val.length > 10) val = val.slice(0, 10);
      if (val.length >= 7) {
        val = `(${val.slice(0,3)}) ${val.slice(3,6)}-${val.slice(6)}`;
      } else if (val.length >= 4) {
        val = `(${val.slice(0,3)}) ${val.slice(3)}`;
      } else if (val.length >= 1) {
        val = `(${val}`;
      }
      this.value = val;
    });
  }

  // ── SMOOTH SCROLL FOR ANCHOR LINKS ───────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const id = this.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
      const top = target.getBoundingClientRect().top + window.scrollY - navH;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

})();
