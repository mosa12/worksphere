import { test, expect, Browser, Page } from "@playwright/test";

const API = "http://localhost:4000/api/v1";

/**
 * Helper: register + login via API and return tokens, so we don't
 * pollute the UI flow with account setup on every test.
 */
async function signupAndLogin(browser: Browser, email: string, password: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  // Register
  const reg = await page.request.post(`${API}/auth/register`, {
    data: { email, password, fullName: email.split("@")[0] },
  });
  if (reg.status() !== 201 && reg.status() !== 409) {
    throw new Error(`register failed: ${reg.status()} ${await reg.text()}`);
  }
  // Login
  const login = await page.request.post(`${API}/auth/login`, { data: { email, password } });
  const body = await login.json();
  // Persist session in localStorage so the app thinks we're authed
  await page.goto("/login");
  await page.evaluate(({ access, refresh }) => {
    localStorage.setItem("ws_access", access);
    localStorage.setItem("ws_refresh", refresh);
  }, { access: body.access, refresh: body.refresh });
  return { page, ctx, access: body.access };
}

test("capstone: two users editing the same task triggers a 409 conflict banner", async ({ browser }) => {
  const stamp = Date.now();
  const emailA = `alice${stamp}@example.com`;
  const emailB = `bob${stamp}@example.com`;
  const password = "password123";

  const alice = await signupAndLogin(browser, emailA, password);
  const bob = await signupAndLogin(browser, emailB, password);

  // Alice creates org + project + task via API
  const orgRes = await alice.page.request.post(`${API}/orgs`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { name: `Org ${stamp}`, slug: `org-${stamp}` },
  });
  const org = await orgRes.json();

  // Invite Bob to the org as member
  const inviteRes = await alice.page.request.post(`${API}/orgs/${org.id}/invitations`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { email: emailB, role: "member", password, fullName: "Bob" },
  });
  expect(inviteRes.status()).toBe(201);

  // Re-login Bob (invite reset his password path in our minimal impl)
  const bobLogin = await bob.page.request.post(`${API}/auth/login`, { data: { email: emailB, password } });
  const bobTokens = await bobLogin.json();
  await bob.page.evaluate(({ access, refresh }) => {
    localStorage.setItem("ws_access", access);
    localStorage.setItem("ws_refresh", refresh);
  }, { access: bobTokens.access, refresh: bobTokens.refresh });

  const projRes = await alice.page.request.post(`${API}/orgs/${org.id}/projects`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { name: "Capstone project" },
  });
  const project = await projRes.json();

  const taskRes = await alice.page.request.post(`${API}/orgs/${org.id}/projects/${project.id}/tasks`, {
    headers: { authorization: `Bearer ${alice.access}` },
    data: { title: "Race condition task" },
  });
  const task = await taskRes.json();

  // Both users open the task page
  const taskUrl = `/projects/${project.id}?org=${org.id}`;
  await alice.page.goto(taskUrl);
  await bob.page.goto(taskUrl);

  await expect(alice.page.getByText("Race condition task")).toBeVisible();
  await expect(bob.page.getByText("Race condition task")).toBeVisible();

  // Alice changes status first
  await alice.page.locator("li", { hasText: "Race condition task" }).locator("select").selectOption("in_progress");
  // Wait for the mutation to settle (list refetch)
  await alice.page.waitForTimeout(500);

  // Bob, unaware, changes status using the stale version
  await bob.page.locator("li", { hasText: "Race condition task" }).locator("select").selectOption("done");

  // Bob should see the 409 alert
  await expect(bob.page.getByRole("alert")).toContainText("Someone else updated this task");

  // Alice's page should still show the task as in_progress after refetch
  await expect(
    alice.page.locator("li", { hasText: "Race condition task" }).locator("select")
  ).toHaveValue("in_progress");

  // Verify only ONE activity row was written (the first successful edit)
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