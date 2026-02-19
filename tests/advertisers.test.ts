import { describe, expect, it } from "vitest";
import { NotFoundError } from "../src/errors.js";
import { AdvertisersResource } from "../src/resources/advertisers.js";
import {
	mockFetch,
	recordingFetch,
	sequentialFetch,
	testConfig,
	wireAdvertiser,
	wireError,
	wireListResponse,
} from "./helpers.js";

describe("AdvertisersResource", () => {
	describe("list", () => {
		it("returns a page of advertisers with camelCase fields", async () => {
			const body = wireListResponse([wireAdvertiser()]);
			const resource = new AdvertisersResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.data).toHaveLength(1);
			expect(result.data[0].id).toBe("adv_8xN4qR2mK7wLpY9cJH5fT");
			expect(result.data[0].organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(result.data[0].name).toBe("Acme Ads");
			expect(result.data[0].externalId).toBeNull();
			expect(result.data[0].status).toBe("active");
			expect(result.data[0].metadata).toEqual({ tier: "premium" });
			expect(result.data[0].tags).toEqual(["retail"]);
			expect(result.data[0].labels).toEqual({ vertical: "ecommerce" });
			expect(result.data[0].annotations.created?.at).toBe("2025-01-15T10:00:00Z");
			expect(result.data[0].annotations.updated).toBeNull();
		});

		it("passes query parameters", async () => {
			const body = wireListResponse([]);
			const { fetch, calls } = recordingFetch(200, body);
			const resource = new AdvertisersResource(testConfig(fetch));

			await resource.list({ query: "name ~* %acme%", sort: "name:asc", limit: 10, offset: 5 });

			expect(calls).toHaveLength(1);
			const url = new URL(calls[0].url);
			expect(url.searchParams.get("query")).toBe("name ~* %acme%");
			expect(url.searchParams.get("sort")).toBe("name:asc");
			expect(url.searchParams.get("limit")).toBe("10");
			expect(url.searchParams.get("offset")).toBe("5");
		});

		it("auto-paginates with for await", async () => {
			const page1 = wireListResponse([wireAdvertiser({ name: "Adv 1" }), wireAdvertiser({ name: "Adv 2" })], {
				limit: 2,
				totalResults: 3,
			});
			const page2 = wireListResponse([wireAdvertiser({ name: "Adv 3" })], {
				offset: 2,
				limit: 2,
				totalResults: 3,
			});
			const { fetch } = sequentialFetch([
				{ status: 200, body: page1 },
				{ status: 200, body: page2 },
			]);
			const resource = new AdvertisersResource(testConfig(fetch));

			const names: string[] = [];
			for await (const adv of resource.list({ limit: 2 })) {
				names.push(adv.name);
			}
			expect(names).toEqual(["Adv 1", "Adv 2", "Adv 3"]);
		});
	});

	describe("get", () => {
		it("returns a single advertiser", async () => {
			const resource = new AdvertisersResource(testConfig(mockFetch(200, wireAdvertiser())));

			const adv = await resource.get("adv_8xN4qR2mK7wLpY9cJH5fT");
			expect(adv.id).toBe("adv_8xN4qR2mK7wLpY9cJH5fT");
			expect(adv.name).toBe("Acme Ads");
			expect(adv.organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
		});

		it("sends correct URL and method", async () => {
			const { fetch, calls } = recordingFetch(200, wireAdvertiser());
			const resource = new AdvertisersResource(testConfig(fetch));

			await resource.get("adv_8xN4qR2mK7wLpY9cJH5fT");

			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("GET");
			expect(calls[0].url).toContain("/advertisers/adv_8xN4qR2mK7wLpY9cJH5fT");
		});

		it("throws NotFoundError on 404", async () => {
			const body = wireError(404, "not_found_error", "Advertiser not found");
			const resource = new AdvertisersResource(testConfig(mockFetch(404, body)));

			await expect(resource.get("adv_nonexistent")).rejects.toThrow(NotFoundError);
		});
	});

	describe("create", () => {
		it("sends POST with snake_case body and returns camelCase response", async () => {
			const { fetch, calls } = recordingFetch(201, wireAdvertiser({ name: "New Ads", external_id: "ext_123" }));
			const resource = new AdvertisersResource(testConfig(fetch));

			const adv = await resource.create({
				name: "New Ads",
				externalId: "ext_123",
				status: "active",
				metadata: { tier: "basic" },
				tags: ["test"],
				labels: { env: "staging" },
			});

			expect(adv.name).toBe("New Ads");
			expect(adv.externalId).toBe("ext_123");
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/advertisers");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.name).toBe("New Ads");
			expect(sentBody.external_id).toBe("ext_123");
			expect(sentBody.status).toBe("active");
			expect(sentBody.metadata).toEqual({ tier: "basic" });
			expect(sentBody.tags).toEqual(["test"]);
			expect(sentBody.labels).toEqual({ env: "staging" });
		});
	});

	describe("update", () => {
		it("sends PATCH with partial body", async () => {
			const { fetch, calls } = recordingFetch(200, wireAdvertiser({ name: "Updated Ads" }));
			const resource = new AdvertisersResource(testConfig(fetch));

			const adv = await resource.update("adv_8xN4qR2mK7wLpY9cJH5fT", { name: "Updated Ads" });

			expect(adv.name).toBe("Updated Ads");
			expect(calls[0].init.method).toBe("PATCH");
			expect(calls[0].url).toContain("/advertisers/adv_8xN4qR2mK7wLpY9cJH5fT");
		});

		it("sends null to clear a field", async () => {
			const { fetch, calls } = recordingFetch(200, wireAdvertiser({ external_id: null }));
			const resource = new AdvertisersResource(testConfig(fetch));

			await resource.update("adv_8xN4qR2mK7wLpY9cJH5fT", { externalId: null });

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.external_id).toBeNull();
		});
	});

	describe("delete", () => {
		it("sends DELETE and returns void", async () => {
			const { fetch, calls } = recordingFetch(204);
			const resource = new AdvertisersResource(testConfig(fetch));

			const result = await resource.delete("adv_8xN4qR2mK7wLpY9cJH5fT");

			expect(result).toBeUndefined();
			expect(calls[0].init.method).toBe("DELETE");
			expect(calls[0].url).toContain("/advertisers/adv_8xN4qR2mK7wLpY9cJH5fT");
		});
	});
});
