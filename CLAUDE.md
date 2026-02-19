# Mataki Node SDK

Official TypeScript/Node.js client for the Mataki API.

## Package

- **Name**: `@mataki-dev/node`
- **Runtime**: Node.js 18+, also works in Bun/Deno
- **Build**: TypeScript with `tsup` for bundling (ESM + CJS dual output)
- **Package manager**: npm
- **Dependencies**: none (uses native `fetch`)
- **Dev deps**: `vitest`, `tsup`, `typescript`, `@biomejs/biome`, `@types/node`

## Project Structure

```text
src/
  index.ts              # Public barrel — re-exports client (named + default), errors, types, Page
  client.ts             # Mataki class (main entry point, both named and default export)
  config.ts             # ClientConfig interface, ResolvedConfig, resolveConfig()
  errors.ts             # Error hierarchy + buildApiError() factory
  version.ts            # SDK_VERSION and API_VERSION constants
  types/
    index.ts            # Barrel re-export of all types
    shared.ts           # Audit, Annotations, Pagination, ListResponse<T>, ListParams
    organization.ts     # Organization, OrganizationCreateParams, OrganizationUpdateParams
    api-key.ts          # ApiKey, ApiKeyCreateParams, ApiKeyCreateResponse
  resources/
    index.ts            # Barrel re-export
    base.ts             # BaseResource (HTTP core), Page<T> (PromiseLike + AsyncIterable),
                        # toWireFormat/fromWireFormat (snake_case ↔ camelCase)
    organizations.ts    # OrganizationsResource — list, get, create, update, delete
    api-keys.ts         # ApiKeysResource — list, create, delete
tests/
  setup.ts              # Global vitest setup
  helpers.ts            # mockFetch, recordingFetch, sequentialFetch, wire-format factories
  errors.test.ts
  pagination.test.ts
  organizations.test.ts
  api-keys.test.ts
```

## Commands

```bash
npm run build           # Build with tsup (ESM + CJS + .d.ts + .d.cts)
npm run test            # Run tests with vitest
npm run test:watch      # Run tests in watch mode
npm run lint            # Lint with biome check
npm run format          # Format with biome format --write
npm run typecheck       # tsc --noEmit
```

## API Conventions (from OpenAPI spec)

- **Base URL**: `https://api.mataki.dev`
- **Auth**: Bearer token — either a Clerk JWT or a Mataki API key (`mk_live_...` / `mk_test_...`)
- **Versioning**: `Mataki-Version` header, pinned to `API_VERSION` (`2026-02-16`) by default, overridable via `ClientConfig.version`
- **List responses**: `{"data": [...], "pagination": {"offset": N, "limit": N, "total_results": N|null}, "meta": {}}`
- **Error envelope**: `{"error": {"type": "...", "message": "...", "code": N, "details": [...], "request_id": "..."}}`
- **ID format**: Prefixed IDs — `org_` for organizations, `key_` for API keys

## Key Patterns

### Client initialization

```typescript
import Mataki from '@mataki-dev/node';

const client = new Mataki({ apiKey: 'mk_live_...' });
```

Config accepts `apiKey`, `baseUrl`, `timeout`, `version`, and a custom `fetch`
implementation. Falls back to `MATAKI_API_KEY` and `MATAKI_BASE_URL` env vars.

### Resource access (Stripe/Anthropic style)

```typescript
// Organizations — full CRUD
const orgs = await client.organizations.list({ query: 'name ~* %acme%', sort: 'name:asc', limit: 10 });
const org  = await client.organizations.get('org_4K7fR9pLm2nQwXvY8cJH3');
const org  = await client.organizations.create({ name: 'Acme Corp', tags: ['production'] });
const org  = await client.organizations.update('org_4K7fR9pLm2nQwXvY8cJH3', { name: 'Acme Inc' });
await client.organizations.delete('org_4K7fR9pLm2nQwXvY8cJH3');

// API Keys — list, create, delete (no get/update)
const keys = await client.apiKeys.list();
const { apiKey, rawKey } = await client.apiKeys.create({ name: 'CI' });
await client.apiKeys.delete('key_7mN3pR9xK2wLvY8cJH4fQ');
```

