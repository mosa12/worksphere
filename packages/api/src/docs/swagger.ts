export const swaggerDoc = {
  openapi: "3.0.3",
  info: { title: "WorkSphere API", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: { bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
  },
  security: [{ bearer: [] }],
  paths: {
    "/auth/register": { post: { summary: "Register", tags: ["Auth"], responses: { "201": { description: "Created" } } } },
    "/auth/login": { post: { summary: "Login", tags: ["Auth"], responses: { "200": { description: "OK" } } } },
    "/auth/refresh": { post: { summary: "Rotate refresh", tags: ["Auth"], responses: { "200": { description: "OK" } } } },
    "/orgs": { get: { summary: "List orgs", responses: { "200": { description: "OK" } } },
               post: { summary: "Create org", responses: { "201": { description: "Created" } } } },
    "/orgs/{orgId}/projects": { get: { summary: "List projects", parameters: [{ name: "orgId", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OK" } } } },
    "/orgs/{orgId}/tasks/{taskId}": { patch: { summary: "Update task (optimistic)", responses: { "200": { description: "OK" }, "409": { description: "Conflict" } } } },
  },
};