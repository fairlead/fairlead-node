import type { Annotations, Audit, ListParams, ListResponse } from "./shared.js";

/** Organization-specific annotations. */
export interface OrganizationAnnotations extends Annotations {
	created: Audit | null;
	updated: Audit | null;
}

/** Full organization representation (read model). */
export interface Organization {
	id: string;
	name: string;
	apiVersion: string | null;
	tags: string[];
	labels: Record<string, string>;
	annotations: OrganizationAnnotations;
}

/** Parameters for creating an organization. */
export interface OrganizationCreateParams {
	/** Display name (required, 1–255 chars). */
	name: string;
	tags?: string[];
	labels?: Record<string, string>;
}

/** Parameters for updating an organization. All fields optional. */
export interface OrganizationUpdateParams {
	name?: string | null;
	tags?: string[] | null;
	labels?: Record<string, string> | null;
}

/** Parameters for listing organizations. */
export interface OrganizationListParams extends ListParams {}

/** Paginated list of organizations. */
export type OrganizationListResponse = ListResponse<Organization>;
