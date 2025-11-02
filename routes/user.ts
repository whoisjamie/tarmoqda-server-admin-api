import { Router } from "express";
import { check, type Auth } from "../middlewares/auth";
import { serverError, success } from "../utils/responder";
import { User } from "../models/Client";

const router = Router();

router.get("/", check, async (req: Auth, res) => {
  try {
    const user = await User.findById(req.user?.id).select("-code");
    success(res, user);
  } catch (error) {
    serverError(res, "error while fetching user", error);
  }
});

export default router;
