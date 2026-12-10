import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";

export const accountsTable = pgTable("cekskin_accounts", {
  userId: text("user_id").primaryKey(),
  balanceCredits: integer("balance_credits").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Account = typeof accountsTable.$inferSelect;
