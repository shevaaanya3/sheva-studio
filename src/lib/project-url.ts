import type { Project } from "./model";

export function projectUrl(p: Pick<Project, "discipline" | "slug">) {
  return (p.discipline === "playground" ? "/playground/" : "/work/") + p.slug;
}
