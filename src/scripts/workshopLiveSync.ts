import { supabase } from '../db/supabase';
import {
  getWorkshopRegisterHref,
  isWorkshopComingSoon,
  isWorkshopRegistrationOpen,
  type Workshop,
} from '../data/workshops';
import { mapRowToWorkshop, type AcademyWorkshopRow } from '../lib/workshops';
import { renderCountdownElement } from './workshopCountdown';

const LIVE_SELECT_COLUMNS =
  'slug, title, short_title, tagline, description, format, duration, schedule_label, starts_at, price, is_free, is_featured, status, is_open, registration_url, payment_url';

export async function fetchLiveWorkshops(): Promise<Workshop[] | null> {
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('academy_workshops')
      .select(LIVE_SELECT_COLUMNS)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) return null;
    return (data as AcademyWorkshopRow[]).map(mapRowToWorkshop);
  } catch {
    return null;
  }
}

function setTextAll(selector: string, value: string): void {
  document.querySelectorAll(selector).forEach((el) => {
    el.textContent = value;
  });
}

function syncEnrollAction(
  el: HTMLElement | null,
  workshop: Workshop,
  label: string
): void {
  if (!el) return;

  const isOpen = isWorkshopRegistrationOpen(workshop);
  const href = workshop.paymentUrl ?? getWorkshopRegisterHref(workshop);
  const isExternal = Boolean(workshop.paymentUrl && /^https?:\/\//i.test(workshop.paymentUrl));

  const span = el.querySelector('span');
  if (span) {
    span.textContent = label;
  } else {
    el.textContent = label;
  }

  el.classList.toggle('wt-btn-disabled', !isOpen);
  el.classList.toggle('is-disabled', !isOpen);

  if (!isOpen) {
    el.setAttribute('aria-disabled', 'true');
    if (el instanceof HTMLButtonElement) {
      el.disabled = true;
    } else if (el instanceof HTMLAnchorElement) {
      el.removeAttribute('href');
      el.removeAttribute('target');
      el.removeAttribute('rel');
    }
    return;
  }

  el.removeAttribute('aria-disabled');
  if (el instanceof HTMLButtonElement) {
    el.disabled = false;
    el.addEventListener(
      'click',
      () => {
        if (isExternal) {
          window.open(href, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = href;
        }
      },
      { once: true }
    );
  } else if (el instanceof HTMLAnchorElement) {
    el.href = href;
    if (isExternal) {
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    } else {
      el.removeAttribute('target');
      el.removeAttribute('rel');
    }
  }
}

/**
 * Syncs live Supabase workshop status, schedule, and pricing on `/academy`.
 */
export async function initAcademyLiveSync(): Promise<void> {
  const workshops = await fetchLiveWorkshops();
  if (!workshops) return;

  const featuredHeader = document.querySelector<HTMLElement>('[data-live-featured-slug]');
  const featuredSlug = featuredHeader?.getAttribute('data-live-featured-slug');
  const featured =
    (featuredSlug ? workshops.find((w) => w.slug === featuredSlug) : undefined) ??
    workshops.find((w) => w.isFeatured) ??
    workshops[0];

  if (featured) {
    const statusText =
      featured.status === 'open'
        ? 'Registration Open'
        : featured.status === 'completed'
          ? 'Completed'
          : 'Upcoming Session';
    setTextAll('[data-live-featured-status-text]', statusText);
    setTextAll('[data-live-featured-date]', featured.date ?? 'To be announced');
    setTextAll('[data-live-featured-price]', featured.isFree ? 'Free' : featured.price);
    setTextAll(
      '[data-live-featured-price-note]',
      featured.isFree ? '100% Free · No payment required' : 'One-time admission'
    );

    const enrollCta = document.getElementById('featured-enroll-cta');
    const enrollLabel = featured.isFree ? 'Register — Free' : `Enroll — ${featured.price}`;
    syncEnrollAction(enrollCta, featured, enrollLabel);

    const featuredCd = document.getElementById('featured-workshop-countdown');
    if (featuredCd) {
      featuredCd.setAttribute('data-target-date', featured.startsAt ?? featured.date ?? '');
      featuredCd.setAttribute('data-schedule-label', featured.date ?? 'Date to be announced');
      featuredCd.setAttribute('data-workshop-status', featured.status);
      renderCountdownElement(featuredCd);
    }
  }

  for (const workshop of workshops) {
    const card = document.querySelector<HTMLElement>(
      `[data-workshop-card-slug="${CSS.escape(workshop.slug)}"]`
    );
    if (!card) continue;

    const statusBadge = card.querySelector<HTMLElement>('[data-live-card-status]');
    if (statusBadge) {
      statusBadge.classList.remove('studio-pill--open', 'studio-pill--upcoming');
      if (workshop.status === 'open') {
        statusBadge.classList.add('studio-pill--open');
        statusBadge.textContent = 'Open · 50 seats';
      } else if (workshop.status === 'completed') {
        statusBadge.textContent = 'Completed';
      } else {
        statusBadge.classList.add('studio-pill--upcoming');
        statusBadge.textContent = 'Upcoming';
      }
    }

    const priceWrap = card.querySelector<HTMLElement>('[data-live-card-price]');
    if (priceWrap) {
      priceWrap.replaceChildren();
      const span = document.createElement('span');
      span.className = workshop.isFree ? 'studio-price-free' : 'studio-price-val';
      span.textContent = workshop.isFree ? 'Free' : workshop.price;
      priceWrap.appendChild(span);
    }
  }
}

/**
 * Syncs live Supabase workshop status, schedule, countdown, pricing, and CTAs
 * on `/academy/courses/[slug]`.
 */
export async function initCourseLiveSync(): Promise<void> {
  const card = document.querySelector<HTMLElement>('[data-live-course-slug]');
  const slug = card?.getAttribute('data-live-course-slug');
  if (!slug) return;

  const workshops = await fetchLiveWorkshops();
  const course = workshops?.find((w) => w.slug === slug);
  if (!course) return;

  const registrationLabel =
    course.status === 'open'
      ? 'Registration Open'
      : course.status === 'upcoming'
        ? 'Registration Opening Soon'
        : 'Workshop Completed';

  setTextAll('[data-live-course-status]', registrationLabel);
  setTextAll('[data-live-course-date]', course.date ?? 'Date to be announced');
  setTextAll('[data-live-course-price]', course.isFree ? 'Free' : course.price);
  setTextAll(
    '[data-live-course-price-note]',
    course.isFree ? '100% Free · No payment required' : 'One-time registration'
  );

  const ctaLabel = course.isFree ? 'Enroll for Free' : 'Book a Seat →';
  syncEnrollAction(document.getElementById('hero-enroll-cta'), course, ctaLabel);

  const stickyPrice = course.price.replace(/^NPR\s*/i, '').trim();
  const stickyLabel = course.isFree
    ? 'Enroll for Free'
    : isWorkshopComingSoon(course)
      ? 'Coming Soon'
      : `Enroll for NPR ${stickyPrice}`;
  syncEnrollAction(document.getElementById('sticky-top-enroll-cta'), course, stickyLabel);

  document.querySelectorAll<HTMLElement>('[data-workshop-countdown]').forEach((cdRoot) => {
    const target = course.startsAt ?? course.date ?? '';
    cdRoot.setAttribute('data-target-date', target);
    cdRoot.setAttribute('data-schedule-label', course.date ?? 'Date to be announced');
    cdRoot.setAttribute('data-workshop-status', course.status);
    renderCountdownElement(cdRoot);
  });
}
