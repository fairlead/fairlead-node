import type {
	Advertiser,
	AdvertiserCreateParams,
	AdvertiserListParams,
	AdvertiserUpdateParams,
} from "../types/index.js";
import { BaseResource, type Page } from "./base.js";

/**
 * Manage advertisers.
 *
 * @example
 * ```ts
 * const advertiser = await client.advertisers.create({ name: "Acme Ads" });
 * ```
 */
export class AdvertisersResource extends BaseResource {
	/**
	 * Retrieve a paginated list of advertisers.
	 *
	 * Returns a `Page` that can be awaited for a single page
	 * or iterated with `for await` for auto-pagination.
	 */
	list(params: AdvertiserListParams = {}): Page<Advertiser> {
		return this._list<Advertiser>("/advertisers", params);
	}

	/** Retrieve a single advertiser by ID. */
	async get(id: string): Promise<Advertiser> {
		return this.request<Advertiser>("GET", `/advertisers/${encodeURIComponent(id)}`);
	}

	/** Create a new advertiser. */
	async create(params: AdvertiserCreateParams): Promise<Advertiser> {
		return this.request<Advertiser>("POST", "/advertisers", { body: params });
	}

	/** Partially update an advertiser. Only provided fields are changed. */
	async update(id: string, params: AdvertiserUpdateParams): Promise<Advertiser> {
		return this.request<Advertiser>("PATCH", `/advertisers/${encodeURIComponent(id)}`, { body: params });
	}

	/** Permanently delete an advertiser. */
	async delete(id: string): Promise<void> {
		await this.request<void>("DELETE", `/advertisers/${encodeURIComponent(id)}`);
	}
}
