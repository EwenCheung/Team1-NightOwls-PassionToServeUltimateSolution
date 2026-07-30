import { Router } from "express";
import * as followsController from "../../controllers/beneficiary/follows.controller.js"

export const router = Router()

router.post("/follow", followsController.followOperator)
router.delete("/unfollow", followsController.unfollowOperator)
router.post("/bulk", followsController.bulkFollow)
