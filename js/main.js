// @ts-check
// Plain JavaScript: editors read the type comments and point out mistakes. Nothing is built.

/** @typedef {Window & { dataLayer?: unknown[], gtag?: (...args: unknown[]) => void }} AnalyticsWindow */

document.addEventListener('DOMContentLoaded', () => {
  /** @type {AnalyticsWindow} */
  const page = window;
  page.dataLayer = page.dataLayer || [];
  page.gtag =
    page.gtag ||
    function gtag() {
      page.dataLayer.push(arguments);
    };

  const body = document.body;
  /** @type {HTMLElement | null} */
  const navToggle = document.querySelector('.nav-toggle');
  const navList = document.getElementById('site-navigation');
  const mobileCta = document.querySelector('.mobile-cta .button');
  /** @type {NodeListOf<HTMLFormElement>} */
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

    page.gtag('js', new Date());
    page.gtag('config', analyticsId, {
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

    // The phone bar is too small for either wording, so it only carries the label.
    if (mobileCta) {
      mobileCta.setAttribute('data-cta-variant', ctaVariantKey);
    }
  }

  const trackEvent = (name, params = {}) => {
    if (page.gtag && analyticsId && analyticsId !== 'G-XXXXXXXXXX') {
      page.gtag('event', name, { ...params, page_location: window.location.href });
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
      if (isOpen() && event.target instanceof Element && !event.target.closest('.header')) {
        setNav(false);
      }
    });

    /** @type {HTMLElement} */
    const header = navList.closest('.header');
    header.addEventListener('focusout', (event) => {
      if (isOpen() && event.relatedTarget instanceof Element && !event.relatedTarget.closest('.header')) {
        setNav(false);
      }
    });

    // Going back can restore the page exactly as it was left, open menu included.
    window.addEventListener('pageshow', (event) => { if (event.persisted) setNav(false); });
    window.matchMedia('(min-width: 75.0625em)').addEventListener('change', () => setNav(false));
  }

  // The header blends into the page at the top and turns solid once content passes under it.
  const onScroll = () => {
    body.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // The phone booking bar waits until the page's opening button (or, on a page without
  // one, its opening section) has scrolled away, then steps aside for any other booking button.
  const mobileBar = document.querySelector('.mobile-cta');
  if (mobileBar && 'IntersectionObserver' in window) {
    const opening = document.querySelector('main > section');
    const start = opening.querySelector('.button[data-track-event="book_consult_click"]') || opening;
    const inTheWay = new Set();
    const ctaObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting, boundingClientRect }) => {
        const stillAhead = target === start && boundingClientRect.top > 0;
        if (isIntersecting || stillAhead) {
          inTheWay.add(target);
        } else {
          inTheWay.delete(target);
        }
      });
      mobileBar.classList.toggle('is-suppressed', inTheWay.size > 0);
    });
    new Set([start, ...document.querySelectorAll('main .button[data-track-event="book_consult_click"], .fit, .help-lines, .invite, .footer')])
      .forEach((element) => ctaObserver.observe(element));
  }

  // Home: "I'm in Indiana, looking for help with..." Choices can describe someone's
  // health, so they are never tracked, stored or sent.
  /** @type {HTMLFormElement | null} */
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
          // Phones show this just above the sentence, so they leave it out here.
          ['Where', 'In person in Bloomington, or by secure telehealth anywhere in Indiana.', 'wide-only'],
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
      const [place, need, pay] = ['place', 'need', 'pay'].map((name) => /** @type {HTMLSelectElement} */ (fitForm.elements.namedItem(name)));
      const plan = pay.selectedOptions[0].dataset.plan;
      const answer = answerFor(place.value, need.value, pay.value, plan);
      const rows = answer.rows.map(([term, text, only]) => `<div${only ? ` class="${only}"` : ''}><dt>${term}</dt><dd>${text}</dd></div>`).join('');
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
  /** @type {HTMLElement | null} */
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
      if (field('Topic')) lines.push(`Asking about: ${field('Topic')}`);
      if (field('State') && field('Topic') !== 'Therapy') lines.push(`State: ${field('State')}`);
      const times = formData.getAll('Times');
      if (times.length) lines.push(`Good times: ${times.join(', ')}`);
      if (field('Message')) lines.push('', field('Message'));
      return lines.join('\n');
    };
    const subject = 'Consultation request from website';

    contactForms.forEach((form) => {
      form.setAttribute('action', endpoint);

      /** @type {HTMLElement | null} */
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
      /** @type {HTMLInputElement | null} */
      const phoneInput = form.querySelector('[name="Phone"]');
      /** @type {HTMLElement | null} */
      const voicemail = form.querySelector('[data-voicemail]');
      if (phoneInput && voicemail) {
        const syncVoicemail = () => { voicemail.hidden = !phoneInput.value.trim(); };
        phoneInput.addEventListener('input', syncVoicemail);
        window.addEventListener('pageshow', syncVoicemail);
        syncVoicemail();
      }

      // Coaching depends on the visitor's state. Therapy is only in Indiana, so it says that instead.
      /** @type {HTMLElement | null} */
      const stateGroup = form.querySelector('[data-state]');
      /** @type {HTMLElement | null} */
      const therapyNote = form.querySelector('[data-therapy-note]');
      if (stateGroup && therapyNote) {
        const syncState = () => {
          /** @type {HTMLInputElement | null} */
          const topic = form.querySelector('[name="Topic"]:checked');
          const isTherapy = Boolean(topic) && topic.value === 'Therapy';
          stateGroup.hidden = !topic || isTherapy;
          therapyNote.hidden = !isTherapy;
        };
        form.addEventListener('change', syncState);
        window.addEventListener('pageshow', syncState);
        syncState();
      }

      // Written errors beside each field replace the browser's own bubbles.
      form.noValidate = true;
      /** @param {HTMLInputElement} input */
      const problemWith = (input) => {
        const value = input.value.trim();
        if (input.name === 'Name' && !value) return 'Please enter your name.';
        if (input.name === 'Email' && !value) return 'Please enter your email address, so I can reply.';
        if (input.name === 'Email' && !input.validity.valid) return 'Please check your email address. It should look like name@example.com.';
        if (input.name === 'Phone' && value && value.replace(/\D/g, '').length < 7) return 'Please check the phone number, or leave it blank.';
        return '';
      };
      /** @type {NodeListOf<HTMLElement>} */
      const errors = form.querySelectorAll('.form__error');
      const checkedInputs = [...errors].map((error) => {
        const input = error.parentElement.querySelector('input');
        const describedBy = input.getAttribute('aria-describedby') || '';
        const show = () => {
          const problem = problemWith(input);
          error.textContent = problem;
          error.hidden = !problem;
          if (problem) {
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-describedby', `${describedBy} ${error.id}`.trim());
          } else {
            input.removeAttribute('aria-invalid');
            if (describedBy) {
              input.setAttribute('aria-describedby', describedBy);
            } else {
              input.removeAttribute('aria-describedby');
            }
          }
          return !problem;
        };
        // Once a field is marked, it clears as soon as it is put right.
        input.addEventListener('input', () => { if (!error.hidden) show(); });
        return { input, show };
      });
      const isComplete = () => {
        const wrong = checkedInputs.filter(({ show }) => !show());
        if (wrong.length) wrong[0].input.focus();
        return !wrong.length;
      };

      const copyFirst = form.querySelector('[data-copy-first]');
      if (copyFirst && fallbackPanel) {
        copyFirst.addEventListener('click', () => {
          if (!isComplete()) return;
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
        if (!isComplete()) {
          event.preventDefault();
          return;
        }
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
