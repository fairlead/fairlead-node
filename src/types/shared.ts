/** Audit trail entry — who did what and when. */
export interface Audit {
	/** Timestamp of the action (UTC, ISO 8601). */
	at: string;
	/** Identifier of the actor who performed the action. */
	by: string;
}

/** Base annotations shared by all entities. */
export interface Annotations {
	created: Audit | null;
	updated: Audit | null;
	[key: string]: unknown;
}

/** Offset pagination metadata returned in list responses. */
export interface Pagination {
	offset: number;
	limit: number;
	totalResults: number | null;
}

/** Standard list response envelope. */
export interface ListResponse<T> {
	data: T[];
	pagination: Pagination;
	meta: Record<string, unknown>;
}

/** Parameters common to all list endpoints. */
export interface ListParams {
	/** Filter/search expression. */
	query?: string;
	/** Sort clauses (e.g. `"name:asc"`). */
	sort?: string;
	/** Number of items to skip. */
	offset?: number;
	/** Maximum items per page (1–100, default 25). */
	limit?: number;
}
