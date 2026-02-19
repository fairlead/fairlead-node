import { type ClientConfig, type ResolvedConfig, resolveConfig } from "./config.js";
import { AdsResource } from "./resources/ads.js";
import { AdvertisersResource } from "./resources/advertisers.js";
import { ApiKeysResource } from "./resources/api-keys.js";
import { CampaignsResource } from "./resources/campaigns.js";
import { LineItemsResource } from "./resources/line-items.js";
import { OrganizationsResource } from "./resources/organizations.js";
import { PlacementsResource } from "./resources/placements.js";

/**
 * Mataki API client.
 *
 * @example
 * ```ts
 * import Mataki from "@mataki-dev/node";
 *
 * const client = new Mataki({ apiKey: "mk_live_..." });
 * const orgs = await client.organizations.list();
 * ```
 */
export class Mataki {
	/** Manage organizations. */
	readonly organizations: OrganizationsResource;

	/** Create and manage API keys. */
	readonly apiKeys: ApiKeysResource;

	/** Manage advertisers. */
	readonly advertisers: AdvertisersResource;

	/** Manage campaigns. */
	readonly campaigns: CampaignsResource;

	/** Manage line items within campaigns. */
	readonly lineItems: LineItemsResource;

	/** Manage ads within line items. */
	readonly ads: AdsResource;

	/** Manage ad placements. */
	readonly placements: PlacementsResource;

	private readonly _config: ResolvedConfig;

	constructor(config: ClientConfig = {}) {
		this._config = resolveConfig(config);
		this.organizations = new OrganizationsResource(this._config);
		this.apiKeys = new ApiKeysResource(this._config);
		this.advertisers = new AdvertisersResource(this._config);
		this.campaigns = new CampaignsResource(this._config);
		this.lineItems = new LineItemsResource(this._config);
		this.ads = new AdsResource(this._config);
		this.placements = new PlacementsResource(this._config);
	}
}

export default Mataki;
