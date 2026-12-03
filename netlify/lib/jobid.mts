import { createHash } from "node:crypto";

// Shared ids and URLs for the per-job pages (/job/...) and company pages (/company/...).
export const kebab = (s: string) => s.toLowerCase().replace(/&/g, " and ").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const jobId = (j: { company: string; url: string }) => createHash("sha1").update(j.company + "|" + j.url).digest("hex").slice(0, 10);
export const jobSlug = (j: { company: string; title: string; url: string }) => (kebab(j.company + " " + j.title).slice(0, 80).replace(/-+$/, "") || "job") + "-" + jobId(j);
export const SLUG_RE = /^([a-z0-9-]*)-([0-9a-f]{10})$/;
export const coSlug = (company: string) => kebab(company).slice(0, 60).replace(/-+$/, "") || "company";
export const coShard = (slug: string) => createHash("sha1").update(slug).digest("hex")[0];

// Companies that get their own page: at least HUB_MIN open jobs, biggest HUB_MAX of them.
export const HUB_MIN = 8, HUB_MAX = 600;
export function hubCompanies(jobs: { company: string }[]): Map<string, { name: string; n: number }> {
  const c = new Map<string, number>();
  for (const j of jobs) if (j.company) c.set(j.company, (c.get(j.company) || 0) + 1);
  const out = new Map<string, { name: string; n: number }>();
  for (const [name, n] of [...c].filter(([, n]) => n >= HUB_MIN).sort((a, b) => b[1] - a[1]).slice(0, HUB_MAX)) { const s = coSlug(name); if (!out.has(s)) out.set(s, { name, n }); }
  return out;
}
