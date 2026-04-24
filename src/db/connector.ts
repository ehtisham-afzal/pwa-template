import type {
	AbstractPowerSyncDatabase,
	CrudEntry,
	PowerSyncBackendConnector,
	PowerSyncCredentials,
} from "@powersync/web";
import { UpdateType } from "@powersync/web";
import {
	createClient,
	type PostgrestSingleResponse,
	type SupabaseClient,
} from "@supabase/supabase-js";

const FATAL_RESPONSE_CODES = [/^22...$/, /^23...$/, /^42501$/];

export class Connector implements PowerSyncBackendConnector {
	private readonly client: SupabaseClient;
	private readonly powersyncUrl: string;

	constructor() {
		const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
		const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
		const powersyncUrl = import.meta.env.VITE_POWERSYNC_URL;

		if (!supabaseUrl) {
			throw new Error("Missing env var VITE_SUPABASE_URL.");
		}
		if (!supabaseAnonKey) {
			throw new Error("Missing env var VITE_SUPABASE_ANON_KEY.");
		}
		if (!powersyncUrl) {
			throw new Error("Missing env var VITE_POWERSYNC_URL.");
		}

		this.powersyncUrl = powersyncUrl;
		this.client = createClient(supabaseUrl, supabaseAnonKey, {
			auth: {
				persistSession: true,
				autoRefreshToken: true,
				detectSessionInUrl: true,
			},
		});
	}

	async signInAnonymously() {
		const {
			data: { user },
		} = await this.client.auth.getUser();
		if (user?.id) {
			return;
		}

		const { error } = await this.client.auth.signInAnonymously();

		if (error) {
			throw error;
		}
	}

	async fetchCredentials(): Promise<PowerSyncCredentials> {
		const {
			data: { session },
			error,
		} = await this.client.auth.getSession();

		if (error || !session) {
			throw new Error(
				`Could not fetch Supabase credentials: ${error?.message}`
			);
		}

		return {
			endpoint: this.powersyncUrl,
			token: session.access_token,
			expiresAt: session.expires_at
				? new Date(session.expires_at * 1000)
				: undefined,
		};
	}

	async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
		const transaction = await database.getNextCrudTransaction();
		if (!transaction) {
			return;
		}

		let lastOp: CrudEntry | null = null;
		try {
			for (const op of transaction.crud) {
				lastOp = op;
				const table = this.client.from(op.table);
				let result: PostgrestSingleResponse<null>;
				switch (op.op) {
					case UpdateType.PUT:
						result = await table.upsert({ ...op.opData, id: op.id });
						break;
					case UpdateType.PATCH:
						result = await table.update(op.opData ?? {}).eq("id", op.id);
						break;
					case UpdateType.DELETE:
						result = await table.delete().eq("id", op.id);
						break;
					default:
						throw new Error(`Unsupported CRUD operation: ${String(op.op)}`);
				}

				if (result.error) {
					throw result.error;
				}
			}

			await transaction.complete();
		} catch (error: unknown) {
			const code =
				typeof error === "object" && error !== null && "code" in error
					? String((error as { code?: string }).code)
					: "";
			if (FATAL_RESPONSE_CODES.some((regex) => regex.test(code))) {
				console.error(
					"Permanent upload error, discarding transaction:",
					lastOp,
					error
				);
				await transaction.complete();
				return;
			}

			throw error;
		}
	}
}

export const connector = new Connector();
