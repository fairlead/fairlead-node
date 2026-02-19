import type { Annotations, Audit, ListParams, ListResponse } from "./shared.js";

/** API key annotations with last-used tracking. */
export interface ApiKeyAnnotations extends Annotations {
	created: Audit | null;
	updated: Audit | null;
	lastUsed: Audit | null;
}

/** API key read model (never contains the raw secret). */
export interface ApiKey {
	id: string;
	organizationId: string;
	name: string;
	keyPrefix: string;
	keySuffix: string;
	role: "admin" | "member" | "viewer";
	scopes: string[];
	environment: "live" | "test";
	isActive: boolean;
	expiresAt: string | null;
	tags: string[];
	labels: Record<string, string>;
	annotations: ApiKeyAnnotations;
}

/** Parameters for creating an API key. */
export interface ApiKeyCreateParams {
	/** Human-readable name (required, 1–255 chars). */
	name: string;
	role?: "admin" | "member" | "viewer";
	scopes?: string[];
	expiresAt?: string | null;
	environment?: "live" | "test";
	tags?: string[];
	labels?: Record<string, string>;
}

/** Response from creating an API key (includes the one-time raw key). */
export interface ApiKeyCreateResponse {
	apiKey: ApiKey;
	rawKey: string;
}

/** Parameters for listing API keys. */
export interface ApiKeyListParams extends ListParams {}

/** Paginated list of API keys. */
export type ApiKeyListResponse = ListResponse<ApiKey>;
