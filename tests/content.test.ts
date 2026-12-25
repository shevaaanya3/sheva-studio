import test from "node:test";
import assert from "node:assert/strict";
import edition from "../src/data/edition.json";
import {
  projectSchema,
  profileSchema,
  published,
  projectUrl,
} from "../src/lib/model";
test("edition conforms to the CMS contract and links resolve uniquely", () => {
  profileSchema.parse(edition.profile);
  const rows = edition.projects.map((p) => projectSchema.parse(p));
  assert.equal(new Set(rows.map(projectUrl)).size, rows.length);
  assert.deepEqual(published([...rows].reverse()), rows);
  assert.equal(published([{ ...rows[0], state: "draft" }]).length, 0);
  assert.equal(
    projectSchema.safeParse({ ...rows[0], cover: "//external.test/image" })
      .success,
    false,
  );
});
