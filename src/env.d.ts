interface ImportMeta {
	readonly dir: string;
}

declare module "cloudflare:workers" {
	export const env: Record<string, unknown>;
}
