import { getStore } from "@netlify/blobs";
import { esc, money, CSS, ORIGIN, faqHtml, faqLd, UPDATE_QA, ago, num, fmtDate } from "./seo.mts";
import { jobSlug, coShard } from "./jobid.mts";

// /company/<slug>: one page per company with at least HUB_MIN open jobs. Data is written by writeJobShards into 16 shard blobs (snap-co-x).
export type CoRec = { s: string; n: string; cnt: number; d1: number; d7: number; roles: [string, number][]; states: [string, number][]; pay: [number, number, number] | null; remote: number; jobs: [string, string, string, string, string][] };
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
const top = (m: Map<string, number>, n: number) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);

export async function writeCompanyShards(list: any[], hub: Map<string, { name: string; n: number }>, store: any): Promise<string[]> {
  const now = Date.now(), byName = new Map<string, string>([...hub].map(([s, v]) => [v.name, s]));
  const acc = new Map<string, { jobs: any[]; roles: Map<string, number>; states: Map<string, number>; lo: number[]; hi: number[]; remote: number; d1: number; d7: number }>();
  for (const j of list) {
    const s = byName.get(j.company); if (!s) continue;
    const a = acc.get(s) || acc.set(s, { jobs: [], roles: new Map(), states: new Map(), lo: [], hi: [], remote: 0, d1: 0, d7: 0 }).get(s)!;
    if (a.jobs.length < 40) a.jobs.push(j);
    if (j.role) a.roles.set(j.role, (a.roles.get(j.role) || 0) + 1);
    for (const st of (j.states || []) as string[]) if (st && !/^(Unspecified|Remote)/.test(st)) a.states.set(st, (a.states.get(st) || 0) + 1);
    if (j.remote) a.remote++;
    if (j.salary_min && (j.salary_cur || "USD") === "USD") { a.lo.push(j.salary_min); a.hi.push(j.salary_max || j.salary_min); }
    const t = Date.parse(j.posted || ""); if (t && t <= now + 36e5) { if (now - t <= 864e5) a.d1++; if (now - t <= 7 * 864e5) a.d7++; }
  }
  const shards = new Map<string, CoRec[]>();
  for (const [s, a] of acc) {
    const rec: CoRec = { s, n: hub.get(s)!.name, cnt: hub.get(s)!.n, d1: a.d1, d7: a.d7, roles: top(a.roles, 8), states: top(a.states, 6), pay: a.lo.length >= 3 ? [med(a.lo), med(a.hi), a.lo.length] : null, remote: Math.round(a.remote / hub.get(s)!.n * 100),
      jobs: a.jobs.map(j => [jobSlug(j), j.title, j.location || "", j.posted || "", j.salary_min ? `${money(j.salary_min, j.salary_cur)}${j.salary_max && j.salary_max !== j.salary_min ? "–" + money(j.salary_max, j.salary_cur).replace(/^\D+/, "") : ""}` : ""]) };
    const k = coShard(s); (shards.get(k) || shards.set(k, []).get(k)!).push(rec);
  }
  for (const k of "0123456789abcdef") await store.setJSON(`snap-co-${k}`, shards.get(k) || []);
  await store.setJSON("snap-co-list", [...acc.keys()]);
  return [...acc.keys()];
}

const memo = new Map<string, { t: number; m: Map<string, CoRec> | null }>();
export async function findCompany(slug: string): Promise<{ rec: CoRec | null; ok: boolean }> {
  const k = coShard(slug); let h = memo.get(k);
  if (!h || Date.now() - h.t > 10 * 60 * 1000) { const arr = (await getStore("feed").get(`snap-co-${k}`, { type: "json" }).catch(() => null)) as CoRec[] | null; h = { t: Date.now(), m: arr ? new Map(arr.map(r => [r.s, r])) : null }; memo.set(k, h); }
  return { rec: h.m?.get(slug) || null, ok: !!h.m };
}

