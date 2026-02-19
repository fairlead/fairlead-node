import type { Annotations, Audit, ListParams, ListResponse } from "./shared.js";

/** Advertiser-specific annotations. */
export interface AdvertiserAnnotations extends Annotations {
	created: Audit | null;
	updated: Audit | null;
}

/** Full advertiser representation (read model). */
export interface Advertiser {
	id: string;
	organizationId: string;
	name: string;
	externalId: string | null;
	status: "active" | "paused";
	metadata: Record<string, unknown>;
	tags: string[];
	labels: Record<string, string>;
	annotations: AdvertiserAnnotations;
}

/** Parameters for creating an advertiser. */
export interface AdvertiserCreateParams {
	/** Display name (required, 1–255 chars). */
	name: string;
	externalId?: string;
	status?: "active" | "paused";
	metadata?: Record<string, unknown>;
	tags?: string[];
	labels?: Record<string, string>;
}

/** Parameters for updating an advertiser. All fields optional. */
export interface AdvertiserUpdateParams {
	name?: string | null;
	externalId?: string | null;
	status?: "active" | "paused" | null;
	metadata?: Record<string, unknown> | null;
	tags?: string[] | null;
	labels?: Record<string, string> | null;
}

/** Parameters for listing advertisers. */
export interface AdvertiserListParams extends ListParams {}

/** Paginated list of advertisers. */
export type AdvertiserListResponse = ListResponse<Advertiser>;
