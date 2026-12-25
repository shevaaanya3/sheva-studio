# Local Supabase development

Start Docker Desktop. From the repository root, start the portfolio stack using the project network. On a new machine, first create that network with `docker network create --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 portfolio-dev-loopback`.

```powershell
npx.cmd supabase@3.8.0 start --network-id portfolio-dev-loopback -x realtime,imgproxy,mailpit,postgres-meta,studio,edge-runtime,logflare,vector,supavisor
npm.cmd run dev -- --hostname 127.0.0.1 --port 3318
```

The API is at http://127.0.0.1:54321 and the CMS is at http://127.0.0.1:3318/admin. Windows Docker Desktop may publish ports 54321 and 54322 on all interfaces even with the bridge option. Use a trusted development network and restrict inbound access to these ports. Use `npx.cmd supabase@3.8.0 stop` to stop the services with their data retained.

On this computer the application connection is in the ignored root `.env.local`. On a fresh machine, copy `.env.example` there and supply the local API URL, publishable key from the local CLI, and site URL. Provision the editor as described in the root README. Public signup is disabled.

## Repeat the connected tests

With the site running and the fictional edition seeded, run the following from the project root. The runner creates disposable editor and ordinary-user accounts. The browser signs in through the same form as a human editor. A second signed-out browser checks publication and file downloads. The runner removes its projects, media, categories and users and restores the previous CV.

```powershell
$state = (npx.cmd supabase@3.8.0 status -o json 2>$null | Out-String) | ConvertFrom-Json
$env:LOCAL_TEST_SERVICE_KEY = $state.SERVICE_ROLE_KEY
$env:TEST_BROWSER_CHANNEL = 'chrome'
try { node --env-file=.env.local scripts/test-local-cms.mjs }
finally { Remove-Item Env:LOCAL_TEST_SERVICE_KEY; Remove-Variable state }
```

The privileged test key is used only in the local test process. The browser and Next.js application use normal application permissions. The browser suite temporarily changes the published CV, so run it against the local development edition.

## Move to hosted Supabase later

Apply `migrations/001_portfolio.sql` once to a fresh hosted project before building the site. This creates the profile, content tables, private bucket, grants and policies. Apply `seed.sql` separately when the five fictional projects are wanted. It requires no local account IDs. Provision the hosted editor separately, upload the approved media and CV through the CMS, then set the hosted URL and publishable key in the deployment environment. The SQL seed references bundled artwork. Local Auth accounts and uploaded Storage objects are separate from the schema and seed.
