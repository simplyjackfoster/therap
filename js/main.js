document.addEventListener('DOMContentLoaded', () => {
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };

  const body = document.body;
  const navToggle = document.querySelector('.nav-toggle');
  const navList = document.getElementById('site-navigation');
  const mobileCta = document.querySelector('.mobile-cta .button');
  const contactForms = document.querySelectorAll('[data-contact-form]');
  const portalLink = document.getElementById('portal-link');

  const parseJson = (value, fallback = {}) => {
    try {
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  };

  const ctaVariants = parseJson(body.dataset.ctaVariants, null);
  const analyticsId = document.documentElement.dataset.analyticsId || body.dataset.analyticsId;

  const initializeAnalytics = () => {
    if (!analyticsId || analyticsId === 'G-XXXXXXXXXX') {
      return;
    }

    if (!document.querySelector('script[data-gtag-loader]')) {
      const gtagScript = document.createElement('script');
      gtagScript.src = `https://www.googletagmanager.com/gtag/js?id=${analyticsId}`;
      gtagScript.async = true;
      gtagScript.setAttribute('data-gtag-loader', 'remote');
      document.head.appendChild(gtagScript);
    }

    window.gtag('js', new Date());
    window.gtag('config', analyticsId, {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  };

  initializeAnalytics();

  const getCtaVariant = () => {
    if (!ctaVariants) return null;
    const keys = Object.keys(ctaVariants);
    if (!keys.length) return null;

    try {
      const stored = window.localStorage.getItem('tfoster_cta_variant');
      if (stored && keys.includes(stored)) {
        return stored;
      }
    } catch (error) {
      // Ignore storage errors
    }

    const randomKey = keys[Math.floor(Math.random() * keys.length)];

    try {
      window.localStorage.setItem('tfoster_cta_variant', randomKey);
    } catch (error) {
      // Ignore storage errors
    }

    return randomKey;
  };

  const ctaVariantKey = getCtaVariant();
  const ctaVariantText = ctaVariantKey && ctaVariants ? ctaVariants[ctaVariantKey] : null;

  if (ctaVariantText) {
    document.querySelectorAll('[data-ab-test="book-cta"]').forEach((button) => {
      button.textContent = ctaVariantText;
      button.setAttribute('data-cta-variant', ctaVariantKey);
    });

    if (mobileCta) {
      mobileCta.textContent = ctaVariantText;
      mobileCta.setAttribute('data-cta-variant', ctaVariantKey);
    }
  }

  const trackEvent = (name, params = {}) => {
    if (window.gtag && analyticsId && analyticsId !== 'G-XXXXXXXXXX') {
      window.gtag('event', name, { ...params, page_location: window.location.href });
    }
  };

  if (ctaVariantKey) {
    trackEvent('cta_variant_impression', { variant: ctaVariantKey });
  }

  document.querySelectorAll('[data-track-event]').forEach((element) => {
    element.addEventListener('click', () => {
      const eventName = element.getAttribute('data-track-event');
      const variant = element.getAttribute('data-cta-variant');
      trackEvent(eventName, variant ? { variant } : undefined);
    });
  });

  if (navToggle && navList) {
    const setNav = (open) => {
      navToggle.setAttribute('aria-expanded', String(open));
      navList.classList.toggle('is-open', open);
      body.classList.toggle('nav-open', open);
    };
    const isOpen = () => navToggle.getAttribute('aria-expanded') === 'true';

    // Each page opens and closes the menu itself, in its <head>. This covers older
    // cached copies of a page that don't.
    navToggle.addEventListener('click', () => setNav(!isOpen()));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) {
        setNav(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (isOpen() && !event.target.closest('.header')) {
        setNav(false);
      }
    });

    navList.closest('.header').addEventListener('focusout', (event) => {
      if (isOpen() && event.relatedTarget && !event.relatedTarget.closest('.header')) {
        setNav(false);
      }
    });

    window.matchMedia('(min-width: 75.0625em)').addEventListener('change', () => setNav(false));
  }

  // The header blends into the page at the top and turns solid once content passes under it.
  // On phones the booking bar steps aside while reading down and returns on the way up.
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    body.classList.toggle('is-scrolled', y > 8);
    if (Math.abs(y - lastY) > 6) {
      body.classList.toggle('is-reading', y > lastY && y > 200);
      lastY = y;
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const mobileBar = document.querySelector('.mobile-cta');
  if (mobileBar && 'IntersectionObserver' in window) {
    const equivalentActions = document.querySelectorAll('main .button[data-track-event="book_consult_click"], .fit, .invite, .footer');
    const onScreen = new Set();
    const ctaObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          onScreen.add(entry.target);
        } else {
          onScreen.delete(entry.target);
        }
      });
      mobileBar.classList.toggle('is-suppressed', onScreen.size > 0);
    });
    equivalentActions.forEach((element) => ctaObserver.observe(element));
  }

  // Home: "I'm in Indiana, looking for help with..." Choices can describe someone's
  // health, so they are never tracked, stored or sent.
  const fitForm = document.querySelector('[data-fit]');
  const fitAnswer = document.querySelector('[data-fit-answer]');
  const fitStatus = document.querySelector('[data-fit-status]');
  if (fitForm && fitAnswer) {
    const rates = '$130 for the 90-minute intake, then $120 per 55-minute session.';
    const packages = 'Packages run from $750 to $1,200, or $450 a month for ongoing support. Payment plans are available.';
    const therapyCost = (pay, plan) => {
      if (pay === 'network') {
        return `I'm in network with ${plan}. Plans differ, so ask yours whether I'm covered and what your deductible and copay would be.`;
      }
      if (pay === 'other') {
        return `${rates} I can give you a superbill to send to your insurer. Not every plan pays anything back, so ask yours first.`;
      }
      return `${rates} Limited sliding-scale spots are available, based on financial need.`;
    };

    const answerFor = (place, need, pay, plan) => {
      if (need === 'coaching') {
        return {
          title: 'Coaching could be a fit.',
          intro: 'We would work on values, next steps, and follow-through. Coaching is not mental health treatment.',
          rows: [
            ['Where', place === 'in' ? 'Virtually.' : 'Virtually, if your state permits coaching. We can confirm that in the consultation.'],
            ['Cost', `${pay === 'self' ? '' : 'Insurance does not cover coaching. '}${packages}`],
          ],
          link: ['coaching.html', 'See coaching packages'],
          book: true,
        };
      }
      if (place === 'out' && need === 'unsure') {
        return {
          title: 'Coaching may be an option.',
          intro: "I can't provide therapy outside Indiana, but I offer coaching virtually in states that permit it. The free 20-minute phone consultation is where we find out whether it suits what you need.",
          rows: [
            ['Coaching', `For goals, decisions, and changes in work or life. It is not mental health treatment. ${pay === 'self' ? '' : 'Insurance does not cover it. '}${packages}`],
            ['If you want therapy', 'A therapist licensed in your state is the right place to start.'],
            ['If you need help now', 'Call or text <a href="tel:988">988</a>, any time.'],
          ],
          link: ['coaching.html', 'Read about coaching'],
          book: true,
        };
      }
      if (place === 'out') {
        return {
          title: "I can't provide therapy outside Indiana.",
          intro: 'Therapy is only for adults who are physically in Indiana during sessions. A therapist licensed in your state is the right place to start.',
          rows: [
            ['If you need help now', 'Call or text <a href="tel:988">988</a>, any time.'],
            ['Coaching', 'I offer it virtually in states that permit it, for goals and transitions. It does not replace therapy.'],
          ],
          link: ['coaching.html', 'Read about coaching'],
          book: false,
        };
      }
      return {
        title: need === 'unsure' ? "You don't need the right words yet." : 'Counseling could be a fit.',
        intro: need === 'trauma'
          ? "I'm a Certified EMDR Therapist, and we go at your pace. You don't have to tell the whole story on the first call."
          : 'The free 20-minute phone consultation is where we find out together.',
        rows: [
          ['Where', 'In person in Bloomington, or by secure telehealth anywhere in Indiana.'],
          ['Cost', therapyCost(pay, plan)],
        ],
        link: ['counseling.html', 'How counseling works'],
        book: true,
      };
    };

    let shown = '';
    const updateFit = () => {
      fitForm.querySelectorAll('select').forEach((select) => {
        select.previousElementSibling.textContent = select.selectedOptions[0].textContent;
      });
      const { place, need, pay } = fitForm.elements;
      const plan = pay.selectedOptions[0].dataset.plan;
      const answer = answerFor(place.value, need.value, pay.value, plan);
      const rows = answer.rows.map(([term, text]) => `<div><dt>${term}</dt><dd>${text}</dd></div>`).join('');
      const button = answer.book ? `<a class="button" href="contact.html">${ctaVariantText || 'Book a 20-min consultation'}</a>` : '';
      const markup = `<div><h3>${answer.title}</h3><p>${answer.intro}</p></div><div><dl>${rows}</dl><div class="actions">${button}<a class="text-link" href="${answer.link[0]}">${answer.link[1]}</a></div></div>`;
      if (markup === shown) return;
      shown = markup;
      fitAnswer.innerHTML = markup;
      const bookLink = fitAnswer.querySelector('.button');
      if (bookLink) {
        bookLink.addEventListener('click', () => trackEvent('book_consult_click', ctaVariantKey ? { variant: ctaVariantKey } : undefined));
      }
    };

    // Only a visitor's own change is announced, and only its headline.
    fitForm.addEventListener('change', () => {
      updateFit();
      fitStatus.textContent = `${fitAnswer.querySelector('h3').textContent} Details follow.`;
    });
    fitForm.addEventListener('submit', (event) => event.preventDefault());
    window.addEventListener('pageshow', updateFit);
    updateFit();
  }

  // Resources: six breaths, four seconds in and six out.
  const breath = document.querySelector('[data-breath]');
  if (breath) {
    const cue = breath.querySelector('[data-breath-cue]');
    const toggle = breath.querySelector('[data-breath-toggle]');
    let timer = null;

    const stop = (message) => {
      window.clearTimeout(timer);
      timer = null;
      delete breath.dataset.phase;
      cue.textContent = message;
      toggle.textContent = 'Start again';
    };
    const step = (count) => {
      if (count === 12) {
        stop("That's one minute.");
        return;
      }
      const breathingIn = count % 2 === 0;
      breath.dataset.phase = breathingIn ? 'in' : 'out';
      cue.textContent = breathingIn ? 'Breathe in' : 'Breathe out';
      timer = window.setTimeout(() => step(count + 1), breathingIn ? 4000 : 6000);
    };

    toggle.addEventListener('click', () => {
      if (timer) {
        stop('');
      } else {
        toggle.textContent = 'Stop';
        step(0);
      }
    });
  }

  const yearElement = document.getElementById('current-year');
  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }

  const portalUrl = body.dataset.portalUrl;
  if (portalUrl && portalLink) {
    portalLink.setAttribute('href', portalUrl);
    portalLink.addEventListener('click', () => trackEvent('portal_visit'));
  }

  if (contactForms.length && body.dataset.contactEndpoint) {
    const endpoint = body.dataset.contactEndpoint;

    const buildMessageBody = (formData) => {
      const field = (name) => (formData.get(name) || '').trim();
      const phone = field('Phone');
      const lines = [`Name: ${field('Name')}`, `Email: ${field('Email')}`];
      if (phone) {
        lines.push(`Phone: ${phone}`, `Okay to leave a voicemail: ${field('Voicemail') || 'No'}`);
      }
      if (field('Times')) lines.push(`Good times: ${field('Times')}`);
      if (field('Message')) lines.push('', field('Message'));
      return lines.join('\n');
    };
    const subject = 'Consultation request from website';

    contactForms.forEach((form) => {
      form.setAttribute('action', endpoint);

      const fallbackPanel = form.querySelector('[data-mailto-fallback]');
      const statusEl = fallbackPanel ? fallbackPanel.querySelector('[data-copy-status]') : null;

      const reportStatus = (message) => {
        if (statusEl) {
          statusEl.textContent = message;
        }
      };

      const writeClipboard = (text, successMessage) => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => reportStatus(successMessage),
            () => reportStatus('Could not copy automatically. Please select the text and copy it.')
          );
        } else {
          reportStatus('Could not copy automatically. Please select the text and copy it.');
        }
      };

      const copyMessage = () => writeClipboard(
        `To: ${endpoint.slice('mailto:'.length)}\nSubject: ${subject}\n\n${buildMessageBody(new FormData(form))}`,
        `Your message was copied. Paste it into an email to ${endpoint.slice('mailto:'.length)}.`
      );
      const showFallback = () => {
        fallbackPanel.hidden = false;
        fallbackPanel.focus({ preventScroll: true });
        fallbackPanel.scrollIntoView({ block: 'center' });
      };

      // Voicemail only matters once there is a number to call.
      const phoneInput = form.querySelector('[name="Phone"]');
      const voicemail = form.querySelector('[data-voicemail]');
      if (phoneInput && voicemail) {
        const syncVoicemail = () => { voicemail.hidden = !phoneInput.value.trim(); };
        phoneInput.addEventListener('input', syncVoicemail);
        window.addEventListener('pageshow', syncVoicemail);
        syncVoicemail();
      }

      const copyFirst = form.querySelector('[data-copy-first]');
      if (copyFirst && fallbackPanel) {
        copyFirst.addEventListener('click', () => {
          if (!form.reportValidity()) return;
          showFallback();
          copyMessage();
        });
      }

      if (fallbackPanel && endpoint.startsWith('mailto:')) {
        const emailAddress = endpoint.slice('mailto:'.length);
        const copyEmailButton = fallbackPanel.querySelector('[data-copy-email]');
        const copyMessageButton = fallbackPanel.querySelector('[data-copy-message]');

        if (copyEmailButton) {
          copyEmailButton.addEventListener('click', () => {
            writeClipboard(emailAddress, 'Email address copied.');
          });
        }

        if (copyMessageButton) {
          copyMessageButton.addEventListener('click', () => {
            copyMessage();
          });
        }
      }

      form.addEventListener('submit', (event) => {
        const formData = new FormData(form);
        trackEvent('contact_submit', { label: 'contact_form' });

        if (endpoint.startsWith('mailto:')) {
          event.preventDefault();
          const mailtoUrl = `${endpoint}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildMessageBody(formData))}`;

          if (fallbackPanel) {
            showFallback();
          }

          window.location.href = mailtoUrl;
        }
      });
    });
  }
});
