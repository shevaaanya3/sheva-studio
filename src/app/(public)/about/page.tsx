import Link from "next/link";
import { backend } from "@/lib/config";
import { getProfile } from "@/lib/portfolio";
import { Arrow, Mark } from "@/components/icons";
export const metadata = {
  title: "About",
  description: "Sheva’s background, design practice, and contact details.",
  alternates: { canonical: "/about" },
};
export default async function About() {
  const p = await getProfile();
  return (
    <div className="wrap about-page">
      <p className="eyebrow mono">
        <span className="blue-line" />
        About the designer
      </p>
      <h1>
        A little more <em>me.</em>
      </h1>
      <div className="bio-grid">
        <div className="name-plate">
          <Mark />
          <strong>{p.name}</strong>
          <span className="mono">Design & informatics</span>
        </div>
        <div>
          <h2>{p.name}</h2>
          <p>{p.intro}</p>
          <p>{p.bio}</p>
        </div>
      </div>
      <section id="contact" className="contact-block">
        <h2>
          Get in touch<span className="accent">.</span>
        </h2>
        {p.email && (
          <a className="text-link" href={"mailto:" + p.email}>
            {p.email} <Arrow />
          </a>
        )}
        {p.linkedin && (
          <a className="text-link" href={p.linkedin}>
            LinkedIn <Arrow />
          </a>
        )}
        {p.cv && (
          <a className="button" href={p.cv}>
            View CV <Arrow />
          </a>
        )}
        {!p.email && !p.linkedin && !p.cv && (
          <p>Contact details are awaiting publication.</p>
        )}
        {!backend() && (
          <Link className="text-link" href="/about/cv">
            View sample CV <Arrow />
          </Link>
        )}
      </section>
    </div>
  );
}
