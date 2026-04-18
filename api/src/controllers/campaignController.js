// Campaign controller - handles HTTP requests/responses for campaigns
const {
  getAllCampaigns,
  getCampaignById,
  validateNGOPermissions,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getMyStats,
} = require("../services/campaignService");

// GET /api/campaigns - Get all campaigns (public)
const getAllCampaignsController = async (req, res) => {
  try {
    const { search, category, urgency, status, ngoId, page, limit } = req.query;
    const result = await getAllCampaigns(search, category, urgency, status, ngoId, page, limit);
    
    res.json(result);
  } catch (error) {
    console.error("Get campaigns error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Error fetching campaigns",
    });
  }
};

// GET /api/campaigns/:id - Get single campaign
const getCampaignByIdController = async (req, res) => {
  try {
    const result = await getCampaignById(req.params.id, true);
    
    res.json(result);
  } catch (error) {
    console.error("Get campaign error:", error);
    
    if (error.message === "Campaign not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    if (error.message === "Campaign is not available") {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error fetching campaign",
    });
  }
};

// POST /api/campaigns - Create campaign (NGO only)
const createCampaignController = async (req, res) => {
  try {
    // Validate NGO permissions
    validateNGOPermissions(req.user, true);
    
    const {
      title,
      description,
      fullDescription,
      category,
      location,
      goal,
      urgency,
    } = req.body;

    const result = await createCampaign(req.user._id, {
      title,
      description,
      fullDescription,
      category,
      location,
      goal,
      urgency,
    }, req.file);
    
    res.status(201).json(result);
  } catch (error) {
    console.error("Create campaign error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Error creating campaign",
    });
  }
};

// PUT /api/campaigns/:id - Update campaign (NGO owner or Admin)
const updateCampaignController = async (req, res) => {
  try {
    const result = await updateCampaign(
      req.params.id,
      req.user._id,
      req.user.role,
      req.body,
      req.file
    );
    
    res.json(result);
  } catch (error) {
    console.error("Update campaign error:", error);
    
    if (error.message === "Campaign not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    if (error.message === "Not authorized to modify this campaign") {
      return res.status(403).json({
        success: false,
        message: error.message,
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error updating campaign",
    });
  }
};

// DELETE /api/campaigns/:id - Delete campaign
const deleteCampaignController = async (req, res) => {
  try {
    const result = await deleteCampaign(req.params.id, req.user._id, req.user.role);
    
    res.json(result);
  } catch (error) {
    console.error("Delete campaign error:", error);
    
    if (error.message === "Campaign not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    
    if (error.message === "Not authorized to modify this campaign") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this campaign",
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Error deleting campaign",
    });
  }
};

// GET /api/campaigns/my-stats - Get NGO's statistics
const getMyStatsController = async (req, res) => {
  try {
    const ngoId = req.user._id;
    const result = await getMyStats(ngoId);
    
    res.json(result);
  } catch (error) {
    console.error("Get NGO stats error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Error fetching NGO statistics",
    });
  }
};

module.exports = {
  getAllCampaignsController,
  getCampaignByIdController,
  createCampaignController,
  updateCampaignController,
  deleteCampaignController,
  getMyStatsController,
};
