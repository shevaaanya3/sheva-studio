import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjects } from "@/lib/portfolio";
import { projectUrl } from "@/lib/model";
import { Arrow } from "./icons";
import { Art, ProjectCard } from "./work";
export type DetailProps = { params: Promise<{ slug: string }> };
async function find(slug: string, experiment: boolean) {
  return (await getProjects()).find(
    (p) => p.slug === slug && (p.discipline === "playground") === experiment,
  );
}
export async function detailMetadata(slug: string, experiment: boolean) {
  const p = await find(slug, experiment);
  return p
    ? {
        title: p.title,
        description: p.summary,
        alternates: { canonical: projectUrl(p) },
        openGraph: {
          title: p.title,
          description: p.summary,
          images: [p.cover],
        },
      }
    : {};
}
export async function CaseStudy({
  slug,
  experiment = false,
}: {
  slug: string;
  experiment?: boolean;
}) {
  const project = await find(slug, experiment);
  if (!project) notFound();
  const related = (await getProjects())
    .filter((p) => p.id !== project.id)
    .sort(
      (a, b) =>
        Number(b.discipline === project.discipline) -
        Number(a.discipline === project.discipline),
    )
    .slice(0, 2);
  return (
    <article className={"wrap detail " + project.discipline}>
      <Link className="text-link back" href={"/" + project.discipline}>
        <Arrow direction="left" size={16} />
        Back to {project.discipline}
      </Link>
      <p className="eyebrow mono">{project.kind}</p>
      <h1>
        {project.title}
        <em>.</em>
      </h1>
      <p className="deck">{project.summary}</p>
      <dl className="facts">
        {[
          ["Discipline", project.discipline],
          ["Role", project.role],
          ["Format", project.category],
          ["Year", project.year],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="mono">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <Art project={project} priority />
      <div className="story">
        {project.sections.map((s, i) => (
          <section key={i}>
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
        {project.credits && <p className="small">{project.credits}</p>}
      </div>
      {related.length > 0 && (
        <section className="more">
          <h2>Related work</h2>
          <div className="work-grid">
            {related.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
