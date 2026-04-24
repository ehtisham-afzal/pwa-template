import { wrapPowerSyncWithDrizzle } from "@powersync/drizzle-driver";
import { PowerSyncDatabase } from "@powersync/web";
import { AppSchema, drizzleSchema } from "./schema";

export const powerSyncDb = new PowerSyncDatabase({
	schema: AppSchema,
	database: {
		dbFilename: "powersync.db",
	},
});

export const db = wrapPowerSyncWithDrizzle(powerSyncDb, {
	schema: drizzleSchema,
});
