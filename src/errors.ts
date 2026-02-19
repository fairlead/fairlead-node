/** Base error for all SDK errors. */
export class MatakiError extends Error {
	constructor(message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = "MatakiError";
	}
}

/** Error detail from validation failures. */
export interface ErrorDetail {
	field: string | null;
	code: string;
	message: string;
}

/**
 * Error returned by the Mataki API. All HTTP errors with a parseable
 * JSON body become an `APIError` (or a more specific subclass).
 */
export class APIError extends MatakiError {
	/** HTTP status code. */
	readonly statusCode: number;
	/** Machine-readable error category. */
	readonly errorType: string;
	/** Unique request identifier for support reference. */
	readonly requestId: string | null;
	/** Granular sub-errors from validation failures. */
	readonly details: ErrorDetail[] | null;

	constructor(
		statusCode: number,
		errorType: string,
		message: string,
		requestId: string | null,
		details: ErrorDetail[] | null,
	) {
		super(message);
		this.name = "APIError";
		this.statusCode = statusCode;
		this.errorType = errorType;
		this.requestId = requestId;
		this.details = details;
	}
}

/** 400 Bad Request. */
export class BadRequestError extends APIError {
	constructor(errorType: string, message: string, requestId: string | null, details: ErrorDetail[] | null) {
		super(400, errorType, message, requestId, details);
		this.name = "BadRequestError";
	}
}

/** 401 Unauthorized — missing or invalid credentials. */
export class AuthenticationError extends APIError {
	constructor(errorType: string, message: string, requestId: string | null, details: ErrorDetail[] | null) {
		super(401, errorType, message, requestId, details);
		this.name = "AuthenticationError";
	}
}

/** 403 Forbidden — insufficient permissions. */
export class PermissionDeniedError extends APIError {
	constructor(errorType: string, message: string, requestId: string | null, details: ErrorDetail[] | null) {
		super(403, errorType, message, requestId, details);
		this.name = "PermissionDeniedError";
	}
}

/** 404 Not Found. */
export class NotFoundError extends APIError {
	constructor(errorType: string, message: string, requestId: string | null, details: ErrorDetail[] | null) {
		super(404, errorType, message, requestId, details);
		this.name = "NotFoundError";
	}
}

/** 422 Unprocessable Entity — validation failure. */
export class UnprocessableEntityError extends APIError {
	constructor(errorType: string, message: string, requestId: string | null, details: ErrorDetail[] | null) {
		super(422, errorType, message, requestId, details);
		this.name = "UnprocessableEntityError";
	}
}

/** 500 Internal Server Error. */
export class InternalServerError extends APIError {
	constructor(errorType: string, message: string, requestId: string | null, details: ErrorDetail[] | null) {
		super(500, errorType, message, requestId, details);
		this.name = "InternalServerError";
	}
}

/** Network-level error (DNS failure, timeout, connection refused). */
export class ConnectionError extends MatakiError {
	constructor(message: string, options?: ErrorOptions) {
		super(message, options);
		this.name = "ConnectionError";
	}
}

/**
 * Map an HTTP status code to the appropriate APIError subclass.
 * Falls back to the generic `APIError` for unmapped codes.
 */
export function buildApiError(
	statusCode: number,
	errorType: string,
	message: string,
	requestId: string | null,
	details: ErrorDetail[] | null,
): APIError {
	switch (statusCode) {
		case 400:
			return new BadRequestError(errorType, message, requestId, details);
		case 401:
			return new AuthenticationError(errorType, message, requestId, details);
		case 403:
			return new PermissionDeniedError(errorType, message, requestId, details);
		case 404:
			return new NotFoundError(errorType, message, requestId, details);
		case 422:
			return new UnprocessableEntityError(errorType, message, requestId, details);
		case 500:
			return new InternalServerError(errorType, message, requestId, details);
		default:
			return new APIError(statusCode, errorType, message, requestId, details);
	}
}
