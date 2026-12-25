import { requireAdmin } from "@/lib/supabase";
import { projectSchema, profileSchema } from "@/lib/model";
import { Dashboard } from "./dashboard";
import { signOut } from "./actions";
export default async function Admin() {
  const db = await requireAdmin();
  const [projects, categories, media, profile] = await Promise.all([
    db.from("projects").select("*").order("position").order("slug"),
    db.from("categories").select("name").order("name"),
    db
      .from("media")
      .select("filename,label")
      .order("created_at", { ascending: false }),
    db.from("profile").select("*").eq("id", 1).single(),
  ]);
  for (const result of [projects, categories, media, profile])
    if (result.error)
      throw new Error(
        "Could not load the editorial workspace. Check the migration and editor permissions.",
      );
  return (
    <>
      <div className="section-head">
        <div>
          <p className="eyebrow mono">Connected to Supabase</p>
          <h1>
            Editorial desk<span className="accent">.</span>
          </h1>
        </div>
        <form action={signOut}>
          <button className="contact-link">Sign out</button>
        </form>
      </div>
      <Dashboard
        projects={(projects.data || []).map((p) => projectSchema.parse(p))}
        categories={(categories.data || []).map((c) => String(c.name))}
        media={media.data || []}
        profile={profileSchema.parse(profile.data)}
      />
    </>
  );
}
