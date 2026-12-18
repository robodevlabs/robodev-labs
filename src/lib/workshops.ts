import { supabase } from '../db/supabase';
import {
  workshopsData,
  type CurriculumModule,
  type FAQ,
  type Workshop,
} from '../data/workshops';

export interface AcademyWorkshopRow {
  slug: string;
  id?: string | null;
  title: string;
  short_title?: string | null;
  description?: string | null;
  tagline?: string | null;
  level?: string | null;
  format?: string | null;
  duration?: string | null;
  schedule_label?: string | null;
  starts_at?: string | null;
  price?: string | null;
  is_free?: boolean | null;
  is_featured?: boolean | null;
  status?: string | null;
  is_open?: boolean | null;
  registration_url?: string | null;
  payment_url?: string | null;
  has_certificate?: boolean | null;
  instructor?: string | null;
  instructor_title?: string | null;
  instructor_bio?: string | null;
  provider?: string | null;
  language?: string | null;
  outcomes?: string[] | null;
  what_you_will_build?: string[] | null;
  curriculum?: CurriculumModule[] | null;
  skills?: string[] | null;
  tools?: string[] | null;
  faqs?: FAQ[] | null;
  related_ids?: string[] | null;
  target_audience?: string[] | null;
  prerequisites?: string[] | null;
  includes?: string[] | null;
  long_description?: string | null;
  testimonials?: Workshop['testimonials'] | null;
  reviews?: Workshop['reviews'] | null;
  sort_order?: number | null;
}

function normalizeStatus(status: string | null | undefined): Workshop['status'] {
  if (status === 'open' || status === 'completed' || status === 'upcoming') {
    return status;
  }
  return 'upcoming';
}

function asStringArray(value: unknown): string[] | undefined {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : undefined;
}

/**
 * Maps a `public.academy_workshops` row to the frontend `Workshop` shape,
 * using matching fallback values from `src/data/workshops.ts` when optional fields are null.
 */
export function mapRowToWorkshop(row: AcademyWorkshopRow): Workshop {
  const fallback = workshopsData.find((w) => w.slug === row.slug);

  return {
    id: row.id ?? fallback?.id ?? `ws-${row.slug}`,
    slug: row.slug,
    title: row.title || fallback?.title || row.slug,
    shortTitle: row.short_title ?? fallback?.shortTitle,
    description: row.description ?? fallback?.description ?? '',
    tagline: row.tagline ?? fallback?.tagline,
    level: row.level ?? fallback?.level ?? 'Beginner',
    format: row.format ?? fallback?.format ?? 'Live Online',
    duration: row.duration ?? fallback?.duration ?? '',
    date: row.schedule_label ?? fallback?.date ?? 'Date to be announced',
    startsAt: row.starts_at ?? fallback?.startsAt,
    price: row.price ?? fallback?.price ?? 'FREE',
    isFree: row.is_free ?? fallback?.isFree ?? true,
    isFeatured: row.is_featured ?? fallback?.isFeatured ?? false,
    status: normalizeStatus(row.status ?? fallback?.status),
    isOpen: row.is_open ?? fallback?.isOpen,
    registrationUrl:
      row.registration_url ?? fallback?.registrationUrl ?? `/academy/register?workshop=${row.slug}`,
    paymentUrl: row.payment_url ?? fallback?.paymentUrl,
    hasCertificate: row.has_certificate ?? fallback?.hasCertificate ?? false,
    instructor: row.instructor ?? fallback?.instructor,
    instructorTitle: row.instructor_title ?? fallback?.instructorTitle,
    instructorBio: row.instructor_bio ?? fallback?.instructorBio,
    provider: row.provider ?? fallback?.provider,
    language: row.language ?? fallback?.language,
    outcomes: asStringArray(row.outcomes) ?? fallback?.outcomes,
    whatYouWillBuild: asStringArray(row.what_you_will_build) ?? fallback?.whatYouWillBuild,
    curriculum: Array.isArray(row.curriculum) ? row.curriculum : fallback?.curriculum,
    skills: asStringArray(row.skills) ?? fallback?.skills,
    tools: asStringArray(row.tools) ?? fallback?.tools,
    faqs: Array.isArray(row.faqs) ? row.faqs : fallback?.faqs,
    relatedIds: asStringArray(row.related_ids) ?? fallback?.relatedIds,
    targetAudience: asStringArray(row.target_audience) ?? fallback?.targetAudience,
    prerequisites: asStringArray(row.prerequisites) ?? fallback?.prerequisites,
    includes: asStringArray(row.includes) ?? fallback?.includes,
    longDescription: row.long_description ?? fallback?.longDescription,
    testimonials: Array.isArray(row.testimonials) ? row.testimonials : fallback?.testimonials,
    reviews: Array.isArray(row.reviews) ? row.reviews : fallback?.reviews,
  };
}

/**
 * Fetches published workshops from Supabase (`public.academy_workshops`) at build time,
 * falling back to `workshopsData` in `src/data/workshops.ts` if unconfigured or unavailable.
 */
export async function getWorkshops(): Promise<Workshop[]> {
  if (!supabase) {
    return workshopsData;
  }

  try {
    const { data, error } = await supabase
      .from('academy_workshops')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      if (error) {
        console.warn('[academy] Failed to fetch workshops from Supabase, using fallback:', error.message);
      }
      return workshopsData;
    }

    return (data as AcademyWorkshopRow[]).map(mapRowToWorkshop);
  } catch (err) {
    console.warn('[academy] Error fetching workshops from Supabase, using fallback:', err);
    return workshopsData;
  }
}
