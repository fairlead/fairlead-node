import type { Ad, AdCreateParams, AdListParams, AdUpdateParams } from "../types/index.js";
import { BaseResource, type Page } from "./base.js";

/**
 * Manage ads within line items.
 *
 * Ads are created under a line item via the nested endpoint
 * `POST /line-items/{line_item_id}/ads`.
 *
 * @example
 * ```ts
 * const ad = await client.ads.create({ lineItemId: "li_abc", adType: "native" });
 * ```
 */
export class AdsResource extends BaseResource {
	/**
	 * Retrieve a paginated list of ads.
	 *
	 * Returns a `Page` that can be awaited for a single page
	 * or iterated with `for await` for auto-pagination.
	 */
	list(params: AdListParams = {}): Page<Ad> {
		return this._list<Ad>("/ads", params);
	}

	/** Retrieve a single ad by ID. */
	async get(id: string): Promise<Ad> {
		return this.request<Ad>("GET", `/ads/${encodeURIComponent(id)}`);
	}

	/**
	 * Create a new ad under a line item.
	 *
	 * Uses the nested endpoint `POST /line-items/{line_item_id}/ads`.
	 * The `lineItemId` is extracted from params and used in the URL path.
	 */
	async create(params: AdCreateParams): Promise<Ad> {
		const { lineItemId, ...body } = params;
		return this.request<Ad>("POST", `/line-items/${encodeURIComponent(lineItemId)}/ads`, { body });
	}

	/** Partially update an ad. Only provided fields are changed. */
	async update(id: string, params: AdUpdateParams): Promise<Ad> {
		return this.request<Ad>("PATCH", `/ads/${encodeURIComponent(id)}`, { body: params });
	}

	/** Permanently delete an ad. */
	async delete(id: string): Promise<void> {
		await this.request<void>("DELETE", `/ads/${encodeURIComponent(id)}`);
	}
}
