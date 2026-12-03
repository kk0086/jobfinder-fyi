import type { Config } from "@netlify/functions";
import { findCompany, renderCompany } from "../lib/companypage.mts";

// /company/<slug>: jobs at one company, read from the shards written hourly by snapshot-jobs-scheduled.
export default async (req: Request) => {
  const slug = decodeURIComponent(new URL(req.url).pathname.replace(/^\/company\//, "").replace(/\/+$/, "")).toLowerCase();
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
  const { rec, ok } = await findCompany(slug);
  if (!ok) return new Response("Company pages are being prepared. Try again shortly.", { status: 503, headers: { "content-type": "text/plain", "retry-after": "600" } });
  if (!rec) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain", "cache-control": "public, max-age=600" } });
  return new Response(renderCompany(rec), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300", "netlify-cdn-cache-control": "public, durable, s-maxage=3600, stale-while-revalidate=86400" } });
};
export const config: Config = { path: "/company/:slug", method: ["GET"] };
