# Sheva Meazza portfolio — pre-production QA

**Public release decision: NO-GO.** Local publishing, access control and responsive layout checks passed. The mobile homepage missed the performance budget. The portfolio still contains fictional studies and a test project. Public contact channels, a release CV, a hosted backend and the production origin need owner sign-off.

## Scope and safeguards

Local Git checkpoint `7e23ba2` records the application before fixes. The release candidate was built with Next.js 16.5.3 and exercised with Chrome against local Supabase. No deployment or hosted migration was performed. The CMS test used disposable users, projects, category and assets. It temporarily selected a test CV and restored the previous selection.

Before and after testing, the complete projects-table fingerprint was `ca765b837f128adf4c644e59fb353bee` and the profile fingerprint was `2655bf582c22c1bc452a693afa994f93`. Final inventory was six projects, five categories, one existing editor, one media row and one bucket object. These fingerprints cover database records. The original object's bytes were not separately fingerprinted.

## Test results

| Area | Result and evidence |
| --- | --- |
| Public routes and navigation | Home, About, all three archives, all six project or experiment details and an unknown route were exercised at each width. Final crawl completed 96 visits with zero reported findings or browser runtime errors. Local links, anchors, image decoding, alt attribute presence, a single H1, horizontal overflow and HTTP status were checked. |
| Responsive layouts | Passed at 320, 375, 430, 768, 1024, 1280, 1440 and 1920 px. The final image-box ratios matched the decoded images within 2.5%, allowing for pixel rounding. Keyboard skip-link focus and menu navigation were exercised with reduced motion enabled. |
| Authentication | An editor signed in, refreshed the dashboard and signed out. Signed-out access to the dashboard redirected to login. Server actions check the editor independently of the dashboard UI. |
| Projects | Created and read a draft, edited sections, assigned a category and order, featured and published the project, refreshed it, read the saved revision using a fresh production server process, unfeatured it, replaced its cover, unpublished and deleted the test record. Signed-out access changed from 404 to 200 and back to 404. The featured link appeared on Home. The content tests separately verify order sorting and draft exclusion. |
| Forms and media | Required-field validation and a duplicate URL slug blocked saving. A falsely labelled PNG was rejected. Uploaded a valid WebP and PDF; the published downloads matched the original bytes. The unreferenced assets and draft cover returned 404 to a visitor. The PDF became publicly available through the CV selection and redirect. |
| RLS | Tested real anonymous and ordinary authenticated clients against the local database. Draft reads returned no rows. Unauthorized insert, update, delete and Storage upload attempts did not succeed. The editor exercised permitted operations through the normal CMS. The embedded PostgreSQL tests also checked category rename propagation and referenced-media deletion protection. |
| Toolchain | Production build, TypeScript, ESLint, content-contract test and schema/seed/policy test passed. The production dependency audit reported zero known advisories at audit time. |
| Mock and empty states | All three existing mock browser tests passed across reruns in an isolated workspace. Initial attempts hit development compilation/browser startup limits; the forty-navigation sweep passed in 2.1 minutes with a 300-second budget. With an empty projects array in that disposable copy, Home, Creative, Product and Playground each returned 200 and displayed the empty-archive message. |

### Performance and accessibility measurements

Lighthouse 13.9.1, local production server, Chrome, mobile emulation. Each entry is a single lab run. Host load and browser startup affect scores. Field Core Web Vitals and hosted latency have not been measured.

| Route and device profile | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile homepage, baseline | 82 | 100 | 100 | 100 | 0.8 s | 2.3 s | 670 ms | 0 |
| Mobile homepage, corrected | 79 | 100 | 100 | 100 | 1.3 s | 2.7 s | 670 ms | 0 |
| Desktop homepage | 97 | 100 | 100 | 100 | 0.4 s | 0.7 s | 130 ms | 0.03 |
| Mobile Leaflet case study | 85 | 100 | 100 | 100 | 0.9 s | 1.3 s | 520 ms | 0.088 |
| Target | 90 | 95 | 90 | 90 | | | | |

The performance target failed. The bundle change did not deliver a measured improvement in this comparison. Trace main-thread work and repeat three cold mobile runs under controlled load before adopting further optimizations.

## Findings, reproduction and disposition

| Severity | Finding and reproduction | Disposition |
| --- | --- | --- |
| BLOCKER — content | Browse the archives and sitemap. Five seeded studies plus `testing-slug` are published. The release profile has no email, LinkedIn URL or selected CV. | Owner must approve the release inventory, media rights and contact information. Use the CMS to withdraw unapproved items and select the release CV. Existing records and media were preserved. |
| HIGH — deployment configuration | Use the current local environment as a production build input. Its API and canonical origins resolve to loopback. The local editor and private Storage objects do not automatically move with SQL. | Configure and verify the hosted environment before release. The local configuration is appropriate for development. |
| MEDIUM — performance | Run the mobile Lighthouse command below. The homepage missed 90, with 670 ms total blocking time. | Open. Profile hydration and long tasks; remeasure on a hosted candidate after deployment is authorized. |
| MEDIUM — image sizing | Compare a decoded cover ratio with its card box. The card used 1.82 and other artwork used 3:2 regardless of its source. | Fixed and retested. Natural image proportions now drive sizing. Detail artwork retains its height limit. |
| MEDIUM — backend outage | Start an isolated copy of the production server with requests to the local Supabase API made unavailable. Before fixes, previously generated Home returned 200. A dynamic case study returned 500 with a generic error. | Added a retry boundary. An unavailable database still prevents fresh dynamic reads, CMS writes and new media URL issuance. Cached pages can continue to serve; a cold build requiring live data can fail. |
| LOW — accessible link name | Baseline Lighthouse flagged the hero link. Its explicit accessible label omitted the visible figure caption. | Removed the redundant override so the content supplies the accessible name. |
| LOW — Git hygiene | Environment files were ignored, but common private key and certificate bundle extensions had no explicit rule. | Added ignore patterns. Keep privileged keys in the hosting secret store. Ignore rules do not revoke a previously disclosed credential. |

