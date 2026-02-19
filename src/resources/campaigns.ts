import type {
	Campaign,
	CampaignCreateParams,
	CampaignListParams,
	CampaignUpdateParams,
	LineItem,
	LineItemCreateBody,
} from "../types/index.js";
import { BaseResource, type Page } from "./base.js";

/**
 * Manage campaigns.
 *
 * @example
 * ```ts
 * const campaign = await client.campaigns.create({ advertiserId: "adv_abc", name: "Summer Sale" });
 * ```
 */
export class CampaignsResource extends BaseResource {
	/**
	 * Retrieve a paginated list of campaigns.
	 *
	 * Returns a `Page` that can be awaited for a single page
	 * or iterated with `for await` for auto-pagination.
	 */
	list(params: CampaignListParams = {}): Page<Campaign> {
		return this._list<Campaign>("/campaigns", params);
	}

	/** Retrieve a single campaign by ID. */
	async get(id: string): Promise<Campaign> {
		return this.request<Campaign>("GET", `/campaigns/${encodeURIComponent(id)}`);
	}

	/** Create a new campaign. */
	async create(params: CampaignCreateParams): Promise<Campaign> {
		return this.request<Campaign>("POST", "/campaigns", { body: params });
	}

	/**
	 * Create a new line item under this campaign.
	 *
	 * Uses the nested endpoint `POST /campaigns/{campaign_id}/line-items`.
	 *
	 * @param campaignId - ID of the parent campaign.
	 * @param params - Line item creation parameters (without `campaignId`).
	 */
	async createLineItem(campaignId: string, params: LineItemCreateBody): Promise<LineItem> {
		return this.request<LineItem>("POST", `/campaigns/${encodeURIComponent(campaignId)}/line-items`, { body: params });
	}

	/** Partially update a campaign. Only provided fields are changed. */
	async update(id: string, params: CampaignUpdateParams): Promise<Campaign> {
		return this.request<Campaign>("PATCH", `/campaigns/${encodeURIComponent(id)}`, { body: params });
	}

	/** Permanently delete a campaign. */
	async delete(id: string): Promise<void> {
		await this.request<void>("DELETE", `/campaigns/${encodeURIComponent(id)}`);
	}
}
