import type { ApiKey, ApiKeyCreateParams, ApiKeyCreateResponse, ApiKeyListParams } from "../types/index.js";
import { BaseResource, type Page } from "./base.js";

/**
 * Create and manage API keys for programmatic access.
 *
 * @example
 * ```ts
 * const { apiKey, rawKey } = await client.apiKeys.create({ name: "CI" });
 * ```
 */
export class ApiKeysResource extends BaseResource {
	/**
	 * Retrieve a paginated list of API keys.
	 *
	 * Returns a `Page` that can be awaited for a single page
	 * or iterated with `for await` for auto-pagination.
	 */
	list(params: ApiKeyListParams = {}): Page<ApiKey> {
		return this._list<ApiKey>("/api-keys", params);
	}

	/**
	 * Create a new API key.
	 * The `rawKey` is returned once and cannot be retrieved again.
	 */
	async create(params: ApiKeyCreateParams): Promise<ApiKeyCreateResponse> {
		return this.request<ApiKeyCreateResponse>("POST", "/api-keys", { body: params });
	}

	/** Permanently delete an API key. */
	async delete(id: string): Promise<void> {
		await this.request<void>("DELETE", `/api-keys/${encodeURIComponent(id)}`);
	}
}
