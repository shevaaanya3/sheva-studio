import { notFound } from "next/navigation";
import Link from "next/link";
import { getProjects } from "@/lib/portfolio";
import { disciplines, disciplineSchema, projectUrl } from "@/lib/model";
import { Art, ProjectCard, EmptyArchive } from "@/components/work";
import { Arrow, Mark } from "@/components/icons";
const copy = {
  creative: [
    "Creative",
    "Make it",
    "felt.",
    "Visual identities, print systems, and art direction. Work shaped by type, colour, and the surfaces it lives on.",
  ],
  product: [
    "Product",
    "Make it",
    "matter.",
    "Product studies tracing a question through scope, interaction decisions, and evaluation.",
  ],
  playground: [
    "Playground",
    "What",
    "if?",
    "A sketchbook for print experiments, image making, and ideas worth trying.",
  ],
};
type Props = { params: Promise<{ discipline: string }> };
export function generateStaticParams() {
  return disciplines.map((discipline) => ({ discipline }));
}
export async function generateMetadata({ params }: Props) {
  const d = disciplineSchema.safeParse((await params).discipline);
  return d.success
    ? {
        title: copy[d.data][0],
        description: copy[d.data][3],
        alternates: { canonical: "/" + d.data },
      }
    : {};
}
export default async function Archive({ params }: Props) {
  const d = disciplineSchema.safeParse((await params).discipline);
  if (!d.success) notFound();
  const [name, first, last, intro] = copy[d.data];
  const rows = (await getProjects()).filter((p) => p.discipline === d.data);
  const lead = rows.find((p) => p.featured) || rows[0];
  const evaluation = lead?.sections.find((section) =>
    /validat|evaluat/i.test(section.heading),
  );
  return (
    <div className={"archive " + d.data}>
      <header className="archive-header">
        <div className="wrap archive-intro">
          <div>
            <div className="eyebrow mono">
              <Mark />
              {name} archive
            </div>
            <h1>
              {first} <em>{last}</em>
            </h1>
          </div>
          <p>{intro}</p>
        </div>
      </header>
      <div className="wrap archive-body">
        {lead ? (
          <>
            <article className="lead-project">
              <Link href={projectUrl(lead)}>
                <Art project={lead} priority />
              </Link>
              <div>
                <p className="eyebrow mono">
                  {lead.category} / {lead.year}
                </p>
                <h2>{lead.title}</h2>
                <p>{lead.summary}</p>
                <p className="small">
                  {lead.role} · {lead.kind}
                </p>
                <Link className="text-link" href={projectUrl(lead)}>
                  {d.data === "product"
                    ? "Read case study"
                    : d.data === "creative"
                      ? "View project"
                      : "Open experiment"}{" "}
                  <Arrow />
                </Link>
              </div>
            </article>
            {d.data === "product" && evaluation && (
              <aside className="mt-8 grid gap-4 border-y border-current py-6 md:grid-cols-[1fr_2fr]">
                <h3>{evaluation.heading}</h3>
                <p className="max-w-prose">{evaluation.body}</p>
              </aside>
            )}
            {rows.length > 1 && (
              <section className="more">
                <h2>More {name.toLowerCase()} work</h2>
                <div className="work-grid">
                  {rows
                    .filter((p) => p.id !== lead.id)
                    .map((p) => (
                      <ProjectCard key={p.id} project={p} />
                    ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <EmptyArchive />
        )}
      </div>
    </div>
  );
}