## Security and operational review

The compiled browser JavaScript contained zero exact matches for the local privileged API, JWT signing and S3 secret values checked. Git ignored the real environment file and sample private-key filenames. This scan covers the tested build and known local values.

**CV regression, MEDIUM, fixed.** After publishing a temporary PDF, withdrawing it and restarting the server, a request to `/about/cv` could still redirect to the previous media path, which then returned 404. Marked `src/app/(public)/about/cv/page.tsx` dynamic. The repeated production browser test verified the original PDF while selected and a direct 404 without a stale redirect after withdrawal.

**Outage retest passed.** The isolated detail request returned 500 and displayed “Temporarily unavailable.” After the simulated interruption was cleared, clicking “Try again” recovered the live Leaflet case study. The actual database remained online throughout.

**Visual and SEO spot checks.** Reviewed desktop and mobile homepage screenshots. The masthead, italic headline, print collage, editorial whitespace and discipline band remain intact. On the small screen the contact control wraps. Touch navigation to Product worked. The primary pages and sampled detail emitted unique page titles, descriptions, canonical links and Open Graph images. The icon, robots file and sitemap returned 200. Canonical and social URLs pointed to the configured local development origin, as expected. Third-party social crawlers, physical devices, Safari, assistive-technology user testing and external contact delivery were not exercised. Lighthouse accessibility results cover automated checks.

* Auth uses server-verified users and admin app metadata. SQL policies independently check administrator status. Review stored functions, grants and the private bucket policies in `supabase/migrations/001_portfolio.sql`.
* Public data reads use an anonymous client and a published-state filter. User content is rendered through React text nodes. Project slugs, asset references and profile URLs have constrained schemas. XSS assessment was a rendering and validation review.
* Upload actions require an editor, enforce a 3 MiB cap and compare MIME type with file signatures. Signature checks do not constitute full file parsing or malware scanning. Publish reviewed PDFs. Issued Storage URLs can remain usable until their 60-second expiry following withdrawal.
* The app uses a publishable key. The local test runner uses a privileged key to manage disposable fixtures. Production must never expose that key through a public environment variable. The local Docker stack previously reported wildcard listeners on ports 54321 and 54322. Keep it on a trusted development network.
* Vercel's function payload limit is relevant to multipart uploads. The app's 3 MiB asset cap and 4 MB server-action limit leave headroom. Actual hosted upload, auth-cookie, cache invalidation and signed-URL behavior remain release checks. [Vercel limits](https://vercel.com/docs/functions/limitations) · [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

## Safe hosted migration and release checklist

1. Back up the local database and export approved private bucket objects. Record object keys, byte lengths and checksums. Agree on the release inventory. Preserve the old site and local database for rollback.
2. Create a separate hosted staging project. Apply the versioned SQL migration to an empty database; check migration history before reapplying. The optional seed is for fictional development data. Exclude it from a clean production edition.
3. Transfer approved categories, then upload approved media through the CMS or Storage API. When using the CMS, map newly generated keys to project covers and profile CV. Import projects as drafts, preserving slugs, alt text, section order and credits. Verify referenced media before publishing. SQL rows alone do not contain Storage file bytes.
4. Provision a confirmed hosted editor, assign the admin flag via a privileged administrative channel and disable open signup. Keep local test accounts and local service keys out of production.
5. Set the hosted HTTPS `NEXT_PUBLIC_SUPABASE_URL`, publishable key and `NEXT_PUBLIC_SITE_URL` to the canonical release origin before building. Set Supabase Auth's site URL and allowed redirects. Verify Vercel uses Node 22+ and the committed npm lockfile. Restrict staging indexing and access.
6. Verify signed-out and ordinary-user permissions, sign-in/out, refresh, publication, withdrawal, ordering and a near-limit asset on staging. Check CV, contact destinations, social previews, sitemap, robots, favicon and cache refresh on the release origin. Run Lighthouse under controlled conditions.
7. Obtain content and environment sign-off before deployment. Roll back application and environment configuration together if acceptance fails. Keep backups and uploaded objects until references and recovery have been verified.

## Reproduction and changed files

Run `npm ci`, `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`. Serve the connected build on loopback port 3320. Set `TEST_BASE_URL` to that origin and `QA_RESULTS` to an output JSON path, then run `node scripts/audit-pages.mjs`. Follow `supabase/README.md` for disposable local CMS credentials and the live runner. Set its `NEXT_PUBLIC_SITE_URL` to the running QA origin and `QA_COLD_START=1` to exercise a second server on port 3323. Mobile Lighthouse command: `npx lighthouse http://127.0.0.1:3320/ --only-categories=performance,accessibility,best-practices,seo --output=json`.

Application fixes changed `.gitignore`, `src/app/globals.css`, `src/app/(public)/page.tsx`, `src/components/work.tsx` and `src/lib/model.ts`. Added `src/lib/project-url.ts` to keep the client-side URL helper independent of the validation module, and `src/app/error.tsx` for retry feedback. QA changes comprise `scripts/audit-pages.mjs`, `scripts/test-local-cms.mjs`, `tests/cms/publishing.spec.ts` and this report. No schema, RLS, dependency or lockfile changes were required.

**Technical verdict:** core functionality and local authorization passed. Performance acceptance remains open. **Content verdict:** awaiting owner approval and real contact/CV material. **Live deployment verdict:** NO-GO until hosted configuration, asset transfer, staging verification and release authorization are complete.
