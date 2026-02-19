import { describe, expect, it } from "vitest";
import { PermissionDeniedError } from "../src/errors.js";
import { ApiKeysResource } from "../src/resources/api-keys.js";
import { mockFetch, recordingFetch, testConfig, wireApiKey, wireError, wireListResponse } from "./helpers.js";

describe("ApiKeysResource", () => {
	describe("list", () => {
		it("returns a page of API keys with camelCase fields", async () => {
			const body = wireListResponse([wireApiKey()]);
			const resource = new ApiKeysResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.data).toHaveLength(1);

			const key = result.data[0];
			expect(key.id).toBe("key_7mN3pR9xK2wLvY8cJH4fQ");
			expect(key.organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(key.name).toBe("Production Backend");
			expect(key.keyPrefix).toBe("mk_live_");
			expect(key.keySuffix).toBe("xK2w");
			expect(key.role).toBe("member");
			expect(key.scopes).toEqual(["api_keys:read", "organizations:read"]);
			expect(key.environment).toBe("live");
			expect(key.isActive).toBe(true);
			expect(key.expiresAt).toBeNull();
			expect(key.tags).toEqual([]);
			expect(key.labels).toEqual({});
		});

		it("transforms annotations including lastUsed", async () => {
			const body = wireListResponse([
				wireApiKey({
					annotations: {
						created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
						updated: { at: "2025-02-01T12:00:00Z", by: "user_def" },
						last_used: { at: "2025-02-10T08:30:00Z", by: "api_key" },
					},
				}),
			]);
			const resource = new ApiKeysResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			const annotations = result.data[0].annotations;
			expect(annotations.created?.at).toBe("2025-01-15T10:00:00Z");
			expect(annotations.updated?.at).toBe("2025-02-01T12:00:00Z");
			expect(annotations.lastUsed?.at).toBe("2025-02-10T08:30:00Z");
			expect(annotations.lastUsed?.by).toBe("api_key");
		});

		it("passes query parameters", async () => {
			const body = wireListResponse([]);
			const { fetch, calls } = recordingFetch(200, body);
			const resource = new ApiKeysResource(testConfig(fetch));

			await resource.list({ query: "role = admin", sort: "name:desc", limit: 5, offset: 10 });

			const url = new URL(calls[0].url);
			expect(url.searchParams.get("query")).toBe("role = admin");
			expect(url.searchParams.get("sort")).toBe("name:desc");
			expect(url.searchParams.get("limit")).toBe("5");
			expect(url.searchParams.get("offset")).toBe("10");
		});
	});

	describe("create", () => {
		it("returns apiKey and rawKey with camelCase transformation", async () => {
			const wireResponse = {
				api_key: wireApiKey({ name: "CI Key" }),
				raw_key: "mk_live_abc123def456ghi789",
			};
			const { fetch, calls } = recordingFetch(201, wireResponse);
			const resource = new ApiKeysResource(testConfig(fetch));

			const result = await resource.create({ name: "CI Key" });

			expect(result.rawKey).toBe("mk_live_abc123def456ghi789");
			expect(result.apiKey.name).toBe("CI Key");
			expect(result.apiKey.organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(calls[0].init.method).toBe("POST");
		});

		it("transforms request body from camelCase to snake_case", async () => {
			const wireResponse = {
				api_key: wireApiKey(),
				raw_key: "mk_live_secret",
			};
			const { fetch, calls } = recordingFetch(201, wireResponse);
			const resource = new ApiKeysResource(testConfig(fetch));

			await resource.create({
				name: "Test Key",
				role: "admin",
				expiresAt: "2026-12-31T23:59:59Z",
				environment: "test",
				tags: ["ci"],
				labels: { purpose: "testing" },
			});

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.name).toBe("Test Key");
			expect(sentBody.role).toBe("admin");
			expect(sentBody.expires_at).toBe("2026-12-31T23:59:59Z");
			expect(sentBody.environment).toBe("test");
			expect(sentBody.tags).toEqual(["ci"]);
			expect(sentBody.labels).toEqual({ purpose: "testing" });
		});
	});

	describe("delete", () => {
		it("sends DELETE and returns void", async () => {
			const { fetch, calls } = recordingFetch(204);
			const resource = new ApiKeysResource(testConfig(fetch));

			const result = await resource.delete("key_7mN3pR9xK2wLvY8cJH4fQ");

			expect(result).toBeUndefined();
			expect(calls[0].init.method).toBe("DELETE");
			expect(calls[0].url).toContain("/api-keys/key_7mN3pR9xK2wLvY8cJH4fQ");
		});
	});

	describe("error handling", () => {
		it("throws PermissionDeniedError on 403", async () => {
			const body = wireError(403, "permission_error", "Insufficient scopes");
			const resource = new ApiKeysResource(testConfig(mockFetch(403, body)));

			await expect(resource.list()).rejects.toThrow(PermissionDeniedError);

			try {
				await resource.list();
			} catch (err) {
				expect(err).toBeInstanceOf(PermissionDeniedError);
				expect((err as PermissionDeniedError).statusCode).toBe(403);
				expect((err as PermissionDeniedError).message).toBe("Insufficient scopes");
			}
		});
	});
});
