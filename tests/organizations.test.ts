import { describe, expect, it } from "vitest";
import { AuthenticationError, NotFoundError } from "../src/errors.js";
import { OrganizationsResource } from "../src/resources/organizations.js";
import {
	mockFetch,
	recordingFetch,
	sequentialFetch,
	testConfig,
	wireError,
	wireListResponse,
	wireOrganization,
} from "./helpers.js";

describe("OrganizationsResource", () => {
	describe("list", () => {
		it("returns a page of organizations with camelCase fields", async () => {
			const body = wireListResponse([wireOrganization()]);
			const resource = new OrganizationsResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.data).toHaveLength(1);
			expect(result.data[0].id).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(result.data[0].name).toBe("Acme Corp");
			expect(result.data[0].apiVersion).toBeNull();
			expect(result.data[0].tags).toEqual(["production"]);
			expect(result.data[0].labels).toEqual({ team: "growth" });
			expect(result.data[0].annotations.created?.at).toBe("2025-01-15T10:00:00Z");
			expect(result.data[0].annotations.created?.by).toBe("user_abc");
			expect(result.data[0].annotations.updated).toBeNull();
		});

		it("transforms pagination from snake_case", async () => {
			const body = wireListResponse([wireOrganization()], { totalResults: 42 });
			const resource = new OrganizationsResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.pagination.totalResults).toBe(42);
			expect(result.pagination.offset).toBe(0);
			expect(result.pagination.limit).toBe(25);
		});

		it("passes query parameters", async () => {
			const body = wireListResponse([]);
			const { fetch, calls } = recordingFetch(200, body);
			const resource = new OrganizationsResource(testConfig(fetch));

			await resource.list({ query: "name ~* %acme%", sort: "name:asc", limit: 10, offset: 5 });

			expect(calls).toHaveLength(1);
			const url = new URL(calls[0].url);
			expect(url.searchParams.get("query")).toBe("name ~* %acme%");
			expect(url.searchParams.get("sort")).toBe("name:asc");
			expect(url.searchParams.get("limit")).toBe("10");
			expect(url.searchParams.get("offset")).toBe("5");
		});

		it("auto-paginates with for await", async () => {
			const page1 = wireListResponse([wireOrganization({ name: "Org 1" }), wireOrganization({ name: "Org 2" })], {
				limit: 2,
				totalResults: 3,
			});
			const page2 = wireListResponse([wireOrganization({ name: "Org 3" })], {
				offset: 2,
				limit: 2,
				totalResults: 3,
			});
			const { fetch } = sequentialFetch([
				{ status: 200, body: page1 },
				{ status: 200, body: page2 },
			]);
			const resource = new OrganizationsResource(testConfig(fetch));

			const names: string[] = [];
			for await (const org of resource.list({ limit: 2 })) {
				names.push(org.name);
			}
			expect(names).toEqual(["Org 1", "Org 2", "Org 3"]);
		});
	});

	describe("get", () => {
		it("returns a single organization", async () => {
			const resource = new OrganizationsResource(testConfig(mockFetch(200, wireOrganization())));

			const org = await resource.get("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(org.id).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(org.name).toBe("Acme Corp");
			expect(org.apiVersion).toBeNull();
		});

		it("sends correct URL and method", async () => {
			const { fetch, calls } = recordingFetch(200, wireOrganization());
			const resource = new OrganizationsResource(testConfig(fetch));

			await resource.get("org_4K7fR9pLm2nQwXvY8cJH3");

			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("GET");
			expect(calls[0].url).toContain("/organizations/org_4K7fR9pLm2nQwXvY8cJH3");
		});

		it("throws NotFoundError on 404", async () => {
			const body = wireError(404, "not_found_error", "Organization not found");
			const resource = new OrganizationsResource(testConfig(mockFetch(404, body)));

			await expect(resource.get("org_nonexistent")).rejects.toThrow(NotFoundError);
		});
	});

	describe("create", () => {
		it("sends POST with snake_case body and returns camelCase response", async () => {
			const { fetch, calls } = recordingFetch(201, wireOrganization({ name: "New Corp" }));
			const resource = new OrganizationsResource(testConfig(fetch));

			const org = await resource.create({ name: "New Corp", tags: ["test"], labels: { env: "staging" } });

			expect(org.name).toBe("New Corp");
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/organizations");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.name).toBe("New Corp");
			expect(sentBody.tags).toEqual(["test"]);
			expect(sentBody.labels).toEqual({ env: "staging" });
		});
	});

	describe("update", () => {
		it("sends PATCH with partial body", async () => {
			const { fetch, calls } = recordingFetch(200, wireOrganization({ name: "Updated Corp" }));
			const resource = new OrganizationsResource(testConfig(fetch));

			const org = await resource.update("org_4K7fR9pLm2nQwXvY8cJH3", { name: "Updated Corp" });

			expect(org.name).toBe("Updated Corp");
			expect(calls[0].init.method).toBe("PATCH");
			expect(calls[0].url).toContain("/organizations/org_4K7fR9pLm2nQwXvY8cJH3");
		});
	});

	describe("delete", () => {
		it("sends DELETE and returns void", async () => {
			const { fetch, calls } = recordingFetch(204);
			const resource = new OrganizationsResource(testConfig(fetch));

			const result = await resource.delete("org_4K7fR9pLm2nQwXvY8cJH3");

			expect(result).toBeUndefined();
			expect(calls[0].init.method).toBe("DELETE");
			expect(calls[0].url).toContain("/organizations/org_4K7fR9pLm2nQwXvY8cJH3");
		});
	});

	describe("headers", () => {
		it("sends authorization, version, user-agent, and content-type headers", async () => {
			const { fetch, calls } = recordingFetch(200, wireOrganization());
			const resource = new OrganizationsResource(testConfig(fetch));

			await resource.get("org_test");

			const headers = calls[0].init.headers as Record<string, string>;
			expect(headers.Authorization).toBe("Bearer mk_test_abc123");
			expect(headers["Mataki-Version"]).toBe("2026-02-16");
			expect(headers["User-Agent"]).toMatch(/^mataki-node\//);
			expect(headers["Content-Type"]).toBe("application/json");
			expect(headers.Accept).toBe("application/json");
		});
	});

	describe("error handling", () => {
		it("throws AuthenticationError on 401", async () => {
			const body = wireError(401, "authentication_error", "Invalid API key");
			const resource = new OrganizationsResource(testConfig(mockFetch(401, body)));

			const err = await resource.list().then(
				() => null,
				(e) => e,
			);

			expect(err).toBeInstanceOf(AuthenticationError);
			expect(err.statusCode).toBe(401);
			expect(err.message).toBe("Invalid API key");
			expect(err.requestId).toBe("req_test123");
		});
	});
});
