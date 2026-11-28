import request from "supertest";
import { createApp } from "../src/app";
import { pool } from "../src/db";

const app = createApp();

beforeAll(async () => {
  await pool.query("TRUNCATE users, organizations, memberships, refresh_tokens RESTART IDENTITY CASCADE");
});

describe("auth", () => {
  it("registers, logs in, and rejects bad passwords", async () => {
    const email = `u${Date.now()}@x.com`;
    const r = await request(app).post("/api/v1/auth/register")
      .send({ email, password: "password123", fullName: "Test" });
    expect(r.status).toBe(201);

    const dup = await request(app).post("/api/v1/auth/register")
      .send({ email, password: "password123", fullName: "Test" });
    expect(dup.status).toBe(409);

    const login = await request(app).post("/api/v1/auth/login").send({ email, password: "password123" });
    expect(login.status).toBe(200);
    expect(login.body.access).toBeTruthy();
    expect(login.body.refresh).toBeTruthy();

    const bad = await request(app).post("/api/v1/auth/login").send({ email, password: "wrong" });
    expect(bad.status).toBe(401);
  });

  it("enforces tenant isolation on project access", async () => {
    const a = await request(app).post("/api/v1/auth/register").send({ email: `a${Date.now()}@x.com`, password: "password123", fullName: "A" });
    const b = await request(app).post("/api/v1/auth/register").send({ email: `b${Date.now()}@x.com`, password: "password123", fullName: "B" });
    const la = await request(app).post("/api/v1/auth/login").send({ email: a.body.email, password: "password123" });
    const lb = await request(app).post("/api/v1/auth/login").send({ email: b.body.email, password: "password123" });
    const org = await request(app).post("/api/v1/orgs").set("authorization", `Bearer ${la.body.access}`)
      .send({ name: "OrgA", slug: `orga-${Date.now()}` });
    expect(org.status).toBe(201);
    const deny = await request(app).get(`/api/v1/orgs/${org.body.id}/projects`)
      .set("authorization", `Bearer ${lb.body.access}`);
    expect(deny.status).toBe(403);
  });
});