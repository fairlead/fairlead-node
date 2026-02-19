import type { Annotations, Audit, ListParams, ListResponse } from "./shared.js";

/** Ad-specific annotations. */
export interface AdAnnotations extends Annotations {
	created: Audit | null;
	updated: Audit | null;
}

/** Full ad representation (read model). */
export interface Ad {
	id: string;
	lineItemId: string;
	organizationId: string;
	adType: "listing_ref" | "native" | "display";
	externalItemId: string | null;
	qualityScore: number | string;
	metadata: Record<string, unknown>;
	status: "active" | "paused";
	tags: string[];
	labels: Record<string, string>;
	annotations: AdAnnotations;
}

/** Parameters for creating an ad (includes parent line item ID). */
export interface AdCreateParams {
	/** ID of the parent line item (required). */
	lineItemId: string;
	/** Ad format type (required). */
	adType: "listing_ref" | "native" | "display";
	externalItemId?: string;
	qualityScore?: number | string;
	metadata?: Record<string, unknown>;
	status?: "active" | "paused";
	tags?: string[];
	labels?: Record<string, string>;
}

/**
 * Body parameters for creating an ad under a line item.
 * Used with `lineItems.createAd()` where the line item ID is a separate argument.
 */
export type AdCreateBody = Omit<AdCreateParams, "lineItemId">;

/** Parameters for updating an ad. All fields optional. */
export interface AdUpdateParams {
	adType?: "listing_ref" | "native" | "display" | null;
	externalItemId?: string | null;
	qualityScore?: number | string | null;
	metadata?: Record<string, unknown> | null;
	status?: "active" | "paused" | null;
	tags?: string[] | null;
	labels?: Record<string, string> | null;
}

/** Parameters for listing ads. */
export interface AdListParams extends ListParams {}

/** Paginated list of ads. */
export type AdListResponse = ListResponse<Ad>;
