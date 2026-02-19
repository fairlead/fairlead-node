import type { Annotations, Audit, ListParams, ListResponse } from "./shared.js";

/** Campaign-specific annotations. */
export interface CampaignAnnotations extends Annotations {
	created: Audit | null;
	updated: Audit | null;
}

/** Full campaign representation (read model). */
export interface Campaign {
	id: string;
	advertiserId: string;
	organizationId: string;
	name: string;
	status: "draft" | "active" | "paused" | "completed";
	budgetTotalCents: number | null;
	budgetDailyCents: number | null;
	startDate: string | null;
	endDate: string | null;
	tags: string[];
	labels: Record<string, string>;
	annotations: CampaignAnnotations;
}

/** Parameters for creating a campaign. */
export interface CampaignCreateParams {
	/** ID of the parent advertiser (required). */
	advertiserId: string;
	/** Campaign name (required, 1–255 chars). */
	name: string;
	status?: "draft" | "active" | "paused" | "completed";
	budgetTotalCents?: number;
	budgetDailyCents?: number;
	startDate?: string;
	endDate?: string;
	tags?: string[];
	labels?: Record<string, string>;
}

/** Parameters for updating a campaign. All fields optional. */
export interface CampaignUpdateParams {
	name?: string | null;
	status?: "draft" | "active" | "paused" | "completed" | null;
	budgetTotalCents?: number | null;
	budgetDailyCents?: number | null;
	startDate?: string | null;
	endDate?: string | null;
	tags?: string[] | null;
	labels?: Record<string, string> | null;
}

/** Parameters for listing campaigns. */
export interface CampaignListParams extends ListParams {}

/** Paginated list of campaigns. */
export type CampaignListResponse = ListResponse<Campaign>;
