import { describe, expect, test } from "bun:test";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { createApp } from "./index.ts";

async function createFixture() {
  const root = await mkdtemp(join(tmpdir(), "bunfolio-"));
  await writeFile(join(root, "README.md"), "# Hello\n", "utf8");
  await writeFile(join(root, "notes.mdx"), "# Notes\n", "utf8");
  await writeFile(join(root, "secret.txt"), "secret\n", "utf8");
  return root;
}

describe("createApp", () => {
  test("/view は .md/.mdx を表示できる", async () => {
    const root = await createFixture();
    const app = createApp(root, { port: 3000 });

    const mdRes = await app.request("/view?path=README.md");
    expect(mdRes.status).toBe(200);
    expect(await mdRes.text()).toContain("Hello");

    const mdxRes = await app.request("/view?path=notes.mdx");
    expect(mdxRes.status).toBe(200);
  });

  test("/view は Markdown 以外を拒否する", async () => {
    const root = await createFixture();
    const app = createApp(root, { port: 3000 });

    const res = await app.request("/view?path=secret.txt");
    expect(res.status).toBe(400);
    expect(await res.text()).toBe("Only .md/.mdx files are viewable");
  });

  test("/save は許可 origin からの .md 保存を受け付ける", async () => {
    const root = await createFixture();
    const app = createApp(root, { port: 3000 });

    const res = await app.request("/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify({ path: "README.md", content: "# Updated\n" }),
    });

    expect(res.status).toBe(200);
    expect(await readFile(join(root, "README.md"), "utf8")).toBe("# Updated\n");
  });

  test("/save は不正 origin を拒否する", async () => {
    const root = await createFixture();
    const app = createApp(root, { port: 3000 });

    const res = await app.request("/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://example.com",
      },
      body: JSON.stringify({ path: "README.md", content: "# Pwned\n" }),
    });

    expect(res.status).toBe(403);
    expect(await readFile(join(root, "README.md"), "utf8")).toBe("# Hello\n");
  });
});
