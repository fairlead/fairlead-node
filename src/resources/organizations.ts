import type {
	Organization,
	OrganizationCreateParams,
	OrganizationListParams,
	OrganizationUpdateParams,
} from "../types/index.js";
import { BaseResource, type Page } from "./base.js";

/**
 * Manage organizations.
 *
 * @example
 * ```ts
 * const org = await client.organizations.create({ name: "Acme Corp" });
 * ```
 */
export class OrganizationsResource extends BaseResource {
	/**
	 * Retrieve a paginated list of organizations.
	 *
	 * Returns a `Page` that can be awaited for a single page
	 * or iterated with `for await` for auto-pagination.
	 */
	list(params: OrganizationListParams = {}): Page<Organization> {
		return this._list<Organization>("/organizations", params);
	}

	/** Retrieve a single organization by ID. */
	async get(id: string): Promise<Organization> {
		return this.request<Organization>("GET", `/organizations/${encodeURIComponent(id)}`);
	}

	/** Create a new organization. */
	async create(params: OrganizationCreateParams): Promise<Organization> {
		return this.request<Organization>("POST", "/organizations", { body: params });
	}

	/** Partially update an organization. Only provided fields are changed. */
	async update(id: string, params: OrganizationUpdateParams): Promise<Organization> {
		return this.request<Organization>("PATCH", `/organizations/${encodeURIComponent(id)}`, { body: params });
	}

	/** Permanently delete an organization. */
	async delete(id: string): Promise<void> {
		await this.request<void>("DELETE", `/organizations/${encodeURIComponent(id)}`);
	}
}
