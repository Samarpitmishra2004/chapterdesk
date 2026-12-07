import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const lessons = sqliteTable(
  "lessons",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    title: text("title").notNull(),
    track: text("track").notNull(),
    topic: text("topic").notNull(),
    source: text("source").notNull(),
    draft: text("draft"),
    published: text("published"),
    share: text("share").unique(),
    version: integer("version").notNull().default(1),
    updated: integer("updated").notNull(),
  },
  (table) => [index("owner_updated").on(table.owner, table.updated)],
);

export const usage = sqliteTable("generation_usage", {
  bucket: text("bucket").primaryKey(),
  requests: integer("requests").notNull(),
});
