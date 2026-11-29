import { env as cfEnv } from "cloudflare:workers";

export function getRuntimeEnv(key: string): string | undefined {
	try {
		const record = cfEnv as unknown as Record<string, unknown> | undefined;
		const val = record?.[key];
		if (typeof val === "string" && val.length > 0) return val;
	} catch {
		// cloudflare:workers env unavailable outside worker runtime
	}
	const metaVal = (import.meta.env as Record<string, unknown>)[key];
	if (typeof metaVal === "string" && metaVal.length > 0) return metaVal;
	if (
		typeof process !== "undefined" &&
		typeof process.env?.[key] === "string" &&
		process.env[key].length > 0
	) {
		return process.env[key];
	}
	return undefined;
}
