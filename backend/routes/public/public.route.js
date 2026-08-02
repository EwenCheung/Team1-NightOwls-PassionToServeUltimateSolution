import { Router } from "express";
import * as blogsModel from "../../models/public/blogs.model.js";

// Unauthenticated route tree. Mounted in index.js BEFORE the requireAuth
// trees, and deliberately kept tiny: anything added here is readable by
// anyone on the internet, so it should be obvious at a glance what that is.
export const router = Router();

router.get("/blogs", async (req, res) => {
  try {
    const result = await blogsModel.listPublished(req.query.page, req.query.numPerPage);
    return res.status(200).json(result);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

router.get("/blogs/:id", async (req, res) => {
  try {
    const blog = await blogsModel.getPublishedById(req.params.id);
    // 404 for a draft as well as a missing id. Returning 403 for a draft
    // would confirm it exists to anyone walking the id space.
    if (!blog) return res.status(404).json({ error: "Not found" });
    return res.status(200).json({ blog });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});
