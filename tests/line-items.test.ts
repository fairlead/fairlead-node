import { describe, expect, it } from "vitest";
import { NotFoundError } from "../src/errors.js";
import { LineItemsResource } from "../src/resources/line-items.js";
import {
	mockFetch,
	recordingFetch,
	sequentialFetch,
	testConfig,
	wireAd,
	wireError,
	wireLineItem,
	wireListResponse,
} from "./helpers.js";

describe("LineItemsResource", () => {
	describe("list", () => {
		it("returns a page of line items with camelCase fields", async () => {
			const body = wireListResponse([wireLineItem()]);
			const resource = new LineItemsResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.data).toHaveLength(1);
			expect(result.data[0].id).toBe("li_5nP2qR8xK4wLmY7cJH9fW");
			expect(result.data[0].campaignId).toBe("cmp_3kM9pR7xN2wLqY4cJH6fV");
			expect(result.data[0].organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(result.data[0].bidderType).toBe("first_price");
			expect(result.data[0].status).toBe("active");
			expect(result.data[0].bidStrategy).toBe("cpc");
			expect(result.data[0].bidAmountCents).toBe(150);
			expect(result.data[0].targeting).toEqual({ geo: ["US", "CA"] });
			expect(result.data[0].priority).toBe(10);
			expect(result.data[0].deliveryGoal).toBeNull();
			expect(result.data[0].tags).toEqual(["high-priority"]);
			expect(result.data[0].labels).toEqual({ segment: "retargeting" });
			expect(result.data[0].annotations.created?.at).toBe("2025-01-15T10:00:00Z");
			expect(result.data[0].annotations.updated).toBeNull();
		});

		it("passes query parameters", async () => {
			const body = wireListResponse([]);
			const { fetch, calls } = recordingFetch(200, body);
			const resource = new LineItemsResource(testConfig(fetch));

			await resource.list({ query: "status = active", sort: "priority:desc", limit: 10, offset: 5 });

			expect(calls).toHaveLength(1);
			const url = new URL(calls[0].url);
			expect(url.searchParams.get("query")).toBe("status = active");
			expect(url.searchParams.get("sort")).toBe("priority:desc");
			expect(url.searchParams.get("limit")).toBe("10");
			expect(url.searchParams.get("offset")).toBe("5");
		});

		it("auto-paginates with for await", async () => {
			const page1 = wireListResponse(
				[wireLineItem({ bid_amount_cents: 100 }), wireLineItem({ bid_amount_cents: 200 })],
				{ limit: 2, totalResults: 3 },
			);
			const page2 = wireListResponse([wireLineItem({ bid_amount_cents: 300 })], {
				offset: 2,
				limit: 2,
				totalResults: 3,
			});
			const { fetch } = sequentialFetch([
				{ status: 200, body: page1 },
				{ status: 200, body: page2 },
			]);
			const resource = new LineItemsResource(testConfig(fetch));

			const amounts: number[] = [];
			for await (const li of resource.list({ limit: 2 })) {
				amounts.push(li.bidAmountCents);
			}
			expect(amounts).toEqual([100, 200, 300]);
		});
	});

	describe("get", () => {
		it("returns a single line item", async () => {
			const resource = new LineItemsResource(testConfig(mockFetch(200, wireLineItem())));

			const li = await resource.get("li_5nP2qR8xK4wLmY7cJH9fW");
			expect(li.id).toBe("li_5nP2qR8xK4wLmY7cJH9fW");
			expect(li.bidStrategy).toBe("cpc");
			expect(li.bidAmountCents).toBe(150);
			expect(li.campaignId).toBe("cmp_3kM9pR7xN2wLqY4cJH6fV");
		});

		it("sends correct URL and method", async () => {
			const { fetch, calls } = recordingFetch(200, wireLineItem());
			const resource = new LineItemsResource(testConfig(fetch));

			await resource.get("li_5nP2qR8xK4wLmY7cJH9fW");

			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("GET");
			expect(calls[0].url).toContain("/line-items/li_5nP2qR8xK4wLmY7cJH9fW");
		});

		it("throws NotFoundError on 404", async () => {
			const body = wireError(404, "not_found_error", "Line item not found");
			const resource = new LineItemsResource(testConfig(mockFetch(404, body)));

			await expect(resource.get("li_nonexistent")).rejects.toThrow(NotFoundError);
		});
	});

	describe("create", () => {
		it("sends POST to nested campaigns endpoint with snake_case body", async () => {
			const { fetch, calls } = recordingFetch(201, wireLineItem({ bid_strategy: "cpm", bid_amount_cents: 500 }));
			const resource = new LineItemsResource(testConfig(fetch));

			const li = await resource.create({
				campaignId: "cmp_3kM9pR7xN2wLqY4cJH6fV",
				bidStrategy: "cpm",
				bidAmountCents: 500,
				bidderType: "second_price",
				targeting: { geo: ["US"] },
				priority: 5,
				tags: ["test"],
				labels: { segment: "awareness" },
			});

			expect(li.bidStrategy).toBe("cpm");
			expect(li.bidAmountCents).toBe(500);
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/campaigns/cmp_3kM9pR7xN2wLqY4cJH6fV/line-items");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.campaign_id).toBeUndefined();
			expect(sentBody.bid_strategy).toBe("cpm");
			expect(sentBody.bid_amount_cents).toBe(500);
			expect(sentBody.bidder_type).toBe("second_price");
			expect(sentBody.targeting).toEqual({ geo: ["US"] });
			expect(sentBody.priority).toBe(5);
		});
	});

	describe("createAd", () => {
		it("sends POST to nested ads endpoint with snake_case body", async () => {
			const { fetch, calls } = recordingFetch(201, wireAd({ ad_type: "display", external_item_id: "sku_789" }));
			const resource = new LineItemsResource(testConfig(fetch));

			const ad = await resource.createAd("li_5nP2qR8xK4wLmY7cJH9fW", {
				adType: "display",
				externalItemId: "sku_789",
				qualityScore: 0.85,
				metadata: { headline: "New deal" },
				status: "active",
				tags: ["test"],
				labels: { creative: "v1" },
			});

			expect(ad.adType).toBe("display");
			expect(ad.externalItemId).toBe("sku_789");
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/line-items/li_5nP2qR8xK4wLmY7cJH9fW/ads");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.line_item_id).toBeUndefined();
			expect(sentBody.ad_type).toBe("display");
			expect(sentBody.external_item_id).toBe("sku_789");
			expect(sentBody.quality_score).toBe(0.85);
			expect(sentBody.metadata).toEqual({ headline: "New deal" });
			expect(sentBody.status).toBe("active");
		});
	});

	describe("update", () => {
		it("sends PATCH with partial body", async () => {
			const { fetch, calls } = recordingFetch(200, wireLineItem({ bid_amount_cents: 250 }));
			const resource = new LineItemsResource(testConfig(fetch));

			const li = await resource.update("li_5nP2qR8xK4wLmY7cJH9fW", { bidAmountCents: 250 });

			expect(li.bidAmountCents).toBe(250);
			expect(calls[0].init.method).toBe("PATCH");
			expect(calls[0].url).toContain("/line-items/li_5nP2qR8xK4wLmY7cJH9fW");
		});

		it("sends null to clear nullable fields", async () => {
			const { fetch, calls } = recordingFetch(200, wireLineItem({ delivery_goal: null }));
			const resource = new LineItemsResource(testConfig(fetch));

			await resource.update("li_5nP2qR8xK4wLmY7cJH9fW", { deliveryGoal: null });

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.delivery_goal).toBeNull();
		});
	});

	describe("delete", () => {
		it("sends DELETE and returns void", async () => {
			const { fetch, calls } = recordingFetch(204);
			const resource = new LineItemsResource(testConfig(fetch));

			const result = await resource.delete("li_5nP2qR8xK4wLmY7cJH9fW");

			expect(result).toBeUndefined();
			expect(calls[0].init.method).toBe("DELETE");
			expect(calls[0].url).toContain("/line-items/li_5nP2qR8xK4wLmY7cJH9fW");
		});
	});
});
