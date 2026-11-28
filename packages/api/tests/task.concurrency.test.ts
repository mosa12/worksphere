import request from "supertest";
import { createApp } from "../src/app";
import { pool } from "../src/db";

const app = createApp();

beforeAll(async () => {
  await pool.query("TRUNCATE users, organizations, memberships, refresh_tokens, projects, tasks, task_activity RESTART IDENTITY CASCADE");
});

describe("task concurrency", () => {
  it("rejects silent overwrite with 409 on version mismatch", async () => {
    const reg = await request(app).post("/api/v1/auth/register")
      .send({ email: `c${Date.now()}@x.com`, password: "password123", fullName: "C" });
    const login = await request(app).post("/api/v1/auth/login")
      .send({ email: reg.body.email, password: "password123" });
    const token = login.body.access;
    const auth = { authorization: `Bearer ${token}` };

    const org = await request(app).post("/api/v1/orgs").set(auth)
      .send({ name: "OrgC", slug: `orgc-${Date.now()}` });
    const orgId = org.body.id;

    const project = await request(app).post(`/api/v1/orgs/${orgId}/projects`).set(auth)
      .send({ name: "P1" });
    const projectId = project.body.id;

    const task = await request(app).post(`/api/v1/orgs/${orgId}/projects/${projectId}/tasks`).set(auth)
      .send({ title: "T1" });
    const taskId = task.body.id;
    const v0 = task.body.version;

    const first = await request(app).patch(`/api/v1/orgs/${orgId}/tasks/${taskId}`).set(auth)
      .send({ expectedVersion: v0, status: "in_progress" });
    expect(first.status).toBe(200);
    expect(first.body.version).toBe(v0 + 1);

    // Simulating two users editing the same task: second request uses stale version
    const second = await request(app).patch(`/api/v1/orgs/${orgId}/tasks/${taskId}`).set(auth)
      .send({ expectedVersion: v0, status: "done" });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("conflict");

    // Activity history preserved
    const act = await request(app).get(`/api/v1/orgs/${orgId}/tasks/${taskId}/activity`).set(auth);
    expect(act.body.data.length).toBe(1);
    expect(act.body.data[0].from_status).toBe("todo");
    expect(act.body.data[0].to_status).toBe("in_progress");
  });
});