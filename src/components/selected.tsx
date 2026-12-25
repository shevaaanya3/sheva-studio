"use client";
import { useState } from "react";
import type { Project } from "@/lib/model";
import { EmptyArchive, ProjectCard } from "./work";
export function Selected({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState("All");
  const visible = projects.filter(
    (p) => filter === "All" || p.discipline === filter.toLowerCase(),
  );
  return (
    <section id="selected" className="wrap selected">
      <div className="section-head">
        <h2>
          Selected work<span className="accent">.</span>
        </h2>
        <div className="filters" role="group" aria-label="Filter selected work">
          {[
            "All",
            ...["Creative", "Product", "Playground"].filter((name) =>
              projects.some((p) => p.discipline === name.toLowerCase()),
            ),
          ].map((name) => (
            <button
              key={name}
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="work-grid">
        {visible.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
      {!visible.length && <EmptyArchive />}
    </section>
  );
}
