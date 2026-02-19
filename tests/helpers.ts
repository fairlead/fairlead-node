import type { ResolvedConfig } from "../src/config.js";
import { API_VERSION, SDK_VERSION } from "../src/version.js";

/** Build a mock `fetch` that returns a canned response. */
export function mockFetch(status: number, body?: unknown): typeof globalThis.fetch {
	return async (): Promise<Response> => {
		return new Response(body !== undefined ? JSON.stringify(body) : null, {
			status,
			headers: { "Content-Type": "application/json" },
		});
	};
}

/** Create a mock fetch that records calls and returns canned responses. */
export function recordingFetch(
	status: number,
	body?: unknown,
): { fetch: typeof globalThis.fetch; calls: { url: string; init: RequestInit }[] } {
	const calls: { url: string; init: RequestInit }[] = [];
	const fetchFn: typeof globalThis.fetch = async (input, init?) => {
		calls.push({ url: String(input), init: init ?? {} });
		return new Response(body !== undefined ? JSON.stringify(body) : null, {
			status,
			headers: { "Content-Type": "application/json" },
		});
	};
	return { fetch: fetchFn, calls };
}

/**
 * Create a mock fetch that returns different responses for sequential calls.
 * Useful for testing pagination across multiple pages.
 */
export function sequentialFetch(responses: { status: number; body?: unknown }[]): {
	fetch: typeof globalThis.fetch;
	calls: { url: string; init: RequestInit }[];
} {
	const calls: { url: string; init: RequestInit }[] = [];
	let callIndex = 0;
	const fetchFn: typeof globalThis.fetch = async (input, init?) => {
		calls.push({ url: String(input), init: init ?? {} });
		const resp = responses[callIndex] ?? responses[responses.length - 1];
		callIndex++;
		return new Response(resp.body !== undefined ? JSON.stringify(resp.body) : null, {
			status: resp.status,
			headers: { "Content-Type": "application/json" },
		});
	};
	return { fetch: fetchFn, calls };
}

/** Build a ResolvedConfig with the given mock fetch. */
export function testConfig(fetchFn: typeof globalThis.fetch): ResolvedConfig {
	return {
		apiKey: "mk_test_abc123",
		baseUrl: "https://api.mataki.dev",
		timeout: 5_000,
		version: API_VERSION,
		fetch: fetchFn,
		sdkVersion: SDK_VERSION,
	};
}

/** Wire-format organization (snake_case, as returned by the API). */
export function wireOrganization(overrides?: Record<string, unknown>): Record<string, unknown> {
	return {
		id: "org_4K7fR9pLm2nQwXvY8cJH3",
		name: "Acme Corp",
		api_version: null,
		tags: ["production"],
		labels: { team: "growth" },
		annotations: {
			created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
			updated: null,
		},
		...overrides,
	};
}

/** Wire-format API key (snake_case). */
export function wireApiKey(overrides?: Record<string, unknown>): Record<string, unknown> {
	return {
		id: "key_7mN3pR9xK2wLvY8cJH4fQ",
		organization_id: "org_4K7fR9pLm2nQwXvY8cJH3",
		name: "Production Backend",
		key_prefix: "mk_live_",
		key_suffix: "xK2w",
		role: "member",
		scopes: ["api_keys:read", "organizations:read"],
		environment: "live",
		is_active: true,
		expires_at: null,
		tags: [],
		labels: {},
		annotations: {
			created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
			updated: null,
			last_used: null,
		},
		...overrides,
	};
}

/** Wire-format advertiser (snake_case, as returned by the API). */
export function wireAdvertiser(overrides?: Record<string, unknown>): Record<string, unknown> {
	return {
		id: "adv_8xN4qR2mK7wLpY9cJH5fT",
		organization_id: "org_4K7fR9pLm2nQwXvY8cJH3",
		name: "Acme Ads",
		external_id: null,
		status: "active",
		metadata: { tier: "premium" },
		tags: ["retail"],
		labels: { vertical: "ecommerce" },
		annotations: {
			created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
			updated: null,
		},
		...overrides,
	};
}

/** Wire-format campaign (snake_case, as returned by the API). */
export function wireCampaign(overrides?: Record<string, unknown>): Record<string, unknown> {
	return {
		id: "cmp_3kM9pR7xN2wLqY4cJH6fV",
		advertiser_id: "adv_8xN4qR2mK7wLpY9cJH5fT",
		organization_id: "org_4K7fR9pLm2nQwXvY8cJH3",
		name: "Summer Sale",
		status: "draft",
		budget_total_cents: 500000,
		budget_daily_cents: 10000,
		start_date: "2025-06-01",
		end_date: "2025-08-31",
		tags: ["seasonal"],
		labels: { quarter: "Q3" },
		annotations: {
			created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
			updated: null,
		},
		...overrides,
	};
}

/** Wire-format line item (snake_case, as returned by the API). */
export function wireLineItem(overrides?: Record<string, unknown>): Record<string, unknown> {
	return {
		id: "li_5nP2qR8xK4wLmY7cJH9fW",
		campaign_id: "cmp_3kM9pR7xN2wLqY4cJH6fV",
		organization_id: "org_4K7fR9pLm2nQwXvY8cJH3",
		bidder_type: "first_price",
		status: "active",
		bid_strategy: "cpc",
		bid_amount_cents: 150,
		targeting: { geo: ["US", "CA"] },
		priority: 10,
		delivery_goal: null,
		tags: ["high-priority"],
		labels: { segment: "retargeting" },
		annotations: {
			created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
			updated: null,
		},
		...overrides,
	};
}

/** Wire-format ad (snake_case, as returned by the API). */
export function wireAd(overrides?: Record<string, unknown>): Record<string, unknown> {
	return {
		id: "ad_6rQ3sR9xL5wKnY8cJH2fX",
		line_item_id: "li_5nP2qR8xK4wLmY7cJH9fW",
		organization_id: "org_4K7fR9pLm2nQwXvY8cJH3",
		ad_type: "native",
		external_item_id: null,
		quality_score: 0.95,
		metadata: { headline: "Best deals" },
		status: "active",
		tags: ["hero"],
		labels: { creative: "v2" },
		annotations: {
			created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
			updated: null,
		},
		...overrides,
	};
}

/** Wire-format placement (snake_case, as returned by the API). */
export function wirePlacement(overrides?: Record<string, unknown>): Record<string, unknown> {
	return {
		id: "plc_7tR4uR1xM6wJoY9cJH3fZ",
		organization_id: "org_4K7fR9pLm2nQwXvY8cJH3",
		name: "Homepage Hero",
		slug: "homepage-hero",
		ad_format: "sponsored_listing",
		max_ads: 3,
		rules: { min_bid_cents: 100 },
		bidder_config: { timeout_ms: 200 },
		tags: ["premium"],
		labels: { page: "home" },
		annotations: {
			created: { at: "2025-01-15T10:00:00Z", by: "user_abc" },
			updated: null,
		},
		...overrides,
	};
}

/** Wire-format error response (snake_case). */
export function wireError(status: number, type: string, message: string, requestId?: string): Record<string, unknown> {
	return {
		error: {
			type,
			message,
			code: status,
			details: null,
			request_id: requestId ?? "req_test123",
		},
	};
}

/** Wire-format list response wrapper. */
export function wireListResponse(
	data: unknown[],
	opts?: { offset?: number; limit?: number; totalResults?: number | null },
): Record<string, unknown> {
	return {
		data,
		pagination: {
			offset: opts?.offset ?? 0,
			limit: opts?.limit ?? 25,
			total_results: opts?.totalResults ?? data.length,
		},
		meta: {},
	};
}
