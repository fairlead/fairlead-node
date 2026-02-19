import { describe, expect, it } from "vitest";
import { Page } from "../src/resources/base.js";
import type { ListParams, ListResponse } from "../src/types/shared.js";

function makeFetchPage(
	pages: { data: string[]; totalResults: number | null }[],
): (params: ListParams) => Promise<ListResponse<string>> {
	let callIndex = 0;
	return async (params: ListParams): Promise<ListResponse<string>> => {
		const page = pages[callIndex] ?? pages[pages.length - 1];
		callIndex++;
		return {
			data: page.data,
			pagination: {
				offset: params.offset ?? 0,
				limit: params.limit ?? 25,
				totalResults: page.totalResults,
			},
			meta: {},
		};
	};
}

describe("Page as PromiseLike", () => {
	it("resolves to a ListResponse when awaited", async () => {
		const fetchPage = makeFetchPage([{ data: ["a", "b", "c"], totalResults: 3 }]);
		const page = new Page(fetchPage, { limit: 25 });

		const result = await page;
		expect(result.data).toEqual(["a", "b", "c"]);
		expect(result.pagination.offset).toBe(0);
		expect(result.pagination.limit).toBe(25);
		expect(result.pagination.totalResults).toBe(3);
		expect(result.meta).toEqual({});
	});

	it("caches the result on repeated awaits", async () => {
		let callCount = 0;
		const fetchPage = async (params: ListParams): Promise<ListResponse<string>> => {
			callCount++;
			return { data: ["x"], pagination: { offset: params.offset ?? 0, limit: 25, totalResults: 1 }, meta: {} };
		};
		const page = new Page(fetchPage, {});

		await page;
		await page;
		expect(callCount).toBe(1);
	});

	it("supports .then() chaining", async () => {
		const fetchPage = makeFetchPage([{ data: ["a"], totalResults: 1 }]);
		const page = new Page(fetchPage, {});

		const names = await page.then((r) => r.data);
		expect(names).toEqual(["a"]);
	});
});

describe("Page as AsyncIterable", () => {
	it("yields all items from a single page", async () => {
		const fetchPage = makeFetchPage([{ data: ["a", "b"], totalResults: 2 }]);
		const page = new Page(fetchPage, { limit: 25 });

		const items: string[] = [];
		for await (const item of page) {
			items.push(item);
		}
		expect(items).toEqual(["a", "b"]);
	});

	it("auto-paginates across multiple pages", async () => {
		const fetchPage = makeFetchPage([
			{ data: ["a", "b"], totalResults: 5 },
			{ data: ["c", "d"], totalResults: 5 },
			{ data: ["e"], totalResults: 5 },
		]);
		const page = new Page(fetchPage, { limit: 2 });

		const items: string[] = [];
		for await (const item of page) {
			items.push(item);
		}
		expect(items).toEqual(["a", "b", "c", "d", "e"]);
	});

	it("stops when data.length < limit (short page)", async () => {
		const fetchPage = makeFetchPage([
			{ data: ["a", "b"], totalResults: null },
			{ data: ["c"], totalResults: null },
		]);
		const page = new Page(fetchPage, { limit: 2 });

		const items: string[] = [];
		for await (const item of page) {
			items.push(item);
		}
		expect(items).toEqual(["a", "b", "c"]);
	});

	it("stops when offset reaches totalResults", async () => {
		const fetchPage = makeFetchPage([
			{ data: ["a", "b"], totalResults: 4 },
			{ data: ["c", "d"], totalResults: 4 },
		]);
		const page = new Page(fetchPage, { limit: 2 });

		const items: string[] = [];
		for await (const item of page) {
			items.push(item);
		}
		expect(items).toEqual(["a", "b", "c", "d"]);
	});

	it("handles empty results", async () => {
		const fetchPage = makeFetchPage([{ data: [], totalResults: 0 }]);
		const page = new Page(fetchPage, { limit: 25 });

		const items: string[] = [];
		for await (const item of page) {
			items.push(item);
		}
		expect(items).toEqual([]);
	});

	it("respects initial offset", async () => {
		let capturedOffset: number | undefined;
		const fetchPage = async (params: ListParams): Promise<ListResponse<string>> => {
			capturedOffset = params.offset;
			return { data: ["x"], pagination: { offset: params.offset ?? 0, limit: 10, totalResults: 11 }, meta: {} };
		};
		const page = new Page(fetchPage, { limit: 10, offset: 10 });

		const items: string[] = [];
		for await (const item of page) {
			items.push(item);
		}
		expect(capturedOffset).toBe(10);
		expect(items).toEqual(["x"]);
	});
});
