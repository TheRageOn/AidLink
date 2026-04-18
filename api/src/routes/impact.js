// Impact routes - defines API endpoints for impact posts
const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth");
const { impactUpload } = require("../middleware/upload");
const {
  getAllImpactPostsController,
  getMyImpactPostsController,
  getImpactPostByIdController,
  createImpactPostController,
  updateImpactPostController,
  deleteImpactPostController,
  toggleLikeImpactPostController,
  addCommentToImpactPostController,
  deleteCommentFromImpactPostController,
  updateCommentOnImpactPostController,
  addReplyToCommentController,
  deleteReplyFromCommentController,
  updateReplyOnCommentController,
} = require("../controllers/impactController");

// GET /api/impact - Get all impact posts (public for donors)
router.get("/", getAllImpactPostsController);

// GET /api/impact/my-posts - Get NGO's own impact posts (NGO only)
router.get("/my-posts", authenticate, getMyImpactPostsController);

// GET /api/impact/:id - Get single impact post
router.get("/:id", getImpactPostByIdController);

// POST /api/impact - Create impact post (NGO only)
router.post("/", authenticate, impactUpload.array("images", 5), createImpactPostController);

// PUT /api/impact/:id - Update impact post (NGO owner or Admin) - Content only
router.put("/:id", authenticate, updateImpactPostController);

// DELETE /api/impact/:id - Delete impact post
router.delete("/:id", authenticate, deleteImpactPostController);

// POST /api/impact/:id/like - Toggle like on impact post
router.post("/:id/like", authenticate, toggleLikeImpactPostController);

// POST /api/impact/:id/comments - Add comment to impact post
router.post("/:id/comments", authenticate, addCommentToImpactPostController);

// PUT /api/impact/:postId/comments/:commentId - Edit a comment
router.put("/:postId/comments/:commentId", authenticate, updateCommentOnImpactPostController);

// DELETE /api/impact/:postId/comments/:commentId - Delete comment from impact post
router.delete("/:postId/comments/:commentId", authenticate, deleteCommentFromImpactPostController);

// POST /api/impact/:postId/comments/:commentId/replies - Add reply to a comment
router.post("/:postId/comments/:commentId/replies", authenticate, addReplyToCommentController);

// DELETE /api/impact/:postId/comments/:commentId/replies/:replyId - Delete reply from a comment
router.delete("/:postId/comments/:commentId/replies/:replyId", authenticate, deleteReplyFromCommentController);

// PUT /api/impact/:postId/comments/:commentId/replies/:replyId - Update (edit) a reply
router.put("/:postId/comments/:commentId/replies/:replyId", authenticate, updateReplyOnCommentController);

module.exports = router;