### Pagination

`list()` returns a `Page<T>` — both a `PromiseLike<ListResponse<T>>` and
an `AsyncIterable<T>`:

```typescript
// Auto-pagination async iterator
for await (const org of client.organizations.list()) {
  console.log(org.name);
}

// Single page
const page = await client.organizations.list({ limit: 10, offset: 0 });
console.log(page.data);        // Organization[]
console.log(page.pagination);  // { offset, limit, totalResults }
```

Auto-pagination stops when `data.length < limit` or when
`offset + data.length >= totalResults`.

### Error handling

```typescript
import { NotFoundError } from '@mataki-dev/node';

try {
  await client.organizations.get('org_nonexistent');
} catch (err) {
  if (err instanceof NotFoundError) {
    console.log(err.message);     // Human-readable
    console.log(err.statusCode);  // 404
    console.log(err.requestId);   // For support
    console.log(err.errorType);   // "not_found_error"
    console.log(err.details);     // ErrorDetail[] | null
  }
}
```

### Error hierarchy

```
MatakiError (base)
├── APIError (any HTTP error from the API)
│   ├── BadRequestError (400)
│   ├── AuthenticationError (401)
│   ├── PermissionDeniedError (403)
│   ├── NotFoundError (404)
│   ├── UnprocessableEntityError (422)
│   └── InternalServerError (500)
└── ConnectionError (network-level: timeout, DNS, connection refused)
```

`buildApiError()` in `errors.ts` maps status codes to subclasses; unmapped
codes get a generic `APIError`.

### Case transformation

Wire format (snake_case) is transformed to/from SDK types (camelCase)
at the HTTP boundary in `BaseResource.request()`:

- **Outbound** (request body): `toWireFormat()` — camelCase → snake_case
- **Inbound** (response body): `fromWireFormat()` — snake_case → camelCase
- **Query params** are NOT transformed (already lowercase single words)

Key field mappings: `total_results`→`totalResults`, `api_version`→`apiVersion`,
`organization_id`→`organizationId`, `key_prefix`→`keyPrefix`,
`key_suffix`→`keySuffix`, `is_active`→`isActive`, `expires_at`→`expiresAt`,
`last_used`→`lastUsed`, `request_id`→`requestId`, `raw_key`→`rawKey`,
`api_key`→`apiKey`.

## Architecture Notes

- **Injectable `fetch`**: `ClientConfig.fetch` allows injecting a custom
  fetch for testing without global mocks. Tests use `mockFetch()`,
  `recordingFetch()`, and `sequentialFetch()` helpers from `tests/helpers.ts`.
- **Timeout**: Uses `AbortSignal.timeout()` (Node 18+). Network and
  timeout errors are wrapped in `ConnectionError`.
- **No external mocking library**: Tests construct `Response` objects
  directly — no MSW or similar dependency needed.
- **Resource classes extend `BaseResource`**: Subclasses inherit the
  constructor from `BaseResource(config)` — no explicit constructor needed.
- **`biome.json`**: `noThenProperty` rule is disabled because `Page<T>`
  intentionally implements `PromiseLike.then()`.

## Style

- TypeScript strict mode, ES2022 target, bundler moduleResolution
- ESM-first (`"type": "module"`) with CJS compatibility via tsup
- Native `fetch` — zero runtime dependencies
- All methods return typed responses (no `any`)
- Biome for linting and formatting (tabs, 120 line width)
- Vitest for testing (46 tests across 4 test files)
- TSDoc on all public methods and types

## Testing

- Test helpers in `tests/helpers.ts` provide wire-format factories
  (`wireOrganization()`, `wireApiKey()`, `wireError()`, `wireListResponse()`)
  that return snake_case objects matching the API wire format
- Coverage: error hierarchy, pagination termination, all CRUD methods,
  header/query verification, case transformation round-trips

## Reference

- OpenAPI spec: `openapi.json` in repo root
- The spec is the source of truth for all types, endpoints, and error shapes
