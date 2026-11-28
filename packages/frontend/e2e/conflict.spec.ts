import { test, expect, Browser } from "@playwright/test";

const API = "http://localhost:4000/api/v1";

async function signupAndLogin(browser: Browser, email: string, password: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const reg = await page.request.post(`${API}/auth/register`, {
    data: { email, password, fullName: email.split("@")[0] },
  });
  if (reg.status() !== 201 && reg.status() !== 409) {
    throw new Error(`register failed: ${reg.status()}`);
  }
  const login = await page.request.post(`${API}/auth/login`, { data: { email, password } });
  const body = await login.json();
  await page.goto("/login");
  await page.evaluate(
    ({ access, refresh }) => {
      localStorage.setItem("ws_access", access);
      localStorage.setItem("ws_refresh", refresh);
    },
    { access: body.access, refresh: body.refresh }
  );
  return { page, ctx, access: body.access };
}

test("capstone: two users editing the same task triggers a 409 conflict banner", async ({ browser }) => {
  const stamp = Date.now();
  const emailA = `alice${stamp}@example.com`;
  const emailB = `bob${stamp}@example.com`;
  const password = "password123";

  const alice = await signupAndLogin(browser, emailA, password);
  const bob = await signupAndLogin(browser, emailB, password);

  const org = await (await alice.page.request.post(`${API}/orgs`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { name: `Org ${stamp}`, slug: `org-${stamp}` },
  })).json();

  const inv = await alice.page.request.post(`${API}/orgs/${org.id}/invitations`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { email: emailB, role: "member", password, fullName: "Bob" },
  });
  expect(inv.status()).toBe(201);

  const bl = await bob.page.request.post(`${API}/auth/login`, { data: { email: emailB, password } });
  const bt = await bl.json();
  await bob.page.evaluate(
    ({ access, refresh }) => {
      localStorage.setItem("ws_access", access);
      localStorage.setItem("ws_refresh", refresh);
    },
    { access: bt.access, refresh: bt.refresh }
  );

  const project = await (await alice.page.request.post(`${API}/orgs/${org.id}/projects`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { name: "Capstone project" },
  })).json();

  const task = await (await alice.page.request.post(`${API}/orgs/${org.id}/projects/${project.id}/tasks`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { title: "Race condition task" },
  })).json();

  const taskUrl = `/projects/${project.id}?org=${org.id}`;
  await alice.page.goto(taskUrl);
  await bob.page.goto(taskUrl);

  await expect(alice.page.getByText("Race condition task")).toBeVisible();
  await expect(bob.page.getByText("Race condition task")).toBeVisible();

  await alice.page.locator("li", { hasText: "Race condition task" }).locator("select").selectOption("in_progress");
  await alice.page.waitForTimeout(500);

  await bob.page.locator("li", { hasText: "Race condition task" }).locator("select").selectOption("done");

  await expect(
  bob.page.getByRole("alert").filter({ hasText: "Someone else updated this task" })
).toBeVisible();

  await expect(
    alice.page.locator("li", { hasText: "Race condition task" }).locator("select")
  ).toHaveValue("in_progress");

  const act = await alice.page.request.get(
    `${API}/orgs/${org.id}/tasks/${task.id}/activity`,
    { headers: { authorization: `Bearer ${alice.access}` } }
  );
  const actBody = await act.json();
  expect(actBody.data.length).toBe(1);
  expect(actBody.data[0].to_status).toBe("in_progress");

  await alice.ctx.close();
  await bob.ctx.close();
});
