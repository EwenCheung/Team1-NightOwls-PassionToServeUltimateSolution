import { Router } from "express";
import * as blogController from "../../controllers/operator/eventBlog.controller.js";

export const router = Router();

// Event-scoped: the photos and the one recap belonging to an event.
router.get("/events/:eventId/photos", blogController.getPhotos);
router.get("/events/:eventId/blog", blogController.getBlog);
router.post("/events/:eventId/blog/generate", blogController.generate);

// Blog-scoped: editing and publishing an existing draft.
router.patch("/blogs/:blogId", blogController.update);
router.patch("/blogs/:blogId/publish", blogController.publish);
router.patch("/blogs/:blogId/unpublish", blogController.unpublish);

// Photo-scoped: drop or restore a photo without deleting the upload.
router.patch("/photos/:photoId/exclude", blogController.excludePhoto);
