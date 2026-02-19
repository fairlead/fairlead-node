import { describe, expect, it } from "vitest";
import {
	APIError,
	AuthenticationError,
	BadRequestError,
	ConnectionError,
	InternalServerError,
	MatakiError,
	NotFoundError,
	PermissionDeniedError,
	UnprocessableEntityError,
	buildApiError,
} from "../src/errors.js";

describe("Error hierarchy", () => {
	it("MatakiError is the base", () => {
		const err = new MatakiError("test");
		expect(err).toBeInstanceOf(Error);
		expect(err).toBeInstanceOf(MatakiError);
		expect(err.name).toBe("MatakiError");
		expect(err.message).toBe("test");
	});

	it("APIError extends MatakiError", () => {
		const err = new APIError(418, "teapot_error", "I'm a teapot", "req_1", null);
		expect(err).toBeInstanceOf(MatakiError);
		expect(err).toBeInstanceOf(APIError);
		expect(err.name).toBe("APIError");
		expect(err.statusCode).toBe(418);
		expect(err.errorType).toBe("teapot_error");
		expect(err.message).toBe("I'm a teapot");
		expect(err.requestId).toBe("req_1");
		expect(err.details).toBeNull();
	});

	it("BadRequestError is a 400 APIError", () => {
		const err = new BadRequestError("invalid_request_error", "bad", null, null);
		expect(err).toBeInstanceOf(APIError);
		expect(err).toBeInstanceOf(MatakiError);
		expect(err.name).toBe("BadRequestError");
		expect(err.statusCode).toBe(400);
	});

	it("AuthenticationError is a 401 APIError", () => {
		const err = new AuthenticationError("authentication_error", "unauthorized", null, null);
		expect(err).toBeInstanceOf(APIError);
		expect(err.name).toBe("AuthenticationError");
		expect(err.statusCode).toBe(401);
	});

	it("PermissionDeniedError is a 403 APIError", () => {
		const err = new PermissionDeniedError("permission_error", "forbidden", null, null);
		expect(err).toBeInstanceOf(APIError);
		expect(err.name).toBe("PermissionDeniedError");
		expect(err.statusCode).toBe(403);
	});

	it("NotFoundError is a 404 APIError", () => {
		const err = new NotFoundError("not_found_error", "not found", "req_2", null);
		expect(err).toBeInstanceOf(APIError);
		expect(err.name).toBe("NotFoundError");
		expect(err.statusCode).toBe(404);
		expect(err.requestId).toBe("req_2");
	});

	it("UnprocessableEntityError is a 422 APIError", () => {
		const err = new UnprocessableEntityError("validation_error", "invalid", null, [
			{ field: "name", code: "required", message: "Name is required" },
		]);
		expect(err).toBeInstanceOf(APIError);
		expect(err.name).toBe("UnprocessableEntityError");
		expect(err.statusCode).toBe(422);
		expect(err.details).toHaveLength(1);
		expect(err.details?.[0].field).toBe("name");
	});

	it("InternalServerError is a 500 APIError", () => {
		const err = new InternalServerError("api_error", "server error", null, null);
		expect(err).toBeInstanceOf(APIError);
		expect(err.name).toBe("InternalServerError");
		expect(err.statusCode).toBe(500);
	});

	it("ConnectionError extends MatakiError but not APIError", () => {
		const err = new ConnectionError("timeout");
		expect(err).toBeInstanceOf(MatakiError);
		expect(err).toBeInstanceOf(Error);
		expect(err).not.toBeInstanceOf(APIError);
		expect(err.name).toBe("ConnectionError");
	});

	it("ConnectionError preserves cause", () => {
		const cause = new TypeError("fetch failed");
		const err = new ConnectionError("network error", { cause });
		expect(err.cause).toBe(cause);
	});
});

describe("buildApiError", () => {
	it("returns BadRequestError for 400", () => {
		const err = buildApiError(400, "invalid_request_error", "bad", null, null);
		expect(err).toBeInstanceOf(BadRequestError);
	});

	it("returns AuthenticationError for 401", () => {
		const err = buildApiError(401, "authentication_error", "unauthorized", null, null);
		expect(err).toBeInstanceOf(AuthenticationError);
	});

	it("returns PermissionDeniedError for 403", () => {
		const err = buildApiError(403, "permission_error", "forbidden", null, null);
		expect(err).toBeInstanceOf(PermissionDeniedError);
	});

	it("returns NotFoundError for 404", () => {
		const err = buildApiError(404, "not_found_error", "not found", "req_1", null);
		expect(err).toBeInstanceOf(NotFoundError);
	});

	it("returns UnprocessableEntityError for 422", () => {
		const err = buildApiError(422, "validation_error", "invalid", null, null);
		expect(err).toBeInstanceOf(UnprocessableEntityError);
	});

	it("returns InternalServerError for 500", () => {
		const err = buildApiError(500, "api_error", "server error", null, null);
		expect(err).toBeInstanceOf(InternalServerError);
	});

	it("returns generic APIError for unmapped status codes", () => {
		const err = buildApiError(429, "rate_limit_error", "too many requests", null, null);
		expect(err).toBeInstanceOf(APIError);
		expect(err).not.toBeInstanceOf(BadRequestError);
		expect(err.statusCode).toBe(429);
	});

	it("passes all fields through", () => {
		const details = [{ field: "email", code: "invalid", message: "Invalid email" }];
		const err = buildApiError(400, "invalid_request_error", "bad request", "req_abc", details);
		expect(err.statusCode).toBe(400);
		expect(err.errorType).toBe("invalid_request_error");
		expect(err.message).toBe("bad request");
		expect(err.requestId).toBe("req_abc");
		expect(err.details).toEqual(details);
	});
});
