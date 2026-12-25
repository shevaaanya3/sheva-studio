import { z } from "zod";

export const disciplines = ["creative", "product", "playground"] as const;
export const disciplineSchema = z.enum(disciplines);
export type Discipline = z.infer<typeof disciplineSchema>;
export const sectionSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(12000),
});
const text = z.string().trim().min(1).max(500);
const asset = z
  .string()
  .regex(
    /^\/(?:art\/[a-z0-9-]+\.webp|media\/[a-f0-9-]+\.(?:webp|jpg|png))$/,
    "Select an image from the media library",
  );
export const projectSchema = z.object({
  id: z.uuid(),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100),
  title: text,
  discipline: disciplineSchema,
  category: text,
  summary: text,
  role: text,
  year: z.number().int().min(1900).max(2200),
  kind: text,
  cover: asset,
  alt: text,
  featured: z.boolean(),
  position: z.number().int().min(0).max(99999),
  state: z.enum(["draft", "published"]),
  sections: z.array(sectionSchema).min(1).max(40),
  credits: z.string().max(2000),
});
export type Project = z.infer<typeof projectSchema>;
export const profileSchema = z.object({
  name: text,
  intro: text,
  bio: z.string().trim().min(1).max(6000),
  email: z.union([z.literal(""), z.email()]),
  linkedin: z.union([
    z.literal(""),
    z
      .string()
      .url()
      .regex(/^https:\/\/(?:www\.)?linkedin\.com\/in\//),
  ]),
  cv: z.union([z.literal(""), z.string().regex(/^\/media\/[a-f0-9-]+\.pdf$/)]),
});
export type Profile = z.infer<typeof profileSchema>;
export function published(projects: Project[]) {
  return projects
    .filter((p) => p.state === "published")
    .sort((a, b) => a.position - b.position || a.slug.localeCompare(b.slug));
}
export function projectUrl(p: Project) {
  return (p.discipline === "playground" ? "/playground/" : "/work/") + p.slug;
}
