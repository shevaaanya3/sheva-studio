import Link from "next/link";
import { getProjects, getProfile } from "@/lib/portfolio";
import { projectUrl } from "@/lib/model";
import { Arrow, Mark } from "@/components/icons";
import { Art } from "@/components/work";
import { Selected } from "@/components/selected";
export const metadata = { alternates: { canonical: "/" } };
export default async function Home() {
  const [projects, profile] = await Promise.all([getProjects(), getProfile()]);
  const cover =
    projects.find((p) => p.discipline === "playground") || projects[0];
  return (
    <>
      <section className="hero wrap">
        <div className="hero-text">
          <p className="eyebrow mono">            
            Multidisciplinary portfolio
          </p>
          <h1>
            Curiosity
            <br />
            made <em>visible.</em>
          </h1>
          <p className="intro">{profile.intro}</p>
          <a className="button" href="#selected">
            View selected work <Arrow direction="down" size={17} />
          </a>
        </div>
        {cover && (
          <Link
            className="cover-stage"
            href={projectUrl(cover)}
            aria-label={"Open " + cover.title}
          >
            <div className="graph-paper" aria-hidden="true" />
            <figure className="print">
              <span className="tape" aria-hidden="true" />
              <Art project={cover} priority />
              <figcaption className="mono">
                <span>Fig. 01 — {cover.title}</span>
                <Arrow size={15} />
              </figcaption>
            </figure>
            <div className="burst mono" aria-hidden="true">
              VOL.
              <br />
              <b>01</b>
            </div>
          </Link>
        )}
      </section>
      <div className="discipline-band">
        <div className="wrap band-inner">
          {[
            ["creative", "Creative design", "flower"],
            ["product", "Product design", "grid"],
            ["playground", "Digital exploration", "spark"],
          ].map(([slug, label, kind]) => (
            <Link key={slug} href={"/" + slug}>
              <Mark kind={kind as "flower" | "grid" | "spark"} />
              {label}
              <Arrow size={18} />
            </Link>
          ))}
        </div>
      </div>
      <Selected projects={projects.filter((p) => p.featured)} />
      <aside className="wrap about-tease">
        <span className="mono">About the designer</span>
        <p>{profile.bio}</p>
        <Link className="text-link" href="/about">
          Meet {profile.name.split(" ")[0]} <Arrow />
        </Link>
      </aside>
    </>
  );
}
