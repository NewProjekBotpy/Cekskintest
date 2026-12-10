import { createInsertSchema } from "drizzle-zod";
import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const creditPackagesTable = pgTable("cekskin_credit_packages", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  credits: integer("credits").notNull(),
  priceIdr: integer("price_idr").notNull(),
  pricePerCreditIdr: integer("price_per_credit_idr").notNull(),
  featured: boolean("featured").notNull().default(false),
});

export const insertCreditPackageSchema = createInsertSchema(creditPackagesTable);
export type InsertCreditPackage = z.infer<typeof insertCreditPackageSchema>;
export type CreditPackage = typeof creditPackagesTable.$inferSelect;
