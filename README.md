# Mataki Node SDK

[![CI](https://github.com/mataki-dev/mataki-node/actions/workflows/ci.yml/badge.svg)](https://github.com/mataki-dev/mataki-node/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@mataki-dev/node)](https://www.npmjs.com/package/@mataki-dev/node)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

The official TypeScript SDK for the [Mataki API](https://docs.mataki.dev). Zero dependencies, first-class types, and runs everywhere `fetch` is available.

## Installation

```sh
npm install @mataki-dev/node
```

## Quick start

```ts
import Mataki from "@mataki-dev/node";

const client = new Mataki({ apiKey: "mk_live_..." });

const org = await client.organizations.create({
  name: "Acme Corp",
  tags: ["production"],
  labels: { team: "growth" },
});

console.log(org.id); // "org_..."
```

## Configuration

The client accepts these options:

```ts
const client = new Mataki({
  apiKey: "mk_live_...",            // or set MATAKI_API_KEY env var
  baseUrl: "https://api.mataki.dev", // or set MATAKI_BASE_URL env var
  timeout: 60_000,                   // request timeout in ms (default: 60s)
  version: "2026-02-16",            // API version date (default: pinned to SDK release)
  fetch: customFetch,                // custom fetch implementation
});
```

If `apiKey` is omitted, the SDK reads from the `MATAKI_API_KEY` environment variable. If neither is set, the constructor throws immediately.

### Default export

The client supports both named and default imports:

```ts
import Mataki from "@mataki-dev/node";       // default
import { Mataki } from "@mataki-dev/node";   // named
```

## Resources

### Organizations

Full CRUD for managing organizations.

```ts
// List
const page = await client.organizations.list({ limit: 10 });
console.log(page.data);            // Organization[]
console.log(page.pagination);      // { offset, limit, totalResults }

// Get
const org = await client.organizations.get("org_4K7fR9pLm2nQwXvY8cJH3");

// Create
const org = await client.organizations.create({
  name: "Acme Corp",
  tags: ["production"],
  labels: { team: "growth" },
});

// Update (partial)
const org = await client.organizations.update("org_4K7fR9pLm2nQwXvY8cJH3", {
  name: "Acme Inc",
});

// Delete
await client.organizations.delete("org_4K7fR9pLm2nQwXvY8cJH3");
```

### API keys

Create and manage API keys. The raw secret is only returned once, at creation time.

```ts
// List
const page = await client.apiKeys.list();

// Create — rawKey is the one-time secret
const { apiKey, rawKey } = await client.apiKeys.create({
  name: "CI Pipeline",
  role: "member",
  environment: "live",
  expiresAt: "2026-12-31T23:59:59Z",
});
console.log(rawKey); // "mk_live_..." — store this securely

// Delete
await client.apiKeys.delete("key_7mN3pR9xK2wLvY8cJH4fQ");
```

## Pagination

Every `list()` method returns a `Page<T>` that works as both a promise (single page) and an async iterable (auto-pagination).

### Single page

```ts
const page = await client.organizations.list({ limit: 25, offset: 0 });

console.log(page.data);                    // Organization[]
console.log(page.pagination.totalResults); // number | null
```

### Auto-pagination

Iterate through all results automatically. The SDK handles offset advancement and stops when results are exhausted.

```ts
for await (const org of client.organizations.list()) {
  console.log(org.name);
}
```

### Filtering and sorting

List methods accept `query` and `sort` parameters for server-side filtering:

```ts
const page = await client.organizations.list({
  query: "name ~* %acme%",
  sort: "name:asc",
  limit: 10,
});
```

## Error handling

The SDK throws typed errors that you can catch with `instanceof`:

```ts
import { NotFoundError, AuthenticationError } from "@mataki-dev/node";

try {
  await client.organizations.get("org_nonexistent");
} catch (err) {
  if (err instanceof NotFoundError) {
    console.log(err.message);     // Human-readable message
    console.log(err.statusCode);  // 404
    console.log(err.requestId);   // For support — e.g. "req_abc123"
    console.log(err.errorType);   // Machine-readable — e.g. "not_found_error"
    console.log(err.details);     // ErrorDetail[] | null
  }
}
```

### Error types

Every HTTP error from the API is mapped to a specific class:

| Status | Error class                | Meaning                    |
| ------ | -------------------------- | -------------------------- |
| 400    | `BadRequestError`          | Malformed request          |
| 401    | `AuthenticationError`      | Missing or invalid API key |
| 403    | `PermissionDeniedError`    | Insufficient permissions   |
| 404    | `NotFoundError`            | Resource not found         |
| 422    | `UnprocessableEntityError` | Validation failure         |
| 500    | `InternalServerError`      | Server error               |
| Other  | `APIError`                 | Unmapped status code       |

Network-level errors (DNS, timeout, connection refused) throw `ConnectionError`.

All errors extend `MatakiError`, so you can catch everything with a single guard:

```ts
import { MatakiError } from "@mataki-dev/node";

try {
  await client.organizations.list();
} catch (err) {
  if (err instanceof MatakiError) {
    // Any SDK error — API or network
  }
}
```

## Timeouts

Requests time out after 60 seconds by default. Customize globally at construction:

```ts
const client = new Mataki({ timeout: 30_000 }); // 30s
```

The SDK uses `AbortSignal.timeout()` under the hood, and wraps timeout errors in `ConnectionError` for consistent handling.

## API versioning

The SDK pins to the API version it was built against (currently `2026-02-16`). This is sent as the `Mataki-Version` header on every request. You can override it per-client:

```ts
const client = new Mataki({ version: "2026-03-01" });
```

Import the pinned version to use in your own logic:

```ts
import { API_VERSION } from "@mataki-dev/node"; // "2026-02-16"
```

## TypeScript

Every method parameter and return value is fully typed. Types are re-exported from the package root:

```ts
import type {
  Organization,
  OrganizationCreateParams,
  ApiKey,
  ApiKeyCreateResponse,
  ListResponse,
  Page,
  ClientConfig,
} from "@mataki-dev/node";
```

The SDK handles `snake_case` ↔ `camelCase` conversion at the HTTP boundary, so you always work with idiomatic camelCase in TypeScript.

## Requirements

- **Node.js 18+** (uses native `fetch` and `AbortSignal.timeout()`)
- Also works in **Bun** and **Deno**
- Zero runtime dependencies

## Contributing

```sh
git clone https://github.com/mataki-dev/mataki-node.git
cd mataki-node
npm install
```

```sh
npm run lint        # Biome check
npm run typecheck   # tsc --noEmit
npm run test        # Vitest
npm run build       # tsup → dist/
```

Pre-commit runs lint, typecheck, and test:

```sh
make pre-commit
```

## License

[MIT](LICENSE) — Copyright (c) 2026 Mataki, Inc.
