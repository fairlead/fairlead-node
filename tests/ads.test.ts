import { describe, expect, it } from "vitest";
import { NotFoundError } from "../src/errors.js";
import { AdsResource } from "../src/resources/ads.js";
import {
	mockFetch,
	recordingFetch,
	sequentialFetch,
	testConfig,
	wireAd,
	wireError,
	wireListResponse,
} from "./helpers.js";

describe("AdsResource", () => {
	describe("list", () => {
		it("returns a page of ads with camelCase fields", async () => {
			const body = wireListResponse([wireAd()]);
			const resource = new AdsResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.data).toHaveLength(1);
			expect(result.data[0].id).toBe("ad_6rQ3sR9xL5wKnY8cJH2fX");
			expect(result.data[0].lineItemId).toBe("li_5nP2qR8xK4wLmY7cJH9fW");
			expect(result.data[0].organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(result.data[0].adType).toBe("native");
			expect(result.data[0].externalItemId).toBeNull();
			expect(result.data[0].qualityScore).toBe(0.95);
			expect(result.data[0].metadata).toEqual({ headline: "Best deals" });
			expect(result.data[0].status).toBe("active");
			expect(result.data[0].tags).toEqual(["hero"]);
			expect(result.data[0].labels).toEqual({ creative: "v2" });
			expect(result.data[0].annotations.created?.at).toBe("2025-01-15T10:00:00Z");
			expect(result.data[0].annotations.updated).toBeNull();
		});

		it("passes query parameters", async () => {
			const body = wireListResponse([]);
			const { fetch, calls } = recordingFetch(200, body);
			const resource = new AdsResource(testConfig(fetch));

			await resource.list({ query: "status = active", sort: "quality_score:desc", limit: 10, offset: 5 });

			expect(calls).toHaveLength(1);
			const url = new URL(calls[0].url);
			expect(url.searchParams.get("query")).toBe("status = active");
			expect(url.searchParams.get("sort")).toBe("quality_score:desc");
			expect(url.searchParams.get("limit")).toBe("10");
			expect(url.searchParams.get("offset")).toBe("5");
		});

		it("auto-paginates with for await", async () => {
			const page1 = wireListResponse([wireAd({ ad_type: "native" }), wireAd({ ad_type: "display" })], {
				limit: 2,
				totalResults: 3,
			});
			const page2 = wireListResponse([wireAd({ ad_type: "listing_ref" })], {
				offset: 2,
				limit: 2,
				totalResults: 3,
			});
			const { fetch } = sequentialFetch([
				{ status: 200, body: page1 },
				{ status: 200, body: page2 },
			]);
			const resource = new AdsResource(testConfig(fetch));

			const types: string[] = [];
			for await (const ad of resource.list({ limit: 2 })) {
				types.push(ad.adType);
			}
			expect(types).toEqual(["native", "display", "listing_ref"]);
		});
	});

	describe("get", () => {
		it("returns a single ad", async () => {
			const resource = new AdsResource(testConfig(mockFetch(200, wireAd())));

			const ad = await resource.get("ad_6rQ3sR9xL5wKnY8cJH2fX");
			expect(ad.id).toBe("ad_6rQ3sR9xL5wKnY8cJH2fX");
			expect(ad.adType).toBe("native");
			expect(ad.lineItemId).toBe("li_5nP2qR8xK4wLmY7cJH9fW");
			expect(ad.qualityScore).toBe(0.95);
		});

		it("sends correct URL and method", async () => {
			const { fetch, calls } = recordingFetch(200, wireAd());
			const resource = new AdsResource(testConfig(fetch));

			await resource.get("ad_6rQ3sR9xL5wKnY8cJH2fX");

			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("GET");
			expect(calls[0].url).toContain("/ads/ad_6rQ3sR9xL5wKnY8cJH2fX");
		});

		it("throws NotFoundError on 404", async () => {
			const body = wireError(404, "not_found_error", "Ad not found");
			const resource = new AdsResource(testConfig(mockFetch(404, body)));

			await expect(resource.get("ad_nonexistent")).rejects.toThrow(NotFoundError);
		});
	});

	describe("create", () => {
		it("sends POST to nested line-items endpoint with snake_case body", async () => {
			const { fetch, calls } = recordingFetch(
				201,
				wireAd({ ad_type: "display", external_item_id: "sku_456", quality_score: 0.8 }),
			);
			const resource = new AdsResource(testConfig(fetch));

			const ad = await resource.create({
				lineItemId: "li_5nP2qR8xK4wLmY7cJH9fW",
				adType: "display",
				externalItemId: "sku_456",
				qualityScore: 0.8,
				metadata: { headline: "New deal" },
				status: "active",
				tags: ["test"],
				labels: { creative: "v3" },
			});

			expect(ad.adType).toBe("display");
			expect(ad.externalItemId).toBe("sku_456");
			expect(ad.qualityScore).toBe(0.8);
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/line-items/li_5nP2qR8xK4wLmY7cJH9fW/ads");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.line_item_id).toBeUndefined();
			expect(sentBody.ad_type).toBe("display");
			expect(sentBody.external_item_id).toBe("sku_456");
			expect(sentBody.quality_score).toBe(0.8);
			expect(sentBody.metadata).toEqual({ headline: "New deal" });
			expect(sentBody.status).toBe("active");
		});
	});

	describe("update", () => {
		it("sends PATCH with partial body", async () => {
			const { fetch, calls } = recordingFetch(200, wireAd({ quality_score: 0.99 }));
			const resource = new AdsResource(testConfig(fetch));

			const ad = await resource.update("ad_6rQ3sR9xL5wKnY8cJH2fX", { qualityScore: 0.99 });

			expect(ad.qualityScore).toBe(0.99);
			expect(calls[0].init.method).toBe("PATCH");
			expect(calls[0].url).toContain("/ads/ad_6rQ3sR9xL5wKnY8cJH2fX");
		});

		it("sends null to clear nullable fields", async () => {
			const { fetch, calls } = recordingFetch(200, wireAd({ external_item_id: null }));
			const resource = new AdsResource(testConfig(fetch));

			await resource.update("ad_6rQ3sR9xL5wKnY8cJH2fX", { externalItemId: null });

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.external_item_id).toBeNull();
		});
	});

	describe("delete", () => {
		it("sends DELETE and returns void", async () => {
			const { fetch, calls } = recordingFetch(204);
			const resource = new AdsResource(testConfig(fetch));

			const result = await resource.delete("ad_6rQ3sR9xL5wKnY8cJH2fX");

			expect(result).toBeUndefined();
			expect(calls[0].init.method).toBe("DELETE");
			expect(calls[0].url).toContain("/ads/ad_6rQ3sR9xL5wKnY8cJH2fX");
		});
	});
});
