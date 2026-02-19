export { Mataki } from "./client.js";
export { default } from "./client.js";

export { API_VERSION, SDK_VERSION } from "./version.js";

// Errors
export {
	MatakiError,
	APIError,
	BadRequestError,
	AuthenticationError,
	PermissionDeniedError,
	NotFoundError,
	UnprocessableEntityError,
	InternalServerError,
	ConnectionError,
} from "./errors.js";
export type { ErrorDetail } from "./errors.js";

// Types
export type {
	Audit,
	Annotations,
	Pagination,
	ListResponse,
	ListParams,
	Organization,
	OrganizationAnnotations,
	OrganizationCreateParams,
	OrganizationUpdateParams,
	OrganizationListParams,
	ApiKey,
	ApiKeyAnnotations,
	ApiKeyCreateParams,
	ApiKeyCreateResponse,
	ApiKeyListParams,
	Advertiser,
	AdvertiserAnnotations,
	AdvertiserCreateParams,
	AdvertiserUpdateParams,
	AdvertiserListParams,
	Campaign,
	CampaignAnnotations,
	CampaignCreateParams,
	CampaignUpdateParams,
	CampaignListParams,
	LineItem,
	LineItemAnnotations,
	LineItemCreateParams,
	LineItemCreateBody,
	LineItemUpdateParams,
	LineItemListParams,
	Ad,
	AdAnnotations,
	AdCreateParams,
	AdCreateBody,
	AdUpdateParams,
	AdListParams,
	Placement,
	PlacementAnnotations,
	PlacementCreateParams,
	PlacementUpdateParams,
	PlacementListParams,
} from "./types/index.js";

// Config
export type { ClientConfig } from "./config.js";

// Resources (for advanced usage / typing)
export { Page } from "./resources/base.js";
