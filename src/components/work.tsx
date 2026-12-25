import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/model";
import { projectUrl } from "@/lib/project-url";
import { Arrow } from "./icons";
export function Art({
  project,
  priority = false,
}: {
  project: Project;
  priority?: boolean;
}) {
  return (
    <Image
      src={project.cover}
      alt={project.alt}
      width={1200}
      height={800}
      sizes="(max-width: 700px) 95vw, 55vw"
      priority={priority}
      fetchPriority={priority ? "high" : undefined}
      unoptimized={project.cover.startsWith("/media/")}
      className="art"
    />
  );
}
export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link className="project-card group" href={projectUrl(project)}>
      <div className="art-box">
        <Art project={project} />
      </div>
      <div className="card-meta mono">
        <span>
          <i className={"dot " + project.discipline} />
          {project.discipline} / {project.category}
        </span>
        <span>{project.year}</span>
      </div>
      <div className="card-title">
        <h3>{project.title}</h3>
        <Arrow size={24} />
      </div>
    </Link>
  );
}
export function EmptyArchive() {
  return (
    <p className="empty">
      The next edition is in progress. Published work will appear here.
    </p>
  );
}