export function renderCompany(r: CoRec): string {
  const url = `${ORIGIN}/company/${r.s}`, today = fmtDate(Date.now());
  const title = `${r.n} Jobs: ${num(r.cnt)} Open Roles${r.d7 ? `, ${num(r.d7)} New This Week` : ""}`;
  const roleTxt = r.roles.slice(0, 4).map(([x, n]) => `${x.toLowerCase()} (${num(n)})`).join(", ");
  const stTxt = r.states.slice(0, 4).map(([x, n]) => `${x} (${num(n)})`).join(", ");
  const payTxt = r.pay ? `${money(r.pay[0], "USD")}–${money(r.pay[1], "USD")}` : "";
  const answer = `As of ${today}, ${r.n} has ${num(r.cnt)} open jobs on Job Finder, read from its own careers page. ${num(r.d1)} were posted in the last 24 hours and ${num(r.d7)} in the last 7 days.${roleTxt ? ` The most openings are in ${roleTxt}.` : ""}${payTxt ? ` Among the ${num(r.pay![2])} roles that list pay, the typical range is ${payTxt} a year (USD).` : ""}`;
  const desc = `${num(r.cnt)} open ${r.n} jobs, ${num(r.d7)} posted in the last 7 days.${payTxt ? ` Typical listed pay ${payTxt}.` : ""} Updated hourly from the ${r.n} careers page.`.slice(0, 160);
  const qa = [
    { q: `How many jobs does ${r.n} have open?`, a: `${r.n} has ${num(r.cnt)} open jobs on Job Finder as of ${today}, with ${num(r.d7)} posted in the last 7 days.` },
    ...(roleTxt ? [{ q: `What kinds of jobs is ${r.n} hiring for?`, a: `The most openings at ${r.n} are in ${roleTxt}.` }] : []),
    ...(stTxt ? [{ q: `Where are the ${r.n} jobs located?`, a: `The most ${r.n} openings are in ${stTxt}.${r.remote ? ` About ${r.remote}% of roles are remote-friendly.` : ""}` }] : []),
    ...(payTxt ? [{ q: `How much does ${r.n} pay?`, a: `Among the ${num(r.pay![2])} ${r.n} roles that list pay, the typical range is ${payTxt} a year (USD).` }] : []),
    UPDATE_QA,
  ];
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Job Finder", item: ORIGIN + "/" }, { "@type": "ListItem", position: 2, name: `${r.n} jobs`, item: url }] },
    faqLd(qa),
    { "@type": "WebPage", name: title, url, dateModified: new Date().toISOString(), isPartOf: { "@type": "WebSite", name: "Job Finder", url: ORIGIN }, about: { "@type": "Organization", name: r.n } },
    { "@type": "ItemList", name: `${r.n} jobs`, numberOfItems: r.jobs.length, itemListElement: r.jobs.slice(0, 20).map((j, i) => ({ "@type": "ListItem", position: i + 1, name: `${j[1]} at ${r.n}`, url: `${ORIGIN}/job/${j[0]}` })) },
  ] };
  const rows = r.jobs.map(j => `<li><a href="/job/${esc(j[0])}"><span class="t">${esc(j[1])}</span><span class="c">${esc(j[2] || "Location not listed")}${j[4] ? ` · <b class="pay">${esc(j[4])}</b>` : ""}</span></a><span class="d">${esc(ago(j[3]))}</span></li>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Job Finder</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:image" content="${ORIGIN}/icon-512.png">
<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<style>${CSS}</style></head>
<body><div class="w"><div class="top"><a class="logo" href="/" aria-label="Job Finder home"><img src="/logo.png?v=2" alt="Job Finder" width="56" height="56"></a><a class="home" href="/">Search all jobs on Job Finder<span aria-hidden="true"> →</span></a></div>
<nav class="crumb"><a href="/">Job Finder</a> › ${esc(r.n)}</nav>
<h1>${esc(r.n)} Jobs</h1>
<div class="ans"><p>${esc(answer)}</p></div>
<h2>Newest ${esc(r.n)} jobs</h2><ul class="jobs">${rows}</ul>
<a class="cta" href="/?q=${encodeURIComponent(r.n)}">See all ${num(r.cnt)} ${esc(r.n)} jobs</a>
<h2>${esc(r.n)} jobs by category</h2><div class="cols"><div class="box"><ul>${r.roles.map(([x, n]) => `<li>${esc(x)} <span>${num(n)}</span></li>`).join("")}</ul></div>${r.states.length ? `<div class="box"><h3>Top locations</h3><ul>${r.states.map(([x, n]) => `<li>${esc(x)} <span>${num(n)}</span></li>`).join("")}</ul></div>` : ""}</div>
${faqHtml(qa)}
<footer><span>&copy; 2026 Jobfinder.fyi</span><a href="/">Search all jobs</a><a href="/jobs/new-jobs-today">New jobs today</a><a href="/privacy.html">Privacy</a></footer></div></body></html>`;
}
