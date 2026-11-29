const NULL_BODY_STATUSES = new Set([101, 204, 205, 304]);

export function ensureMutableResponse(response) {
	const body = NULL_BODY_STATUSES.has(response.status) ? null : response.body;
	return new Response(body, {
		status: response.status,
		statusText: response.statusText,
		headers: new Headers(response.headers),
	});
}

export function appendResponseHeader(response, name, value) {
	try {
		response.headers.append(name, value);
		return response;
	} catch {
		const mutable = ensureMutableResponse(response);
		mutable.headers.append(name, value);
		return mutable;
	}
}
