import { test, expect } from "@playwright/test";

const API = "http://localhost:4000/api/v1";

test("user from org A cannot see org B project via direct URL", async ({ browser }) => {
  const stamp = Date.now();
  const password = "password123";

  async function makeUser(email: string) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.request.post(`${API}/auth/register`, {
      data: { email, password, fullName: email.split("@")[0] },
    });
    const login = await page.request.post(`${API}/auth/login`, { data: { email, password } });
    const body = await login.json();
    return { page, ctx, access: body.access };
  }

  const a = await makeUser(`tenant-a${stamp}@example.com`);
  const b = await makeUser(`tenant-b${stamp}@example.com`);

  const orgA = await (await a.page.request.post(`${API}/orgs`, {
    headers: { authorization: `Bearer ${a.access}` },
    data: { name: "Org A", slug: `org-a-${stamp}` },
  })).json();

  const projA = await (await a.page.request.post(`${API}/orgs/${orgA.id}/projects`, {
    headers: { authorization: `Bearer ${a.access}` },
    data: { name: "Secret project" },
  })).json();

  const tryAccess = await b.page.request.get(`${API}/orgs/${orgA.id}/projects/${projA.id}`, {
    headers: { authorization: `Bearer ${b.access}` },
  });
  expect(tryAccess.status()).toBe(403);

  await a.ctx.close();
  await b.ctx.close();
});
