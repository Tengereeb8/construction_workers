import type { Worker } from '../App';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/+$/, '');
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

type SupabaseWorker = {
  id: number | string;
  name: string;
  title: string | null;
  profession: Worker['profession'];
  experience_years: number | null;
  location: string | null;
  skills: string[] | null;
  phone: string | null;
  rating: number | string | null;
  reviews: number | null;
  profile_picture_url: string | null;
  featured: boolean | null;
  previous_jobs: unknown;
};

function toWorker(row: SupabaseWorker): Worker {
  const previousJobs = Array.isArray(row.previous_jobs)
    ? row.previous_jobs.filter(
        (job): job is NonNullable<Worker['previousJobs']>[number] =>
          typeof job === 'object' && job !== null && 'title' in job && typeof job.title === 'string',
      )
    : [];

  return {
    id: Number(row.id),
    name: row.name,
    title: row.title || row.profession,
    profession: row.profession,
    years: Number(row.experience_years ?? 0),
    location: row.location ?? '',
    skills: row.skills ?? [],
    phone: row.phone ?? '',
    rating: Number(row.rating ?? 5),
    reviews: Number(row.reviews ?? 0),
    avatar: row.profile_picture_url || 'photo-1500648767791-00dcc994a43e',
    featured: Boolean(row.featured),
    previousJobs,
  };
}

export async function fetchWorkers(): Promise<Worker[]> {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error('VITE_SUPABASE_URL болон VITE_SUPABASE_PUBLISHABLE_KEY тохируулаагүй байна.');
  }

  const endpoint = new URL(`${supabaseUrl}/rest/v1/workers`);
  endpoint.searchParams.set(
    'select',
    'id,name,title,profession,experience_years,location,skills,phone,rating,reviews,profile_picture_url,featured,previous_jobs',
  );
  endpoint.searchParams.set('order', 'id.asc');

  const response = await fetch(endpoint, {
    headers: {
      apikey: supabasePublishableKey,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null;
    if (response.status === 404) {
      throw new Error('Supabase дээр public.workers хүснэгт байхгүй эсвэл Data API-д нээгээгүй байна. supabase/schema.sql-г ажиллуулна уу.');
    }
    throw new Error(body?.message || `Supabase хүсэлт амжилтгүй: ${response.status}`);
  }

  const rows = await response.json() as SupabaseWorker[];
  return rows.map(toWorker);
}
