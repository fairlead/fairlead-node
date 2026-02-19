import { describe, expect, it } from "vitest";
import { NotFoundError } from "../src/errors.js";
import { PlacementsResource } from "../src/resources/placements.js";
import {
	mockFetch,
	recordingFetch,
	sequentialFetch,
	testConfig,
	wireError,
	wireListResponse,
	wirePlacement,
} from "./helpers.js";

describe("PlacementsResource", () => {
	describe("list", () => {
		it("returns a page of placements with camelCase fields", async () => {
			const body = wireListResponse([wirePlacement()]);
			const resource = new PlacementsResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.data).toHaveLength(1);
			expect(result.data[0].id).toBe("plc_7tR4uR1xM6wJoY9cJH3fZ");
			expect(result.data[0].organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(result.data[0].name).toBe("Homepage Hero");
			expect(result.data[0].slug).toBe("homepage-hero");
			expect(result.data[0].adFormat).toBe("sponsored_listing");
			expect(result.data[0].maxAds).toBe(3);
			expect(result.data[0].rules).toEqual({ minBidCents: 100 });
			expect(result.data[0].bidderConfig).toEqual({ timeoutMs: 200 });
			expect(result.data[0].tags).toEqual(["premium"]);
			expect(result.data[0].labels).toEqual({ page: "home" });
			expect(result.data[0].annotations.created?.at).toBe("2025-01-15T10:00:00Z");
			expect(result.data[0].annotations.updated).toBeNull();
		});

		it("passes query parameters", async () => {
			const body = wireListResponse([]);
			const { fetch, calls } = recordingFetch(200, body);
			const resource = new PlacementsResource(testConfig(fetch));

			await resource.list({ query: "ad_format = native", sort: "name:asc", limit: 10, offset: 5 });

			expect(calls).toHaveLength(1);
			const url = new URL(calls[0].url);
			expect(url.searchParams.get("query")).toBe("ad_format = native");
			expect(url.searchParams.get("sort")).toBe("name:asc");
			expect(url.searchParams.get("limit")).toBe("10");
			expect(url.searchParams.get("offset")).toBe("5");
		});

		it("auto-paginates with for await", async () => {
			const page1 = wireListResponse([wirePlacement({ name: "Placement 1" }), wirePlacement({ name: "Placement 2" })], {
				limit: 2,
				totalResults: 3,
			});
			const page2 = wireListResponse([wirePlacement({ name: "Placement 3" })], {
				offset: 2,
				limit: 2,
				totalResults: 3,
			});
			const { fetch } = sequentialFetch([
				{ status: 200, body: page1 },
				{ status: 200, body: page2 },
			]);
			const resource = new PlacementsResource(testConfig(fetch));

			const names: string[] = [];
			for await (const placement of resource.list({ limit: 2 })) {
				names.push(placement.name);
			}
			expect(names).toEqual(["Placement 1", "Placement 2", "Placement 3"]);
		});
	});

	describe("get", () => {
		it("returns a single placement", async () => {
			const resource = new PlacementsResource(testConfig(mockFetch(200, wirePlacement())));

			const placement = await resource.get("plc_7tR4uR1xM6wJoY9cJH3fZ");
			expect(placement.id).toBe("plc_7tR4uR1xM6wJoY9cJH3fZ");
			expect(placement.name).toBe("Homepage Hero");
			expect(placement.slug).toBe("homepage-hero");
			expect(placement.adFormat).toBe("sponsored_listing");
			expect(placement.maxAds).toBe(3);
		});

		it("sends correct URL and method", async () => {
			const { fetch, calls } = recordingFetch(200, wirePlacement());
			const resource = new PlacementsResource(testConfig(fetch));

			await resource.get("plc_7tR4uR1xM6wJoY9cJH3fZ");

			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("GET");
			expect(calls[0].url).toContain("/placements/plc_7tR4uR1xM6wJoY9cJH3fZ");
		});

		it("throws NotFoundError on 404", async () => {
			const body = wireError(404, "not_found_error", "Placement not found");
			const resource = new PlacementsResource(testConfig(mockFetch(404, body)));

			await expect(resource.get("plc_nonexistent")).rejects.toThrow(NotFoundError);
		});
	});

	describe("create", () => {
		it("sends POST with snake_case body and returns camelCase response", async () => {
			const { fetch, calls } = recordingFetch(
				201,
				wirePlacement({ name: "Sidebar", slug: "sidebar", ad_format: "native", max_ads: 5 }),
			);
			const resource = new PlacementsResource(testConfig(fetch));

			const placement = await resource.create({
				name: "Sidebar",
				slug: "sidebar",
				adFormat: "native",
				maxAds: 5,
				rules: { minBidCents: 50 },
				bidderConfig: { timeoutMs: 100 },
				tags: ["test"],
				labels: { page: "product" },
			});

			expect(placement.name).toBe("Sidebar");
			expect(placement.slug).toBe("sidebar");
			expect(placement.adFormat).toBe("native");
			expect(placement.maxAds).toBe(5);
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/placements");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.name).toBe("Sidebar");
			expect(sentBody.slug).toBe("sidebar");
			expect(sentBody.ad_format).toBe("native");
			expect(sentBody.max_ads).toBe(5);
			expect(sentBody.rules).toEqual({ min_bid_cents: 50 });
			expect(sentBody.bidder_config).toEqual({ timeout_ms: 100 });
			expect(sentBody.tags).toEqual(["test"]);
			expect(sentBody.labels).toEqual({ page: "product" });
		});
	});

	describe("update", () => {
		it("sends PATCH with partial body", async () => {
			const { fetch, calls } = recordingFetch(200, wirePlacement({ name: "Updated Placement" }));
			const resource = new PlacementsResource(testConfig(fetch));

			const placement = await resource.update("plc_7tR4uR1xM6wJoY9cJH3fZ", { name: "Updated Placement" });

			expect(placement.name).toBe("Updated Placement");
			expect(calls[0].init.method).toBe("PATCH");
			expect(calls[0].url).toContain("/placements/plc_7tR4uR1xM6wJoY9cJH3fZ");
		});

		it("sends null to clear nullable fields", async () => {
			const { fetch, calls } = recordingFetch(200, wirePlacement({ rules: null, bidder_config: null }));
			const resource = new PlacementsResource(testConfig(fetch));

			await resource.update("plc_7tR4uR1xM6wJoY9cJH3fZ", {
				rules: null,
				bidderConfig: null,
			});

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.rules).toBeNull();
			expect(sentBody.bidder_config).toBeNull();
		});
	});

	describe("delete", () => {
		it("sends DELETE and returns void", async () => {
			const { fetch, calls } = recordingFetch(204);
			const resource = new PlacementsResource(testConfig(fetch));

			const result = await resource.delete("plc_7tR4uR1xM6wJoY9cJH3fZ");

			expect(result).toBeUndefined();
			expect(calls[0].init.method).toBe("DELETE");
			expect(calls[0].url).toContain("/placements/plc_7tR4uR1xM6wJoY9cJH3fZ");
		});
	});
});
