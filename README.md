# Sheva Meazza — Playful Editorial

An English-first portfolio built with Next.js App Router, TypeScript, Tailwind CSS, self-hosted fonts, React Hook Form, Zod, and Supabase. The preview opens with four fictional project studies and one print experiment. Generated WebP artwork is bundled locally.

## Run locally

Use Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open [the local portfolio](http://localhost:3000). With both Supabase variables empty, the public site reads `src/data/edition.json`. The editor at `/admin` redirects to a setup notice. This mode has no sign-in, browser storage, simulated CRUD, or persistence. Contact details are unset and the sample CV is explicitly marked. The production build also works in this mode.

## Public site

| Page                                                        | Route                               |
| ----------------------------------------------------------- | ----------------------------------- |
| Cover and featured work                                     | `/`                                 |
| Creative archive                                            | `/creative`                         |
| Product case studies                                        | `/product`                          |
| Experiment archive and detail                               | `/playground`, `/playground/[slug]` |
| Creative or Product project                                 | `/work/[slug]`                      |
| Biography and contact                                       | `/about`                            |
| Sample CV in preview, published PDF redirect when available | `/about/cv`                         |

The semantic color, typography, and spacing tokens live in `src/app/globals.css`. Creative uses an asymmetric gallery, Product uses a regular reading grid, and Playground uses a yellow sketchbook treatment. The shared project contract supports individually authored case study sections. Filtering runs locally. Reduced-motion preferences disable the image hover transition.

## Connect Supabase

For local setup and the live browser and RLS test, see [Local Supabase development](supabase/README.md).

1. Create a Supabase project. In SQL Editor, run `supabase/migrations/001_portfolio.sql` once. This creates the tables, a private Storage bucket, the initial profile, foreign keys, grants, and row-level policies.
2. Optionally run `supabase/seed.sql` for the fictional edition. A fresh unseeded portfolio starts with an empty archive. Add categories before creating projects.
3. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the project’s Connect panel. Set `NEXT_PUBLIC_SITE_URL` to the public origin. Restart Next.js after changing configuration. Partial configuration fails explicitly.
4. In Supabase Authentication, disable public sign-ups for this single-editor workspace. Create a confirmed email/password user through the dashboard. Provision the editor by substituting that user’s UUID in the following SQL.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || '{"portfolio_admin": true}'::jsonb
where id = 'REPLACE-WITH-EDITOR-UUID'::uuid;
```

5. Sign in through `/admin/login`. The server checks the authenticated user and the admin flag before rendering the workspace and before every content mutation. Database policies independently verify the current admin designation. Removing `portfolio_admin` from that user's app metadata revokes database editor rights. All application requests use the publishable key. Keep service-role keys out of the application.

The session proxy refreshes cookies on editor requests. The public repository uses an anonymous client, including while an editor is signed in. Public reads request published records only. [Supabase SSR guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client) · [Row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Editorial workflow

- **Categories.** Add, rename, or remove project categories. Renaming cascades to existing projects. Referenced categories cannot be deleted. Creative, Product, and Playground are stable routing disciplines.
- **Projects.** Create, edit, or delete a project. Edit the URL slug, role, status, order, cover description, credits, and case study sections. Sections can be added, removed, or reordered. Save as draft for private work. Published items appear in the archive. Featuring a published item adds it to Home. Lower position values appear first, with the slug breaking ties.
- **Media.** Upload JPEG, PNG, WebP, or PDF files up to 3 MB. The server checks the file header and MIME type and assigns a unique object name. Choose an uploaded image as the cover in the project editor. A private bucket serves short-lived signed URLs. Draft-only assets require editor access. References prevent deleting a cover or CV in use.
- **Profile and CV.** Update the introduction, biography, display name, email, and LinkedIn URL. Upload a PDF in Media and select it as the published CV. Selecting the empty option withdraws the link. The public site shows configured contact channels and the selected CV.
- **Persistence.** Successful live actions write to PostgreSQL or Storage and invalidate the site layout. Upload artwork once and reuse it. The five bundled covers are available in the editor.

## Data and code

`src/lib/model.ts` validates both mock and database records. Public routes call the cached repository functions in `src/lib/portfolio.ts`. The repository selects its adapter from the environment. A failed database query is reported as an error. It never silently substitutes fictional data.

`src/components` contains the public shell, project art, cards, filters, and reusable case study layout. Public routes live under `src/app/(public)`. Editor screens, forms, and server actions live under `src/app/admin`. `src/app/media` resolves authorized Storage downloads. The migration and seed live under `supabase`.

## Verification

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

The test suite checks the edition contract and exercises the migration, seed, foreign keys, role policies, and draft visibility on an in-memory PostgreSQL engine with local stand-ins for the Supabase Auth and Storage tables.

For browser tests, use the default **mock edition**. Install a Playwright Chromium browser, run the production server, then run the suite in another terminal.

```sh
npx playwright install chromium
npm run start -- --hostname 127.0.0.1 --port 3317
# In a second terminal
npx playwright test
```

Set `TEST_BROWSER_CHANNEL=chrome` to use installed Google Chrome, or `TEST_BASE_URL` to target another local port. Browser coverage includes 320, 375, 768, 1024, and 1440 px layouts, filtering, navigation, case study links, missing slugs, and the offline editor gate.

To check a connected instance, sign in with a provisioned editor, upload a cover, save a draft, and confirm its URL returns 404 in a signed-out window. Publish and feature it, change its order, then verify the homepage and archive. Upload and replace a CV, unpublish the project, and delete the test content. Check the same editor URL with an ordinary authenticated account.

## Vercel

Import the repository into Vercel using the Next.js preset and npm lockfile. Set the environment variables for each deployment environment. Keep preview deployments without database credentials for the fictional edition, or use a separate Supabase project. Apply the migration before building a connected deployment. The build command is `npm run build`. Configure the canonical production origin and Supabase Auth site URL for your domain.

Replace the sample studies, imagery, bio, and CV with approved material before sharing a professional edition. Mock mode disallows crawling in robots.txt. CMS routes have noindex metadata.

