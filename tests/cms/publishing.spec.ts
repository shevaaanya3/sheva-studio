import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";

test("an editor can publish a project, its cover, and a downloadable CV", async ({
  page,
  browser,
  baseURL,
}) => {
  const email = process.env.CMS_EDITOR_EMAIL;
  const password = process.env.CMS_EDITOR_PASSWORD;
  if (!email || !password)
    throw new Error(
      "Set CMS_EDITOR_EMAIL and CMS_EDITOR_PASSWORD to a development editor account.",
    );
  const visitor = await browser.newContext({ baseURL });
  const reader = await visitor.newPage();
  const slug = "cms-check-" + randomUUID();
  const title = "CMS verification " + slug.slice(-8);
  const category = "Test category " + slug.slice(-8);
  const cover = await readFile("public/art/field-notes.webp");
  const doc = await visitor.newPage();
  await doc.setContent(
    "<h1>Sample portfolio CV</h1><p>Fictional document for the CMS upload test.</p>",
  );
  const pdf = await doc.pdf({ format: "A4" });
  await doc.close();
  const detail = "/work/" + slug;
  const tab = (name: string) =>
    page
      .getByRole("navigation", { name: "Editor sections" })
      .getByRole("button", { name, exact: true })
      .click();
  const projectRow = page
    .locator("article.desk-row")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
  page.on("dialog", (dialog) => dialog.accept());
  let previousCV: string | undefined;
  let cvChanged = false;
  const uploaded: string[] = [];
  async function upload(name: string, mimeType: string, buffer: Buffer) {
    await page
      .getByLabel(/Upload image or CV/)
      .setInputFiles({ name, mimeType, buffer });
    await page.getByRole("button", { name: "Upload", exact: true }).click();
    const link = page.getByRole("link", { name: name + " ↗", exact: true });
    await expect(link).toBeVisible();
    uploaded.push(name);
    return (await link.getAttribute("href"))!;
  }
  await test.step("Sign in through Supabase Auth and open the editor", async () => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: /Editorial desk/ }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    await reader.goto("/admin");
    await expect(reader).toHaveURL(/\/admin\/login$/);
  });
  try {
    await tab("Categories");
    await page.getByLabel("New category").fill(category);
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(
      page.getByText("Category updated.", { exact: true }),
    ).toBeVisible();
    await tab("Media");
    await page
      .getByLabel(/Upload image or CV/)
      .setInputFiles({
        name: "invalid.png",
        mimeType: "image/png",
        buffer: Buffer.from("invalid image"),
      });
    await page.getByRole("button", { name: "Upload", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Use a JPEG" }),
    ).toBeVisible();
    const coverPath =
      await test.step("Upload a cover and verify draft-only access", async () => {
        const path = await upload(slug + ".webp", "image/webp", cover);
        expect((await visitor.request.get(path)).status()).toBe(404);
        const preview = await page.request.get(path);
        expect(preview.status()).toBe(200);
        expect((await preview.body()).equals(cover)).toBe(true);
        return path;
      });
    const cvPath = await test.step("Upload a sample PDF", async () => {
      const path = await upload(slug + ".pdf", "application/pdf", pdf);
      expect((await visitor.request.get(path)).status()).toBe(404);
      return path;
    });
    await test.step("Save a draft and verify public visibility", async () => {
      await tab("Projects");
      await page.getByRole("button", { name: "New project +" }).click();
      await page.getByRole("button", { name: "Save project" }).click();
      await expect(page.getByLabel("Title", { exact: true })).toBeFocused();
      await page.getByLabel("Title", { exact: true }).fill(title);
      await page.getByLabel("URL slug").fill("off-form");
      await page.getByLabel("Personal role").fill("Test editor");
      await page.getByLabel("Category", { exact: true }).selectOption(category);
      await page.getByLabel("Cover", { exact: true }).selectOption(coverPath);
      await page.getByLabel("Cover description").fill("Cobalt camera print");
      await page.getByLabel("Summary").fill("A temporary publication check.");
      await page
        .getByLabel("Body", { exact: true })
        .fill("This case study verifies the local publishing workflow.");
      await page.getByLabel("Feature on home").check();
      await page.getByRole("button", { name: "Save project" }).click();
      await expect(
        page.getByText(/Save failed. Check the unique slug/),
      ).toBeVisible();
      await page.getByLabel("URL slug").fill(slug);
      await page.getByRole("button", { name: "Add section" }).click();
      await page
        .getByLabel("Heading", { exact: true })
        .last()
        .fill("QA reflection");
      await page
        .getByLabel("Body", { exact: true })
        .last()
        .fill("First section revision");
      await page.getByLabel("Display order").fill("0");
      await page.getByRole("button", { name: "Save project" }).click();
      await expect(projectRow).toContainText("draft");
      expect((await visitor.request.get(detail)).status()).toBe(404);
      expect((await visitor.request.get(coverPath)).status()).toBe(404);
    });
    await test.step("Publish and read the project in a signed-out browser", async () => {
      await projectRow
        .getByRole("button", { name: "Edit", exact: true })
        .click();
      await page.getByLabel("Publication state").selectOption("published");
      await page
        .getByLabel("Body", { exact: true })
        .last()
        .fill("Edited section revision");
      await page.getByRole("button", { name: "Save project" }).click();
      await expect(projectRow).toContainText("published");
      await reader.goto("/");
      await expect(
        reader.locator('#selected a[href="' + detail + '"]'),
      ).toBeVisible();
      await reader.goto(detail);
      await expect(reader.getByRole("heading", { level: 1 })).toContainText(
        title,
      );
      await expect(reader.getByAltText("Cobalt camera print")).toBeVisible();
      await reader.reload();
      await expect(
        reader.getByText("Edited section revision", { exact: true }),
      ).toBeVisible();
      await expect(reader.getByText(category, { exact: true })).toBeVisible();
      const asset = await visitor.request.get(coverPath);
      expect(asset.status()).toBe(200);
      expect((await asset.body()).equals(cover)).toBe(true);
      if (process.env.QA_COLD_START === "1") {
        const server = spawn(
          process.execPath,
          [
            "node_modules/next/dist/bin/next",
            "start",
            "--hostname",
            "127.0.0.1",
            "--port",
            "3323",
          ],
          { stdio: "ignore", windowsHide: true },
        );
        try {
          await expect
            .poll(async () => {
              try {
                return (
                  await visitor.request.get("http://127.0.0.1:3323" + detail)
                ).status();
              } catch {
                return 0;
              }
            })
            .toBe(200);
          await reader.goto("http://127.0.0.1:3323" + detail);
          await expect(
            reader.getByText("Edited section revision", { exact: true }),
          ).toBeVisible();
        } finally {
          server.kill();
        }
      }
    });
    await test.step("Publish the CV and download the original PDF", async () => {
      await tab("Profile & CV");
      previousCV = await page.getByLabel("Published CV").inputValue();
      await page.getByLabel("Published CV").selectOption(cvPath);
      cvChanged = true;
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(
        page.getByText("Profile saved.", { exact: true }),
      ).toBeVisible();
      await reader.goto("/about");
      await expect(
        reader.getByRole("link", { name: "View CV" }),
      ).toHaveAttribute("href", cvPath);
      const asset = await visitor.request.get("/about/cv");
      expect(asset.status()).toBe(200);
      expect(asset.headers()["content-type"]).toContain("application/pdf");
      expect((await asset.body()).equals(pdf)).toBe(true);
    });
    await test.step("Withdraw the published study and its cover", async () => {
      await tab("Projects");
      await projectRow
        .getByRole("button", { name: "Edit", exact: true })
        .click();
      await page.getByLabel("Publication state").selectOption("draft");
      await page.getByLabel("Feature on home").uncheck();
      await page
        .getByLabel("Cover", { exact: true })
        .selectOption("/art/margin.webp");
      await page.getByRole("button", { name: "Save project" }).click();
      await expect(projectRow).toContainText("draft");
      expect((await visitor.request.get(detail)).status()).toBe(404);
      expect((await visitor.request.get(coverPath)).status()).toBe(404);
    });
  } finally {
    if (cvChanged && previousCV !== undefined) {
      await tab("Profile & CV");
      await page.getByLabel("Published CV").selectOption(previousCV);
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(
        page.getByText("Profile saved.", { exact: true }),
      ).toBeVisible();
      const restored = await visitor.request.get("/about/cv", { maxRedirects: 0 });
      if(previousCV) expect(restored.headers().location).toContain(previousCV);
      else expect(restored.status()).toBe(404);
    }
    await tab("Projects");
    if (await projectRow.count()) {
      await projectRow.getByRole("button", { name: "Delete" }).click();
      await expect(projectRow).toHaveCount(0);
    }
    await tab("Media");
    for (const name of uploaded) {
      const row = page.locator(".desk-row").filter({
        has: page.getByRole("link", { name: name + " ↗", exact: true }),
      });
      await row.getByRole("button", { name: "Remove" }).click();
      await expect(row).toHaveCount(0);
    }
    await tab("Categories");
    const row = page.locator(".desk-row").filter({
      has: page.locator('input[name="original"][value="' + category + '"]'),
    });
    if (await row.count()) {
      await row.getByRole("button", { name: "Remove" }).click();
      await expect(row).toHaveCount(0);
    }
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await visitor.close();
  }
});
