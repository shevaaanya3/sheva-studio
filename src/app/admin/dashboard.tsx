"use client";
import { useState, useTransition, type ReactNode } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import {
  disciplines,
  projectSchema,
  type Project,
  type Profile,
} from "@/lib/model";
import edition from "@/data/edition.json";
import {
  saveProject,
  deleteProject,
  saveProfile,
  uploadAsset,
  removeAsset,
  categoryAction,
  type Result,
} from "./actions";

type Asset = { filename: string; label: string };
type Desk = {
  projects: Project[];
  categories: string[];
  media: Asset[];
  profile: Profile;
};
type Option = { value: string; label: string };
function MutationForm({
  action,
  children,
  confirm,
}: {
  action: (form: FormData) => Promise<Result>;
  children: ReactNode;
  confirm?: string;
}) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const form = new FormData(event.currentTarget, submitter);
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          try {
            const result = await action(form);
            setMessage(result.message);
            if (result.ok) router.refresh();
          } catch {
            setMessage("The request failed. Reload and try again.");
          }
        });
      }}
    >
      <fieldset disabled={pending}>{children}</fieldset>
      <p role="status" className="feedback">
        {message}
      </p>
    </form>
  );
}
function emptyProject(category: string): Project {
  return {
    id: crypto.randomUUID(),
    slug: "",
    title: "",
    discipline: "creative",
    category,
    summary: "",
    role: "",
    kind: "Concept study",
    year: new Date().getFullYear(),
    state: "draft",
    featured: false,
    position: 0,
    cover: "/art/off-form.webp",
    alt: "",
    credits: "",
    sections: [{ heading: "Context", body: "" }],
  };
}
function ProjectEditor({
  project,
  creating,
  categories,
  covers,
  onClose,
}: {
  project: Project;
  creating: boolean;
  categories: string[];
  covers: Option[];
  onClose: () => void;
}) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Project>({
    resolver: zodResolver(projectSchema),
    defaultValues: project,
  });
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "sections",
  });
  const [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <form
      className="editor"
      onSubmit={handleSubmit(async (value) => {
        try {
          const result = await saveProject(value, creating);
          setMessage(result.message);
          if (result.ok) {
            router.refresh();
            onClose();
          }
        } catch {
          setMessage("Save failed. Reload and try again.");
        }
      })}
    >
      <h3>{creating ? "New project" : "Edit project"}</h3>
      <fieldset disabled={isSubmitting} className="form-grid">
        {(["title", "slug", "role", "kind", "alt"] as const).map((name, i) => (
          <label key={name}>
            {
              [
                "Title",
                "URL slug",
                "Personal role",
                "Project type",
                "Cover description",
              ][i]
            }
            <input {...register(name)} required />
          </label>
        ))}
        <label>
          Discipline
          <select aria-label="Discipline" {...register("discipline")}>
            {disciplines.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select aria-label="Category" {...register("category")} required>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Cover
          <select aria-label="Cover" {...register("cover")}>
            {covers.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Year
          <input
            type="number"
            {...register("year", { valueAsNumber: true })}
            required
          />
        </label>
        <label>
          Display order
          <input
            type="number"
            min="0"
            {...register("position", { valueAsNumber: true })}
            required
          />
        </label>
        <label>
          Publication state
          <select aria-label="Publication state" {...register("state")}>
            <option>draft</option>
            <option>published</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" {...register("featured")} />
          Feature on home
        </label>
        <label className="wide">
          Summary
          <textarea {...register("summary")} required />
        </label>
        <div className="wide">
          <h4>Case study sections</h4>
          {fields.map((field, i) => (
            <section className="block-editor" key={field.id}>
              <label>
                Heading
                <input {...register(`sections.${i}.heading`)} required />
              </label>
              <label>
                Body
                <textarea
                  {...register(`sections.${i}.body`)}
                  required
                  rows={4}
                />
              </label>
              <div className="controls">
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                >
                  Move up
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === fields.length - 1}
                >
                  Move down
                </button>
                <button
                  type="button"
                  disabled={fields.length === 1}
                  onClick={() => remove(i)}
                >
                  Remove section
                </button>
              </div>
            </section>
          ))}
          <button
            type="button"
            className="plain-button"
            onClick={() => append({ heading: "", body: "" })}
          >
            Add section
          </button>
        </div>
        <label className="wide">
          Credits
          <textarea {...register("credits")} />
        </label>
        <div className="wide controls">
          <button className="button">Save project</button>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </div>
      </fieldset>
      {Object.keys(errors).length > 0 && (
        <p role="alert">
          Check {Object.keys(errors).join(", ")}. Slugs use lowercase words
          joined by hyphens.
        </p>
      )}
      <p role="status">{message}</p>
    </form>
  );
}
export function Dashboard({ projects, categories, media, profile }: Desk) {
  const [tab, setTab] = useState("Projects");
  const [editing, setEditing] = useState<{
    project: Project;
    creating: boolean;
  } | null>(null);
  const covers = [
    ...edition.projects.map((p) => ({
      value: p.cover,
      label: p.title + " (edition artwork)",
    })),
    ...media
      .filter((m) => !m.filename.endsWith(".pdf"))
      .map((m) => ({ value: "/media/" + m.filename, label: m.label })),
  ];
  return (
    <>
      <nav className="desk-tabs" aria-label="Editor sections">
        {["Projects", "Categories", "Media", "Profile & CV"].map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
      {tab === "Projects" && (
        <section>
          <div className="section-head">
            <h2>Projects</h2>
            <button
              className="button"
              disabled={!categories.length}
              onClick={() =>
                setEditing({
                  project: emptyProject(categories[0]),
                  creating: true,
                })
              }
            >
              New project +
            </button>
          </div>
          {!categories.length && (
            <p>Create a category to start your first project.</p>
          )}
          {editing && (
            <ProjectEditor
              key={editing.project.id}
              {...editing}
              categories={categories}
              covers={covers}
              onClose={() => setEditing(null)}
            />
          )}
          {projects.map((p) => (
            <article key={p.id} className="desk-row">
              <div>
                <span className="mono">
                  {p.state} / {p.discipline} / Order {p.position}
                  {p.featured ? " / Featured" : ""}
                </span>
                <h3>{p.title}</h3>
              </div>
              <div className="controls">
                <button
                  onClick={() => setEditing({ project: p, creating: false })}
                >
                  Edit
                </button>
                <MutationForm
                  confirm={"Delete " + p.title + "?"}
                  action={async () => {
                    const result = await deleteProject(p.id);
                    if (result.ok && editing?.project.id === p.id)
                      setEditing(null);
                    return result;
                  }}
                >
                  <button>Delete</button>
                </MutationForm>
              </div>
            </article>
          ))}
        </section>
      )}
      {tab === "Categories" && (
        <section>
          <h2>Project categories</h2>
          <MutationForm action={categoryAction}>
            <label>
              New category
              <input name="name" required maxLength={100} />
            </label>
            <button className="button">Add category</button>
          </MutationForm>
          {categories.map((c) => (
            <div className="desk-row" key={c}>
              <MutationForm action={categoryAction}>
                <input type="hidden" name="original" value={c} />
                <label>
                  Category name
                  <input
                    name="name"
                    defaultValue={c}
                    required
                    maxLength={100}
                  />
                </label>
                <button>Rename</button>
              </MutationForm>
              <MutationForm
                action={categoryAction}
                confirm={"Remove " + c + "?"}
              >
                <input type="hidden" name="original" value={c} />
                <button name="intent" value="remove">
                  Remove
                </button>
              </MutationForm>
            </div>
          ))}
        </section>
      )}
      {tab === "Media" && (
        <section>
          <h2>Media library</h2>
          <MutationForm action={uploadAsset}>
            <label>
              Upload image or CV (3 MB maximum)
              <input
                name="file"
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                required
              />
            </label>
            <button className="button">Upload</button>
          </MutationForm>
          {media.map((m) => (
            <div className="desk-row" key={m.filename}>
              <a
                className="text-link"
                href={"/media/" + m.filename}
                target="_blank"
                rel="noreferrer"
              >
                {m.label} ↗
              </a>
              <MutationForm
                action={removeAsset}
                confirm={"Remove " + m.label + "?"}
              >
                <input type="hidden" name="filename" value={m.filename} />
                <button>Remove</button>
              </MutationForm>
            </div>
          ))}
        </section>
      )}
      {tab === "Profile & CV" && (
        <section>
          <h2>Profile & CV</h2>
          <MutationForm
            action={(form) => saveProfile(Object.fromEntries(form))}
          >
            <div className="form-grid">
              {(["name", "intro", "bio", "email", "linkedin"] as const).map(
                (name, i) => (
                  <label
                    className={i === 1 || i === 2 ? "wide" : ""}
                    key={name}
                  >
                    {
                      [
                        "Display name",
                        "Introduction",
                        "Biography",
                        "Contact email",
                        "LinkedIn profile URL",
                      ][i]
                    }
                    {i === 1 || i === 2 ? (
                      <textarea
                        name={name}
                        defaultValue={profile[name]}
                        required
                      />
                    ) : (
                      <input
                        type={i === 3 ? "email" : i === 4 ? "url" : "text"}
                        name={name}
                        defaultValue={profile[name]}
                        required={i === 0}
                      />
                    )}
                  </label>
                ),
              )}
              <label>
                Published CV
                <select
                  aria-label="Published CV"
                  name="cv"
                  defaultValue={profile.cv}
                >
                  <option value="">No CV selected</option>
                  {media
                    .filter((m) => m.filename.endsWith(".pdf"))
                    .map((m) => (
                      <option key={m.filename} value={"/media/" + m.filename}>
                        {m.label}
                      </option>
                    ))}
                </select>
              </label>
              <p className="small wide">
                Upload a PDF in Media, then select it here.
              </p>
              <button className="button">Save profile</button>
            </div>
          </MutationForm>
        </section>
      )}
    </>
  );
}
