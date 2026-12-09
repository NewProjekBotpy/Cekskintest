import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { accountsTable } from "./accounts";

export const creditTransactionsTable = pgTable(
  "cekskin_credit_transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => accountsTable.userId, { onDelete: "cascade" }),
    kind: text("kind", {
      enum: ["top_up", "lookup", "refund", "adjustment"],
    }).notNull(),
    amountCredits: integer("amount_credits").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("cekskin_credit_transactions_user_created_idx").on(table.userId, table.createdAt)],
);

export type CreditTransaction = typeof creditTransactionsTable.$inferSelect;
