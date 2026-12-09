import { asc } from "drizzle-orm";
import { catalogSkins } from "../data/catalog";
import { Router, type IRouter } from "express";
import {
  db,
  creditPackagesTable,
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
  const query = search?.trim().toLocaleLowerCase("id");
  const selectedTag = tag?.trim().toLocaleLowerCase("id");

  const skins = catalogSkins.filter((skin) => {
    const matchesSearch = !query ||
      `${skin.heroName} ${skin.skinName}`.toLocaleLowerCase("id").includes(query);
    const matchesTag = !selectedTag ||
      skin.tag.toLocaleLowerCase("id") === selectedTag;
    return matchesSearch && matchesTag;
  });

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
