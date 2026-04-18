// Impact controller - handles HTTP requests/responses for impact posts
const {
  getAllImpactPosts,
  getNGOImpactPosts,
  getImpactPostById,
  validateNGOPermissions,
  createImpactPost,
  updateImpactPost,
  deleteImpactPost,
  toggleLikeImpactPost,
  addCommentToImpactPost,
  deleteCommentFromImpactPost,
  updateCommentOnImpactPost,
  addReplyToComment,
  deleteReplyFromComment,
  updateReplyOnComment,
} = require("../services/impactService");

// GET /api/impact - Get all impact posts (public for donors)
const getAllImpactPostsController = async (req, res) => {
  try {
    const { search, ngoId } = req.query;
    const result = await getAllImpactPosts(search, ngoId);
    
    res.json(result);
  } catch (error) {
    console.error("Get impact posts error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Error fetching impact posts",
    });
  }
};

// GET /api/impact/my-posts - Get NGO's own impact posts
const getMyImpactPostsController = async (req, res) => {
  try {
    const result = await getNGOImpactPosts(req.user._id);
    
    res.json(result);
  } catch (error) {
    console.error("Get my impact posts error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Error fetching your impact posts",
    });
  }
};

// GET /api/impact/:id - Get single impact post
const getImpactPostByIdController = async (req, res) => {
  try {
    const result = await getImpactPostById(req.params.id);
    
    res.json(result);
  } catch (error) {
    console.error("Get impact post error:", error);
    
    if (error.message === "Impact post not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error fetching impact post",
    });
  }
};

// POST /api/impact - Create impact post (NGO only)
const createImpactPostController = async (req, res) => {
  try {
    // Validate NGO permissions
    validateNGOPermissions(req.user);
    
    const {
      content,
    } = req.body;

    const result = await createImpactPost(req.user._id, {
      content,
    }, req.files);
    
    res.status(201).json(result);
  } catch (error) {
    console.error("Create impact post error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Error creating impact post",
    });
  }
};

// PUT /api/impact/:id - Update impact post (NGO owner or Admin)
const updateImpactPostController = async (req, res) => {
  try {
    const {
      content,
    } = req.body;

    const result = await updateImpactPost(
      req.params.id,
      req.user._id,
      req.user.role,
      {
        content,
      },
      req.files
    );
    
    res.json(result);
  } catch (error) {
    console.error("Update impact post error:", error);
    
    if (error.message === "Impact post not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    if (error.message === "Not authorized to modify this impact post") {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error updating impact post",
    });
  }
};

// DELETE /api/impact/:id - Delete impact post
const deleteImpactPostController = async (req, res) => {
  try {
    const result = await deleteImpactPost(req.params.id, req.user._id, req.user.role);
    
    res.json(result);
  } catch (error) {
    console.error("Delete impact post error:", error);
    
    if (error.message === "Impact post not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    if (error.message === "Not authorized to modify this impact post") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this impact post",
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error deleting impact post",
    });
  }
};

// POST /api/impact/:id/like - Toggle like on impact post
const toggleLikeImpactPostController = async (req, res) => {
  try {
    const result = await toggleLikeImpactPost(req.params.id, req.user._id);
    
    res.json(result);
  } catch (error) {
    console.error("Toggle like error:", error);
    
    if (error.message === "Impact post not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error toggling like",
    });
  }
};

// POST /api/impact/:id/comments - Add comment to impact post
const addCommentToImpactPostController = async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content || content.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Comment content is required",
      });
    }

    const result = await addCommentToImpactPost(req.params.id, req.user._id, content.trim());
    
    res.status(201).json(result);
  } catch (error) {
    console.error("Add comment error:", error);
    
    if (error.message === "Impact post not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error adding comment",
    });
  }
};

// DELETE /api/impact/:postId/comments/:commentId - Delete comment from impact post
const deleteCommentFromImpactPostController = async (req, res) => {
  try {
    const result = await deleteCommentFromImpactPost(
      req.params.postId,
      req.params.commentId,
      req.user._id,
      req.user.role
    );
    
    res.json(result);
  } catch (error) {
    console.error("Delete comment error:", error);
    
    if (error.message === "Impact post not found" || error.message === "Comment not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    if (error.message === "Not authorized to delete this comment") {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error deleting comment",
    });
  }
};

// PUT /api/impact/:postId/comments/:commentId - Update (edit) a comment
const updateCommentOnImpactPostController = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Comment content is required",
      });
    }

    const result = await updateCommentOnImpactPost(
      req.params.postId,
      req.params.commentId,
      req.user._id,
      content.trim()
    );

    res.json(result);
  } catch (error) {
    console.error("Update comment error:", error);

    if (error.message === "Impact post not found" || error.message === "Comment not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    if (error.message === "Not authorized to edit this comment") {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      message: error.message || "Error updating comment",
    });
  }
};

// POST /api/impact/:postId/comments/:commentId/replies - Add reply to a comment
const addReplyToCommentController = async (req, res) => {
  try {
    const { content } = req.body;
    const { postId, commentId } = req.params;

    if (!content || content.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Reply content is required",
      });
    }

    const result = await addReplyToComment(postId, commentId, req.user._id, content.trim());
    res.status(201).json(result);
  } catch (error) {
    console.error("Add reply error:", error);
    if (error.message === "Impact post not found" || error.message === "Comment not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    res.status(500).json({
      success: false,
      message: error.message || "Error adding reply",
    });
  }
};

// DELETE /api/impact/:postId/comments/:commentId/replies/:replyId - Delete reply from a comment
const deleteReplyFromCommentController = async (req, res) => {
  try {
    const { postId, commentId, replyId } = req.params;
    const result = await deleteReplyFromComment(postId, commentId, replyId, req.user._id, req.user.role);
    res.json(result);
  } catch (error) {
    console.error("Delete reply error:", error);
    if (error.message === "Impact post not found" || error.message === "Comment not found" || error.message === "Reply not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === "Not authorized to delete this reply") {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }
    res.status(500).json({
      success: false,
      message: error.message || "Error deleting reply",
    });
  }
};

// PUT /api/impact/:postId/comments/:commentId/replies/:replyId - Update (edit) a reply
const updateReplyOnCommentController = async (req, res) => {
  try {
    const { content } = req.body;
    const { postId, commentId, replyId } = req.params;

    if (!content || content.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Reply content is required",
      });
    }

    const result = await updateReplyOnComment(postId, commentId, replyId, req.user._id, content.trim());
    res.json(result);
  } catch (error) {
    console.error("Update reply error:", error);
    if (error.message === "Impact post not found" || error.message === "Comment not found" || error.message === "Reply not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === "Not authorized to edit this reply") {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }
    res.status(500).json({
      success: false,
      message: error.message || "Error updating reply",
    });
  }
};

module.exports = {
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
};
