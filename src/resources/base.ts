import type { ResolvedConfig } from "../config.js";
import { ConnectionError, type ErrorDetail, buildApiError } from "../errors.js";
import type { ListParams, ListResponse } from "../types/shared.js";

// ─── Case Transformation ───────────────────────────────────────────

function camelToSnakeKey(key: string): string {
	return key.replace(/[A-Z]/g, (ch, index) => (index > 0 ? "_" : "") + ch.toLowerCase());
}

function snakeToCamelKey(key: string): string {
	return key.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

function transformKeys(value: unknown, mapper: (key: string) => string): unknown {
	if (value === null || value === undefined || typeof value !== "object") {
		return value;
	}
	if (Array.isArray(value)) {
		return value.map((item) => transformKeys(item, mapper));
	}
	const result: Record<string, unknown> = {};
	for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
		result[mapper(key)] = transformKeys(val, mapper);
	}
	return result;
}

/** Transform an outbound request body from camelCase to snake_case. */
export function toWireFormat<T>(body: T): unknown {
	return transformKeys(body, camelToSnakeKey);
}

/** Transform an inbound response body from snake_case to camelCase. */
export function fromWireFormat<T>(body: unknown): T {
	return transformKeys(body, snakeToCamelKey) as T;
}

// ─── Page (dual Promise + AsyncIterable) ───────────────────────────

/**
 * A page of results that acts as both a `PromiseLike<ListResponse<T>>`
 * and an `AsyncIterable<T>` for auto-pagination.
 *
 * @example
 * ```ts
 * // As a promise (single page):
 * const page = await client.organizations.list({ limit: 10 });
 * console.log(page.data);
 *
 * // As an async iterator (auto-paginate):
 * for await (const org of client.organizations.list()) {
 *   console.log(org.name);
 * }
 * ```
 */
export class Page<T> implements AsyncIterable<T>, PromiseLike<ListResponse<T>> {
	private readonly _fetchPage: (params: ListParams) => Promise<ListResponse<T>>;
	private readonly _params: ListParams;
	private _result: ListResponse<T> | null = null;

	constructor(fetchPage: (params: ListParams) => Promise<ListResponse<T>>, params: ListParams) {
		this._fetchPage = fetchPage;
		this._params = { ...params };
	}

	/** Implement `PromiseLike` so `await page` works. */
	then<TResult1 = ListResponse<T>, TResult2 = never>(
		onfulfilled?: ((value: ListResponse<T>) => TResult1 | PromiseLike<TResult1>) | null,
		onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
	): Promise<TResult1 | TResult2> {
		return this._getResult().then(onfulfilled, onrejected);
	}

	/** Implement `AsyncIterable` for `for await...of` auto-pagination. */
	async *[Symbol.asyncIterator](): AsyncIterator<T> {
		let offset = this._params.offset ?? 0;
		const limit = this._params.limit ?? 25;

		while (true) {
			const page = await this._fetchPage({ ...this._params, offset, limit });

			for (const item of page.data) {
				yield item;
			}

			if (page.data.length < limit) {
				break;
			}

			if (page.pagination.totalResults !== null && offset + page.data.length >= page.pagination.totalResults) {
				break;
			}

			offset += page.data.length;
		}
	}

	private async _getResult(): Promise<ListResponse<T>> {
		if (!this._result) {
			this._result = await this._fetchPage(this._params);
		}
		return this._result;
	}
}

// ─── BaseResource ──────────────────────────────────────────────────

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

interface RequestOptions {
	body?: unknown;
	query?: Record<string, string | number | undefined>;
}

/**
 * Base class for all API resources.
 * Handles fetch, headers, case transformation, error mapping, and timeout.
 */
export abstract class BaseResource {
	protected readonly config: ResolvedConfig;

	constructor(config: ResolvedConfig) {
		this.config = config;
	}

	private _headers(): Record<string, string> {
		return {
			Authorization: `Bearer ${this.config.apiKey}`,
			"Mataki-Version": this.config.version,
			"User-Agent": `mataki-node/${this.config.sdkVersion}`,
			"Content-Type": "application/json",
			Accept: "application/json",
		};
	}

	protected async request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T> {
		const url = new URL(`${this.config.baseUrl}${path}`);

		if (options?.query) {
			for (const [key, value] of Object.entries(options.query)) {
				if (value !== undefined) {
					url.searchParams.set(key, String(value));
				}
			}
		}

		const fetchFn = this.config.fetch;
		let response: Response;

		try {
			response = await fetchFn(url.toString(), {
				method,
				headers: this._headers(),
				body: options?.body !== undefined ? JSON.stringify(toWireFormat(options.body)) : undefined,
				signal: AbortSignal.timeout(this.config.timeout),
			});
		} catch (err) {
			if (err instanceof DOMException && err.name === "AbortError") {
				throw new ConnectionError(`Request timed out after ${this.config.timeout}ms`, { cause: err });
			}
			throw new ConnectionError(err instanceof Error ? err.message : "Network request failed", {
				cause: err instanceof Error ? err : undefined,
			});
		}

		// 204 No Content (delete)
		if (response.status === 204) {
			return undefined as T;
		}

		let rawBody: unknown;
		try {
			rawBody = await response.json();
		} catch {
			throw new ConnectionError(`Failed to parse response body (status ${response.status})`);
		}

		if (!response.ok) {
			const body = fromWireFormat<{
				error?: {
					type?: string;
					message?: string;
					code?: number;
					details?: ErrorDetail[] | null;
					requestId?: string | null;
				};
			}>(rawBody);
			const err = body?.error;
			throw buildApiError(
				response.status,
				err?.type ?? "api_error",
				err?.message ?? `HTTP ${response.status}`,
				err?.requestId ?? null,
				err?.details ?? null,
			);
		}

		return fromWireFormat<T>(rawBody);
	}

	protected _list<T>(path: string, params: ListParams = {}): Page<T> {
		const fetchPage = async (p: ListParams): Promise<ListResponse<T>> => {
			return this.request<ListResponse<T>>("GET", path, {
				query: {
					query: p.query,
					sort: p.sort,
					offset: p.offset,
					limit: p.limit,
				},
			});
		};

		return new Page<T>(fetchPage, params);
	}
}
