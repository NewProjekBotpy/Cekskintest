import { createInsertSchema } from "drizzle-zod";
import { pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const skinsTable = pgTable("cekskin_skins", {
  id: text("id").primaryKey(),
  heroName: text("hero_name").notNull(),
  skinName: text("skin_name").notNull(),
  rarity: text("rarity").notNull(),
  tag: text("tag").notNull(),
  imageUrl: text("image_url").notNull(),
});

export const insertSkinSchema = createInsertSchema(skinsTable);
export type InsertSkin = z.infer<typeof insertSkinSchema>;
export type Skin = typeof skinsTable.$inferSelect;
