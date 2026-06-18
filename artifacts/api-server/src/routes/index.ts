import { Router, type IRouter } from "express";
import healthRouter from "./health";
import hapticRouter from "./haptic";

const router: IRouter = Router();

router.use(healthRouter);
router.use(hapticRouter);

export default router;
