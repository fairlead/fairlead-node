import type { Placement, PlacementCreateParams, PlacementListParams, PlacementUpdateParams } from "../types/index.js";
import { BaseResource, type Page } from "./base.js";

/**
 * Manage ad placements.
 *
 * @example
 * ```ts
 * const placement = await client.placements.create({
 *   name: "Homepage Hero",
 *   slug: "homepage-hero",
 *   adFormat: "sponsored_listing",
 * });
 * ```
 */
export class PlacementsResource extends BaseResource {
	/**
	 * Retrieve a paginated list of placements.
	 *
	 * Returns a `Page` that can be awaited for a single page
	 * or iterated with `for await` for auto-pagination.
	 */
	list(params: PlacementListParams = {}): Page<Placement> {
		return this._list<Placement>("/placements", params);
	}

	/** Retrieve a single placement by ID. */
	async get(id: string): Promise<Placement> {
		return this.request<Placement>("GET", `/placements/${encodeURIComponent(id)}`);
	}

	/** Create a new placement. */
	async create(params: PlacementCreateParams): Promise<Placement> {
		return this.request<Placement>("POST", "/placements", { body: params });
	}

	/** Partially update a placement. Only provided fields are changed. */
	async update(id: string, params: PlacementUpdateParams): Promise<Placement> {
		return this.request<Placement>("PATCH", `/placements/${encodeURIComponent(id)}`, { body: params });
	}

	/** Permanently delete a placement. */
	async delete(id: string): Promise<void> {
		await this.request<void>("DELETE", `/placements/${encodeURIComponent(id)}`);
	}
}
