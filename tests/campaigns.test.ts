import { describe, expect, it } from "vitest";
import { NotFoundError } from "../src/errors.js";
import { CampaignsResource } from "../src/resources/campaigns.js";
import {
	mockFetch,
	recordingFetch,
	sequentialFetch,
	testConfig,
	wireCampaign,
	wireError,
	wireLineItem,
	wireListResponse,
} from "./helpers.js";

describe("CampaignsResource", () => {
	describe("list", () => {
		it("returns a page of campaigns with camelCase fields", async () => {
			const body = wireListResponse([wireCampaign()]);
			const resource = new CampaignsResource(testConfig(mockFetch(200, body)));

			const result = await resource.list();
			expect(result.data).toHaveLength(1);
			expect(result.data[0].id).toBe("cmp_3kM9pR7xN2wLqY4cJH6fV");
			expect(result.data[0].advertiserId).toBe("adv_8xN4qR2mK7wLpY9cJH5fT");
			expect(result.data[0].organizationId).toBe("org_4K7fR9pLm2nQwXvY8cJH3");
			expect(result.data[0].name).toBe("Summer Sale");
			expect(result.data[0].status).toBe("draft");
			expect(result.data[0].budgetTotalCents).toBe(500000);
			expect(result.data[0].budgetDailyCents).toBe(10000);
			expect(result.data[0].startDate).toBe("2025-06-01");
			expect(result.data[0].endDate).toBe("2025-08-31");
			expect(result.data[0].tags).toEqual(["seasonal"]);
			expect(result.data[0].labels).toEqual({ quarter: "Q3" });
			expect(result.data[0].annotations.created?.at).toBe("2025-01-15T10:00:00Z");
			expect(result.data[0].annotations.updated).toBeNull();
		});

		it("passes query parameters", async () => {
			const body = wireListResponse([]);
			const { fetch, calls } = recordingFetch(200, body);
			const resource = new CampaignsResource(testConfig(fetch));

			await resource.list({ query: "status = active", sort: "name:asc", limit: 10, offset: 5 });

			expect(calls).toHaveLength(1);
			const url = new URL(calls[0].url);
			expect(url.searchParams.get("query")).toBe("status = active");
			expect(url.searchParams.get("sort")).toBe("name:asc");
			expect(url.searchParams.get("limit")).toBe("10");
			expect(url.searchParams.get("offset")).toBe("5");
		});

		it("auto-paginates with for await", async () => {
			const page1 = wireListResponse([wireCampaign({ name: "Camp 1" }), wireCampaign({ name: "Camp 2" })], {
				limit: 2,
				totalResults: 3,
			});
			const page2 = wireListResponse([wireCampaign({ name: "Camp 3" })], {
				offset: 2,
				limit: 2,
				totalResults: 3,
			});
			const { fetch } = sequentialFetch([
				{ status: 200, body: page1 },
				{ status: 200, body: page2 },
			]);
			const resource = new CampaignsResource(testConfig(fetch));

			const names: string[] = [];
			for await (const campaign of resource.list({ limit: 2 })) {
				names.push(campaign.name);
			}
			expect(names).toEqual(["Camp 1", "Camp 2", "Camp 3"]);
		});
	});

	describe("get", () => {
		it("returns a single campaign", async () => {
			const resource = new CampaignsResource(testConfig(mockFetch(200, wireCampaign())));

			const campaign = await resource.get("cmp_3kM9pR7xN2wLqY4cJH6fV");
			expect(campaign.id).toBe("cmp_3kM9pR7xN2wLqY4cJH6fV");
			expect(campaign.name).toBe("Summer Sale");
			expect(campaign.advertiserId).toBe("adv_8xN4qR2mK7wLpY9cJH5fT");
			expect(campaign.budgetTotalCents).toBe(500000);
		});

		it("sends correct URL and method", async () => {
			const { fetch, calls } = recordingFetch(200, wireCampaign());
			const resource = new CampaignsResource(testConfig(fetch));

			await resource.get("cmp_3kM9pR7xN2wLqY4cJH6fV");

			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("GET");
			expect(calls[0].url).toContain("/campaigns/cmp_3kM9pR7xN2wLqY4cJH6fV");
		});

		it("throws NotFoundError on 404", async () => {
			const body = wireError(404, "not_found_error", "Campaign not found");
			const resource = new CampaignsResource(testConfig(mockFetch(404, body)));

			await expect(resource.get("cmp_nonexistent")).rejects.toThrow(NotFoundError);
		});
	});

	describe("create", () => {
		it("sends POST with snake_case body and returns camelCase response", async () => {
			const { fetch, calls } = recordingFetch(201, wireCampaign({ name: "New Campaign", budget_total_cents: 100000 }));
			const resource = new CampaignsResource(testConfig(fetch));

			const campaign = await resource.create({
				advertiserId: "adv_8xN4qR2mK7wLpY9cJH5fT",
				name: "New Campaign",
				budgetTotalCents: 100000,
				startDate: "2025-07-01",
				tags: ["test"],
				labels: { env: "staging" },
			});

			expect(campaign.name).toBe("New Campaign");
			expect(campaign.budgetTotalCents).toBe(100000);
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/campaigns");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.advertiser_id).toBe("adv_8xN4qR2mK7wLpY9cJH5fT");
			expect(sentBody.name).toBe("New Campaign");
			expect(sentBody.budget_total_cents).toBe(100000);
			expect(sentBody.start_date).toBe("2025-07-01");
			expect(sentBody.tags).toEqual(["test"]);
			expect(sentBody.labels).toEqual({ env: "staging" });
		});
	});

	describe("update", () => {
		it("sends PATCH with partial body", async () => {
			const { fetch, calls } = recordingFetch(200, wireCampaign({ name: "Updated Campaign" }));
			const resource = new CampaignsResource(testConfig(fetch));

			const campaign = await resource.update("cmp_3kM9pR7xN2wLqY4cJH6fV", { name: "Updated Campaign" });

			expect(campaign.name).toBe("Updated Campaign");
			expect(calls[0].init.method).toBe("PATCH");
			expect(calls[0].url).toContain("/campaigns/cmp_3kM9pR7xN2wLqY4cJH6fV");
		});

		it("sends null to clear nullable fields", async () => {
			const { fetch, calls } = recordingFetch(200, wireCampaign({ budget_total_cents: null, end_date: null }));
			const resource = new CampaignsResource(testConfig(fetch));

			await resource.update("cmp_3kM9pR7xN2wLqY4cJH6fV", {
				budgetTotalCents: null,
				endDate: null,
			});

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.budget_total_cents).toBeNull();
			expect(sentBody.end_date).toBeNull();
		});
	});

	describe("delete", () => {
		it("sends DELETE and returns void", async () => {
			const { fetch, calls } = recordingFetch(204);
			const resource = new CampaignsResource(testConfig(fetch));

			const result = await resource.delete("cmp_3kM9pR7xN2wLqY4cJH6fV");

			expect(result).toBeUndefined();
			expect(calls[0].init.method).toBe("DELETE");
			expect(calls[0].url).toContain("/campaigns/cmp_3kM9pR7xN2wLqY4cJH6fV");
		});
	});

	describe("createLineItem", () => {
		it("sends POST to nested line-items endpoint with snake_case body", async () => {
			const { fetch, calls } = recordingFetch(201, wireLineItem({ bid_strategy: "cpc", bid_amount_cents: 200 }));
			const resource = new CampaignsResource(testConfig(fetch));

			const li = await resource.createLineItem("cmp_3kM9pR7xN2wLqY4cJH6fV", {
				bidStrategy: "cpc",
				bidAmountCents: 200,
				bidderType: "first_price",
				targeting: { geo: ["US"] },
				priority: 5,
				tags: ["test"],
				labels: { segment: "awareness" },
			});

			expect(li.bidStrategy).toBe("cpc");
			expect(li.bidAmountCents).toBe(200);
			expect(calls).toHaveLength(1);
			expect(calls[0].init.method).toBe("POST");
			expect(calls[0].url).toContain("/campaigns/cmp_3kM9pR7xN2wLqY4cJH6fV/line-items");

			const sentBody = JSON.parse(calls[0].init.body as string);
			expect(sentBody.campaign_id).toBeUndefined();
			expect(sentBody.bid_strategy).toBe("cpc");
			expect(sentBody.bid_amount_cents).toBe(200);
			expect(sentBody.bidder_type).toBe("first_price");
			expect(sentBody.targeting).toEqual({ geo: ["US"] });
			expect(sentBody.priority).toBe(5);
		});
	});
});
