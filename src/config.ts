import { API_VERSION, SDK_VERSION } from "./version.js";

/** Configuration options for the Mataki client. */
export interface ClientConfig {
	/**
	 * Mataki API key (`mk_live_...` or `mk_test_...`), or a Clerk JWT.
	 * Falls back to the `MATAKI_API_KEY` environment variable.
	 */
	apiKey?: string;

	/** Base URL. Defaults to `https://api.mataki.dev`. */
	baseUrl?: string;

	/** Request timeout in milliseconds. Defaults to 60_000 (60 s). */
	timeout?: number;

	/**
	 * API version date (`YYYY-MM-DD`).
	 * Sent via the `Mataki-Version` header on every request.
	 * Defaults to the version this SDK was built against (`API_VERSION`).
	 */
	version?: string;

	/** Custom `fetch` implementation. Defaults to the global `fetch`. */
	fetch?: typeof globalThis.fetch;
}

/** Internal resolved configuration (all values guaranteed). */
export interface ResolvedConfig {
	apiKey: string;
	baseUrl: string;
	timeout: number;
	version: string;
	fetch: typeof globalThis.fetch;
	sdkVersion: string;
}

/**
 * Resolve user-supplied config with env var fallbacks.
 * Throws if no API key is available.
 */
export function resolveConfig(config: ClientConfig): ResolvedConfig {
	const apiKey = config.apiKey ?? (typeof process !== "undefined" ? process.env.MATAKI_API_KEY : undefined);
	if (!apiKey) {
		throw new Error(
			"No API key provided. Pass `apiKey` to the Mataki constructor or set the MATAKI_API_KEY environment variable.",
		);
	}

	const baseUrl = config.baseUrl ?? (typeof process !== "undefined" ? process.env.MATAKI_BASE_URL : undefined);

	return {
		apiKey,
		baseUrl: (baseUrl ?? "https://api.mataki.dev").replace(/\/+$/, ""),
		timeout: config.timeout ?? 60_000,
		version: config.version ?? API_VERSION,
		fetch: config.fetch ?? globalThis.fetch,
		sdkVersion: SDK_VERSION,
	};
}
