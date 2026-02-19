import type { Annotations, Audit, ListParams, ListResponse } from "./shared.js";

/** Line item-specific annotations. */
export interface LineItemAnnotations extends Annotations {
	created: Audit | null;
	updated: Audit | null;
}

/** Full line item representation (read model). */
export interface LineItem {
	id: string;
	campaignId: string;
	organizationId: string;
	bidderType: string;
	status: "active" | "paused";
	bidStrategy: string;
	bidAmountCents: number;
	targeting: Record<string, unknown>;
	priority: number;
	deliveryGoal: Record<string, unknown> | null;
	tags: string[];
	labels: Record<string, string>;
	annotations: LineItemAnnotations;
}

/** Parameters for creating a line item (includes parent campaign ID). */
export interface LineItemCreateParams {
	/** ID of the parent campaign (required). */
	campaignId: string;
	/** Bid strategy (required). */
	bidStrategy: string;
	/** Bid amount in cents (required). */
	bidAmountCents: number;
	bidderType?: string;
	status?: "active" | "paused";
	targeting?: Record<string, unknown>;
	priority?: number;
	deliveryGoal?: Record<string, unknown>;
	tags?: string[];
	labels?: Record<string, string>;
}

/**
 * Body parameters for creating a line item under a campaign.
 * Used with `campaigns.createLineItem()` where the campaign ID is a separate argument.
 */
export type LineItemCreateBody = Omit<LineItemCreateParams, "campaignId">;

/** Parameters for updating a line item. All fields optional. */
export interface LineItemUpdateParams {
	bidderType?: string | null;
	status?: "active" | "paused" | null;
	bidStrategy?: string | null;
	bidAmountCents?: number | null;
	targeting?: Record<string, unknown> | null;
	priority?: number | null;
	deliveryGoal?: Record<string, unknown> | null;
	tags?: string[] | null;
	labels?: Record<string, string> | null;
}

/** Parameters for listing line items. */
export interface LineItemListParams extends ListParams {}

/** Paginated list of line items. */
export type LineItemListResponse = ListResponse<LineItem>;
