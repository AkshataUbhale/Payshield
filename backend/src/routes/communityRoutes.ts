import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
  createPoll,
  getActivePolls,
  voteOnPoll,
  streamNotifications
} from "../controllers/communityController.js";

const router = express.Router();

router.get("/notifications", streamNotifications); // SSE doesn't use standard auth headers easily in EventSource, so we can leave it public or handle via query token
router.post("/", protect, createPoll);
router.get("/", getActivePolls);
router.post("/:id/vote", protect, voteOnPoll);

export default router;
