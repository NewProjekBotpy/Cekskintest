import { and, asc, eq, ilike, or } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  db,
  creditPackagesTable,
  skinsTable,
} from "@workspace/db";
import {
  GetLookupStatusResponse,
  ListCreditPackagesResponse,
  ListSkinsQueryParams,
  ListSkinsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/skins", async (req, res): Promise<void> => {
  const parsed = ListSkinsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { search, tag } = parsed.data;
  const conditions = [];

  if (search?.trim()) {
    const query = `%${search.trim()}%`;
    conditions.push(
      or(ilike(skinsTable.heroName, query), ilike(skinsTable.skinName, query)),
    );
  }
  if (tag?.trim()) {
    conditions.push(eq(skinsTable.tag, tag.trim()));
  }

  const skins = await db
    .select()
    .from(skinsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(skinsTable.heroName));

  res.json(ListSkinsResponse.parse(skins));
});

router.get("/credit-packages", async (_req, res): Promise<void> => {
  const packages = await db
    .select()
    .from(creditPackagesTable)
    .orderBy(asc(creditPackagesTable.credits));

  res.json(ListCreditPackagesResponse.parse(packages));
});

router.get("/lookup-status", (_req, res): void => {
  res.json(
    GetLookupStatusResponse.parse({
      available: false,
      message:
        "Layanan cek skin belum terhubung ke provider asli. Game ID belum dikirim atau diperiksa.",
    }),
  );
});

export default router;
