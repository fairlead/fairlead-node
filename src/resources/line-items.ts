import type {
	Ad,
	AdCreateBody,
	LineItem,
	LineItemCreateParams,
	LineItemListParams,
	LineItemUpdateParams,
} from "../types/index.js";
import { BaseResource, type Page } from "./base.js";

/**
 * Manage line items within campaigns.
 *
 * Line items are created under a campaign via the nested endpoint
 * `POST /campaigns/{campaign_id}/line-items`.
 *
 * @example
 * ```ts
 * const lineItem = await client.lineItems.create({
 *   campaignId: "cmp_abc",
 *   bidStrategy: "cpc",
 *   bidAmountCents: 150,
 * });
 * ```
 */
export class LineItemsResource extends BaseResource {
	/**
	 * Retrieve a paginated list of line items.
	 *
	 * Returns a `Page` that can be awaited for a single page
	 * or iterated with `for await` for auto-pagination.
	 */
	list(params: LineItemListParams = {}): Page<LineItem> {
		return this._list<LineItem>("/line-items", params);
	}

	/** Retrieve a single line item by ID. */
	async get(id: string): Promise<LineItem> {
		return this.request<LineItem>("GET", `/line-items/${encodeURIComponent(id)}`);
	}

	/**
	 * Create a new line item under a campaign.
	 *
	 * Uses the nested endpoint `POST /campaigns/{campaign_id}/line-items`.
	 * The `campaignId` is extracted from params and used in the URL path.
	 */
	async create(params: LineItemCreateParams): Promise<LineItem> {
		const { campaignId, ...body } = params;
		return this.request<LineItem>("POST", `/campaigns/${encodeURIComponent(campaignId)}/line-items`, { body });
	}

	/**
	 * Create a new ad under this line item.
	 *
	 * Uses the nested endpoint `POST /line-items/{line_item_id}/ads`.
	 *
	 * @param lineItemId - ID of the parent line item.
	 * @param params - Ad creation parameters (without `lineItemId`).
	 */
	async createAd(lineItemId: string, params: AdCreateBody): Promise<Ad> {
		return this.request<Ad>("POST", `/line-items/${encodeURIComponent(lineItemId)}/ads`, { body: params });
	}

	/** Partially update a line item. Only provided fields are changed. */
	async update(id: string, params: LineItemUpdateParams): Promise<LineItem> {
		return this.request<LineItem>("PATCH", `/line-items/${encodeURIComponent(id)}`, { body: params });
	}

	/** Permanently delete a line item. */
	async delete(id: string): Promise<void> {
		await this.request<void>("DELETE", `/line-items/${encodeURIComponent(id)}`);
	}
}
