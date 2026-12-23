import type { Config } from "@netlify/functions";
import { FAMILIES } from "../lib/families.mts";

// /api/families: job-family definitions (same ones the /jobs/<slug> pages count with), used by the homepage for ?fam=<slug>.
export default async () => new Response(JSON.stringify(FAMILIES), { headers: {
  "content-type": "application/json",
  "cache-control": "public, max-age=3600",
  "netlify-cdn-cache-control": "public, durable, s-maxage=86400, stale-while-revalidate=604800",
} });
export const config: Config = { path: "/api/families", method: ["GET"] };
