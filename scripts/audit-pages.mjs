import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3320";
const browser = await chromium.launch({ channel: "chrome" });
const widths = [320, 375, 430, 768, 1024, 1280, 1440, 1920];
const findings = [],
  links = new Set(),
  errors = new Set();
let count = 0;
try {
  const page = await browser.newPage();
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:375,height:812});
  await page.goto(base);
  await page.keyboard.press("Tab");
  if(!await page.locator(".skip:focus").count()) findings.push({issue:"skip link focus"});
  await page.getByRole("button",{name:/Menu/}).click();
  await page.getByRole("navigation",{name:"Main navigation"}).getByRole("link",{name:"Creative"}).focus();
  await page.keyboard.press("Enter");
  await page.waitForURL("**/creative");
  page.on("pageerror", (e) => errors.add(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("404")) errors.add(m.text());
  });
  const xml = await (await page.request.get(base + "/sitemap.xml")).text();
  const paths = [
    ...new Set(
      [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(
        (m) => new URL(m[1]).pathname,
      ),
    ),
  ];
  if (paths.length < 5) throw new Error("Incomplete sitemap");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [...paths, "/qa-missing-page"]) {
      const response = await page.goto(base + path);
      await page.evaluate(() => document.fonts.ready);
      const issues = await page.evaluate(async () => {
        const flags = [];
        if (document.documentElement.scrollWidth > innerWidth)
          flags.push("overflow");
        if (document.querySelectorAll("h1").length !== 1)
          flags.push("H1 count");
        for (const i of document.images) {
          i.loading = "eager";
          try {
            await i.decode();
          } catch {
            flags.push("image decode");
          }
          if (!i.hasAttribute("alt")) flags.push("missing alt");
          if (
            i.clientWidth &&
            Math.abs(
              i.clientWidth /
                i.clientHeight /
                (i.naturalWidth / i.naturalHeight) -
                1,
            ) > 0.025
          )
            flags.push("aspect ratio");
        }
        return [...new Set(flags)];
      });
      if (response?.status() !== (path === "/qa-missing-page" ? 404 : 200))
        issues.push("HTTP " + response?.status());
      if (issues.length) findings.push({ width, path, issues });
      count++;
      if (width === 1440)
        for (const href of await page
          .locator("a[href]")
          .evaluateAll((xs) => xs.map((x) => x.href))) {
          const u = new URL(href);
          if (u.pathname === path && u.hash) {
            if (!(await page.locator('[id="' + u.hash.slice(1) + '"]').count()))
              findings.push({ href, issue: "missing anchor" });
          } else links.add(href);
        }
    }
  }
  for (const href of links) {
    const u = new URL(href);
    if (u.origin !== base) continue;
    const res = await page.request.get(href);
    if (res.status() >= 400) findings.push({ href, status: res.status() });
    if (u.hash && !(await res.text()).includes('id="' + u.hash.slice(1) + '"'))
      findings.push({ href, issue: "missing anchor" });
  }
  console.log(
    JSON.stringify({
      count,
      paths,
      links: links.size,
      findings: findings.length,
      errors: [...errors],
    }),
  );
  await writeFile(
    process.env.QA_RESULTS,
    JSON.stringify({ count, paths, findings, errors: [...errors] }, null, 2),
  );
} finally {
  await browser.close();
}
