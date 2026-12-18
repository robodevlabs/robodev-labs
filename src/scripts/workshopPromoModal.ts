import { isWorkshopRegistrationOpen } from '../data/workshops';
import { renderCountdownElement } from './workshopCountdown';
import { fetchLiveWorkshops } from './workshopLiveSync';

const STORAGE_PREFIX = 'robodev_workshop_promo_seen_';

function hasSeenPromo(slug: string): boolean {
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${slug}`) === '1';
  } catch {
    return false;
  }
}

function markPromoSeen(slug: string): void {
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${slug}`, '1');
  } catch {
    // Ignore storage errors in private/restricted contexts
  }
}

export async function initWorkshopPromoModal(): Promise<void> {
  const modal = document.getElementById('workshop-promo-modal');
  if (!(modal instanceof HTMLElement)) return;

  const slug = modal.getAttribute('data-workshop-slug') || 'ai-automation';

  // Do not pop up if already on the registration page or already seen on a previous visit
  if (window.location.pathname.startsWith('/academy/register') || hasSeenPromo(slug)) {
    return;
  }

  // Live sync with Supabase before deciding to show (if closed/completed, stay hidden)
  const liveWorkshops = await fetchLiveWorkshops();
  const liveMatch = liveWorkshops?.find((w) => w.slug === slug);

  if (liveMatch) {
    if (!isWorkshopRegistrationOpen(liveMatch)) {
      return;
    }

    const scheduleEl = document.getElementById('wpm-schedule-label');
    if (scheduleEl) {
      scheduleEl.textContent = liveMatch.date ?? 'Date to be announced';
    }

    const cdRoot = document.getElementById('wpm-countdown');
    if (cdRoot) {
      cdRoot.setAttribute('data-target-date', liveMatch.startsAt ?? liveMatch.date ?? '');
      cdRoot.setAttribute('data-schedule-label', liveMatch.date ?? 'Date to be announced');
      cdRoot.setAttribute('data-workshop-status', liveMatch.status);
      renderCountdownElement(cdRoot);
    }
  }

  const closeBtn = document.getElementById('wpm-close-btn');
  const laterBtn = document.getElementById('wpm-later-btn');
  const registerCta = document.getElementById('wpm-register-cta');
  const detailsCta = document.getElementById('wpm-details-cta');

  let isOpen = false;
  let prevOverflow = '';

  const closeModal = (): void => {
    if (!isOpen) return;
    isOpen = false;
    markPromoSeen(slug);
    modal.classList.remove('is-open');
    document.body.style.overflow = prevOverflow;
    window.setTimeout(() => {
      if (!isOpen) modal.hidden = true;
    }, 260);
    document.removeEventListener('keydown', onKeyDown);
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };

  const openModal = (): void => {
    if (isOpen || hasSeenPromo(slug)) return;
    isOpen = true;
    // Mark seen immediately on first display so reloads never re-trigger it
    markPromoSeen(slug);
    prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modal.hidden = false;
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
    });
    document.addEventListener('keydown', onKeyDown);
  };

  closeBtn?.addEventListener('click', closeModal);
  laterBtn?.addEventListener('click', closeModal);
  registerCta?.addEventListener('click', () => markPromoSeen(slug));
  detailsCta?.addEventListener('click', () => markPromoSeen(slug));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });

  window.setTimeout(openModal, 900);
}
