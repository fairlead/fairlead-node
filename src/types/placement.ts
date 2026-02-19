import type { Annotations, Audit, ListParams, ListResponse } from "./shared.js";

/** Placement-specific annotations. */
export interface PlacementAnnotations extends Annotations {
	created: Audit | null;
	updated: Audit | null;
}

/** Full placement representation (read model). */
export interface Placement {
	id: string;
	organizationId: string;
	name: string;
	slug: string;
	adFormat: "sponsored_listing" | "native";
	maxAds: number;
	rules: Record<string, unknown>;
	bidderConfig: Record<string, unknown>;
	tags: string[];
	labels: Record<string, string>;
	annotations: PlacementAnnotations;
}

/** Parameters for creating a placement. */
export interface PlacementCreateParams {
	/** Display name (required). */
	name: string;
	/** URL-safe slug (required). */
	slug: string;
	/** Ad format (required). */
	adFormat: "sponsored_listing" | "native";
	maxAds?: number;
	rules?: Record<string, unknown>;
	bidderConfig?: Record<string, unknown>;
	tags?: string[];
	labels?: Record<string, string>;
}

/** Parameters for updating a placement. All fields optional. */
export interface PlacementUpdateParams {
	name?: string | null;
	slug?: string | null;
	adFormat?: "sponsored_listing" | "native" | null;
	maxAds?: number | null;
	rules?: Record<string, unknown> | null;
	bidderConfig?: Record<string, unknown> | null;
	tags?: string[] | null;
	labels?: Record<string, string> | null;
}

/** Parameters for listing placements. */
export interface PlacementListParams extends ListParams {}

/** Paginated list of placements. */
export type PlacementListResponse = ListResponse<Placement>;
