import { DrizzleAppSchema } from "@powersync/drizzle-driver";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const todos = sqliteTable("todos", {
	id: text("id").primaryKey().notNull(),
	created_at: text("created_at"),
	updated_at: text("updated_at"),
	name: text("name"),
	is_completed: integer("is_completed").notNull().default(0),
});

export const lists = sqliteTable("lists", {
	id: text("id").primaryKey().notNull(),
	created_at: text("created_at"),
	updated_at: text("updated_at"),
	archived: integer("archived").notNull().default(0),
});

export const drizzleSchema = {
	todos,
	lists,
};

export const AppSchema = new DrizzleAppSchema(drizzleSchema);
