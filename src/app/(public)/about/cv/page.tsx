import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getProfile, getProjects } from "@/lib/portfolio";
import { backend } from "@/lib/config";
import { projectUrl } from "@/lib/model";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Sample CV",
  robots: { index: false, follow: false },
};
export default async function CV() {
  const profile = await getProfile();
  if (profile.cv) redirect(profile.cv);
  if (backend()) notFound();
  const projects = await getProjects();
  return (
    <article className="wrap sample-cv">
      <p className="eyebrow mono">Sample CV / Preview edition</p>
      <h1>{profile.name}</h1>
      <p className="deck">Multidisciplinary design</p>
      <p>
        This sample uses fictional project work to demonstrate the portfolio’s
        CV format.
      </p>
      <h2>Practice</h2>
      <p>{profile.bio}</p>
      <h2>Selected studies</h2>
      {projects
        .filter((p) => p.featured)
        .map((p) => (
          <section key={p.id}>
            <h3>
              <Link href={projectUrl(p)}>{p.title}</Link>
            </h3>
            <p className="mono">
              {p.role} / {p.year}
            </p>
            <p>{p.summary}</p>
          </section>
        ))}
    </article>
  );
}
