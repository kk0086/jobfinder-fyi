// Job-family definitions shared by the server-rendered /jobs/<slug> pages and the homepage (?fam=<slug>),
// so the count a landing page promises is exactly what the homepage link shows.
// A job matches when: its role equals spec.role (if set), its lowercased title matches every regex in spec.all,
// and (if spec.alt is set) its role equals alt.role or its title matches alt.re.
export type FamSpec = { label: string; role?: string; all?: string[]; alt?: { role?: string; re?: string } };
const R = String.raw;
const ENG = R`engineer|developer|architect|scientist|researcher|programmer`;
export const FAMILIES: Record<string, FamSpec> = {
  "software-engineer": { label: "Software Engineer", role: "Software engineering", all: [R`engineer|developer|programmer|swe\b`] },
  "ai-engineer": { label: "AI & Machine Learning Engineer", all: [R`\b(ai|a\.i\.|ml|machine learning|llm|genai|generative|deep learning|nlp|computer vision)\b`, ENG] },
  "full-stack-developer": { label: "Full Stack Developer", all: [R`full[- ]?stack`] },
  "devops-engineer": { label: "DevOps & SRE", all: [R`devops|site reliability|\bsre\b|platform engineer|infrastructure engineer|cloud engineer|systems engineer|production engineer`] },
  "security-engineer": { label: "Security Engineer", all: [R`security|appsec|infosec|cyber`, R`engineer|architect|researcher|developer|analyst`] },
  "data-scientist": { label: "Data Scientist", all: [R`data scientist|applied scientist|research scientist|decision scientist|data science`] },
  "product-manager": { label: "Product Manager", role: "Product management", all: [R`product (manager|management|lead|owner)|\bpm\b|group product|head of product|director.*product|product director`] },
  "ux-designer": { label: "UX & Product Designer", all: [R`(ux|ui|product|interaction|visual|experience|service) design|designer|researcher.*ux|ux research`], alt: { role: "UX design", re: R`ux|product design` } },
  "marketing-manager": { label: "Marketing Manager", role: "Marketing", all: [R`manager|director|head|lead`] },
  "business-development": { label: "Business Development", role: "Bizdev" },
  "recruiter": { label: "Recruiter", all: [R`recruit|talent acquisition|sourcer|talent partner`] },
  "sales": { label: "Sales", role: "Sales" },
  "customer-service": { label: "Customer Support", role: "Customer support" },
  "supply-chain-analyst": { label: "Supply Chain Analyst", role: "Supply chain & logistics", all: [R`analyst|analytics|planner|planning|forecast|procurement|sourcing|buyer|coordinator|specialist|logistics (manager|lead)|supply chain (manager|lead)`] },
};
export function specMatch(slug: string): (j: { role?: string; title?: string }) => boolean {
  const s = FAMILIES[slug]; const all = (s.all || []).map(x => new RegExp(x)); const alt = s.alt && s.alt.re ? new RegExp(s.alt.re) : null;
  return j => {
    const t = (j.title || "").toLowerCase();
    if (s.role && j.role !== s.role) return false;
    for (const r of all) if (!r.test(t)) return false;
    if (s.alt && !(j.role === s.alt.role || (alt && alt.test(t)))) return false;
    return true;
  };
}
