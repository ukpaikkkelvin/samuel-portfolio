// Enhanced image viewer (lightbox) with prev/next, thumbnails, keyboard navigation, focus trap and preloading
document.addEventListener('DOMContentLoaded', function () {
  let activeOverlay = null;

  function buildOverlay(images, startIndex) {
    const overlay = document.createElement('div');
    overlay.className = 'lb-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.tabIndex = -1;

    const dialog = document.createElement('div');
    dialog.className = 'lb-dialog';

    const viewport = document.createElement('div');
    viewport.className = 'lb-viewport';

    const img = document.createElement('img');
    img.className = 'lb-image';
    img.alt = '';

    const controls = document.createElement('div');
    controls.className = 'lb-controls';

    const prev = document.createElement('button');
    prev.className = 'lb-prev';
    prev.setAttribute('aria-label', 'Previous image');
    prev.innerText = '◀';

    const next = document.createElement('button');
    next.className = 'lb-next';
    next.setAttribute('aria-label', 'Next image');
    next.innerText = '▶';

    const close = document.createElement('button');
    close.className = 'lb-close';
    close.setAttribute('aria-label', 'Close image viewer');
    close.innerText = '✕';

  const caption = document.createElement('div');
  caption.className = 'lb-caption';

  const thumbs = document.createElement('div');
  thumbs.className = 'lb-thumbs';

  viewport.appendChild(img);
  controls.appendChild(prev);
  controls.appendChild(next);
  controls.appendChild(close);

  dialog.appendChild(viewport);
  dialog.appendChild(controls);
  dialog.appendChild(caption);
  dialog.appendChild(thumbs);
    overlay.appendChild(dialog);

    // populate thumbnails
    images.forEach((src, idx) => {
      const t = document.createElement('button');
      t.className = 'lb-thumb';
      t.setAttribute('data-idx', idx);
      t.setAttribute('aria-label', `Open image ${idx + 1}`);
      // lazy-load thumbnail via background-image
      t.style.backgroundImage = `url('${src}')`;
      thumbs.appendChild(t);
    });

    // state
    let current = startIndex || 0;

    function show(index) {
      if (index < 0) index = images.length - 1;
      if (index >= images.length) index = 0;
      current = index;
      // set high-res image with fade transition
      overlay.setAttribute('aria-label', `Image ${current + 1} of ${images.length}`);
      // update caption
      caption.textContent = `Image ${current + 1} of ${images.length}`;
      // fade out, swap src when new image loads, then fade in
      img.style.transition = 'opacity .35s ease';
      img.style.opacity = 0;
      const pre = new Image();
      pre.src = images[current];
      pre.onload = function () {
        img.src = pre.src;
        // small timeout to ensure browser registers the src change
        requestAnimationFrame(() => { img.style.opacity = 1 });
      };
  // highlight thumb
      thumbs.querySelectorAll('.lb-thumb').forEach((b) => b.classList.remove('active'));
      const activeThumb = thumbs.querySelector(`.lb-thumb[data-idx="${current}"]`);
      if (activeThumb) activeThumb.classList.add('active');
      // preload neighbors
      preload(images[(current + 1) % images.length]);
      preload(images[(current - 1 + images.length) % images.length]);
    }

    function preload(src) {
      const i = new Image();
      i.src = src;
    }

    function remove() {
      overlay.remove();
      activeOverlay = null;
      document.removeEventListener('keydown', onKey);
      lastFocused && lastFocused.focus();
    }

    prev.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    close.addEventListener('click', remove);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) remove();
    });

    thumbs.addEventListener('click', (e) => {
      const btn = e.target.closest('.lb-thumb');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-idx'));
      show(idx);
    });

    function onKey(e) {
      if (e.key === 'Escape') remove();
      if (e.key === 'ArrowRight') show(current + 1);
      if (e.key === 'ArrowLeft') show(current - 1);
    }

    // focus trapping (simple)
    const focusable = [prev, next, close, ...Array.from(thumbs.querySelectorAll('.lb-thumb'))];
    let lastFocused = document.activeElement;

    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        const idx = focusable.indexOf(document.activeElement);
        if (e.shiftKey) {
          if (idx === 0) { focusable[focusable.length - 1].focus(); e.preventDefault(); }
        } else {
          if (idx === focusable.length - 1) { focusable[0].focus(); e.preventDefault(); }
        }
      }
    });

    document.addEventListener('keydown', onKey);

    // set initial
  document.body.appendChild(overlay);
  activeOverlay = overlay;
  // focus dialog
  overlay.focus();
  show(current);
  // focus first close for easy access
  close.focus();
  // trigger open state to run entrance animations (caption slides up)
  requestAnimationFrame(() => overlay.classList.add('open'));
    return overlay;
  }

  // Attach click handlers to gallery cards
  document.querySelectorAll('.card[data-images]').forEach(function (card) {
    card.addEventListener('click', function (e) {
      try {
        const images = JSON.parse(card.getAttribute('data-images'));
        if (images && images.length) {
          buildOverlay(images, 0);
        }
      } catch (err) {
        console.error('Invalid data-images on card', err);
      }
    });
  });

  // Mobile nav toggle (hamburger)
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      const open = nav.classList.toggle('open');
      navToggle.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });
    // close nav when a link is clicked
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open');
      navToggle.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Open navigation');
    }));
    // close nav on Escape
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { nav.classList.remove('open'); navToggle.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); navToggle.setAttribute('aria-label', 'Open navigation'); } });
  }

  // Service pills behavior: prefill contact form and jump to contact
  document.querySelectorAll('.service-pill').forEach(btn => {
    btn.addEventListener('click', (e) => {
      // toggle active state
      document.querySelectorAll('.service-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const svc = btn.getAttribute('data-service');
      const select = document.getElementById('service');
      const other = document.getElementById('service-other');
      if (select) {
        // If the service matches an option, set it, otherwise choose Other and fill other input
        const opt = Array.from(select.options).find(o => o.value === svc);
        if (opt) {
          select.value = svc;
          if (other) { other.style.display = 'none'; other.required = false; }
        } else {
          select.value = 'Other';
          if (other) { other.style.display = 'block'; other.required = true; other.value = svc; }
        }
      }
  // scroll to book (booking form) and focus name
  const contact = document.getElementById('book');
  if (contact) { contact.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      const name = document.getElementById('name'); if (name) name.focus();
    });
  });

  // Loader behavior: show loader on link clicks
  const loader = document.getElementById('site-loader');
  const MIN_LOADER_MS = 500;
  let _loaderShownAt = 0;
  function showLoader() { if (loader) loader.classList.add('show'); loader && loader.setAttribute('aria-hidden', 'false'); _loaderShownAt = Date.now(); }
  function hideLoader() {
    const elapsed = Date.now() - _loaderShownAt;
    const wait = Math.max(0, MIN_LOADER_MS - elapsed);
    setTimeout(() => { if (loader) loader.classList.remove('show'); loader && loader.setAttribute('aria-hidden', 'true'); }, wait);
  }

  // Initial entry loader: show for 3s once per tab/session
  try {
    if (!sessionStorage.getItem('initialLoaderShown')) {
      // make overlay solid and prevent scrolling during initial splash
      if (loader) loader.classList.add('solid');
      document.body.classList.add('no-scroll');
      showLoader();
      setTimeout(() => {
        hideLoader();
        if (loader) loader.classList.remove('solid');
        document.body.classList.remove('no-scroll');
        sessionStorage.setItem('initialLoaderShown', '1');
      }, 3000);
    }
  } catch (err) {
    // sessionStorage may be unavailable in some privacy modes — fall back to showing once without persisting
    if (loader) loader.classList.add('solid'); document.body.classList.add('no-scroll'); showLoader(); setTimeout(() => { hideLoader(); if (loader) loader.classList.remove('solid'); document.body.classList.remove('no-scroll'); }, 3000);
  }

  // Intercept clicks on anchors to show loader briefly
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const href = a.getAttribute('href');
    // only intercept real navigations (ignore hash-only when already on same hash)
    if (href && href.startsWith('#')) {
      // same-page anchor: show loader briefly then let browser smooth-scroll
      showLoader();
      setTimeout(() => { hideLoader(); }, 500);
      return; // allow default behavior
    }
    // external or page navigation: show loader and delay navigation slightly to display it
    if (href && (href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('https://') || href.startsWith('http://'))) {
      e.preventDefault();
      showLoader();
      setTimeout(() => { window.location = href; }, 500);
    }
  }, true);

  // On-scroll reveal animations using IntersectionObserver
  const revealTargets = document.querySelectorAll('section, .card');
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          // optionally unobserve to run only once
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealTargets.forEach(t => {
      t.classList.add('reveal');
      obs.observe(t);
    });
  } else {
    // fallback: reveal everything
    revealTargets.forEach(t => t.classList.add('in-view'));
  }

  // Web3Forms contact form handling
  const contactForm = document.getElementById('book-form');
  if (contactForm) {
    // toggle 'other' service input
    const serviceSelect = document.getElementById('service');
    const serviceOther = document.getElementById('service-other');
    function toggleServiceOther() {
      if (!serviceSelect || !serviceOther) return;
      if (serviceSelect.value === 'Other') {
        serviceOther.style.display = 'block';
        serviceOther.setAttribute('aria-hidden', 'false');
        serviceOther.required = true;
        serviceOther.focus();
      } else {
        serviceOther.style.display = 'none';
        serviceOther.setAttribute('aria-hidden', 'true');
        serviceOther.required = false;
      }
    }
    serviceSelect && serviceSelect.addEventListener('change', toggleServiceOther);
    // run once in case of pre-filled value
    toggleServiceOther();
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(contactForm);
      // simple client validation
      // if user selected Other, ensure they provided the custom service
      const selectedService = data.get('service');
      const otherService = data.get('service_other');
      if (!data.get('name') || !data.get('email') || !data.get('message')) {
        alert('Please fill the required fields.');
        return;
      }
      if (selectedService === 'Other' && !otherService) {
        alert('Please specify your service in the field that appeared.');
        return;
      }
  const submitBtn = document.getElementById('book-submit');
      submitBtn.disabled = true; submitBtn.textContent = 'Sending...';
      // show loader while submitting
      showLoader();
      try {
        const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: data });
        const json = await res.json();
        hideLoader();
        if (json.success) {
          alert('Message sent — thank you!');
          contactForm.reset();
        } else {
          alert(json.message || 'Error sending message.');
        }
      } catch (err) {
        hideLoader();
        alert('Network error — please try again later.');
      } finally {
        submitBtn.disabled = false; submitBtn.textContent = 'Send';
      }
    });
  }

  // WhatsApp quick-send — opens WhatsApp web/mobile with prefilled message
  const waBtn = document.getElementById('whatsapp-send');
  if (waBtn) {
    waBtn.addEventListener('click', function () {
  const name = document.getElementById('name').value || '';
  let service = document.getElementById('service').value || '';
  const serviceOtherVal = document.getElementById('service-other') && document.getElementById('service-other').value.trim();
  if (service === 'Other' && serviceOtherVal) service = serviceOtherVal;
      const date = document.getElementById('date').value || '';
      const time = document.getElementById('time').value || '';
      const message = document.getElementById('message').value || '';
      const phone = document.getElementById('whatsapp-number').value || '';

      if (!name || !service) {
        alert('Please provide your name and select a service before sending via WhatsApp.');
        return;
      }

      // Build a friendly booking message
      let text = `Hi, my name is ${name}. I would like to book: ${service}`;
      if (date) text += `\nPreferred date: ${date}`;
      if (time) text += `\nPreferred time: ${time}`;
      if (message) text += `\nNote: ${message}`;

      const encoded = encodeURIComponent(text);
      // Use wa.me link if phone provided, otherwise open WhatsApp web composer
      let url = '';
      if (phone && phone !== 'YOUR_WHATSAPP_NUMBER') {
        url = `https://wa.me/${phone}?text=${encoded}`;
      } else {
        url = `https://web.whatsapp.com/send?text=${encoded}`;
      }

      // show loader briefly then open WhatsApp composer
      showLoader();
      setTimeout(() => {
        window.open(url, '_blank');
        // hide loader after a short delay (enforced min by hideLoader)
        setTimeout(hideLoader, 500);
      }, 500);
    });
  }
});
