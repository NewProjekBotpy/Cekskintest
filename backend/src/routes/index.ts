import { Router, type IRouter } from "express";
import healthRouter from "./health";
import cekskinRouter from "./cekskin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(cekskinRouter);

export default router;
