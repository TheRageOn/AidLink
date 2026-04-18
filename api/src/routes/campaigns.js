// Campaign routes - defines API endpoints for campaigns
const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth");
const { campaignUpload } = require("../middleware/upload");
const Campaign = require("../models/Campaign");
const {
  getAllCampaignsController,
  getCampaignByIdController,
  createCampaignController,
  updateCampaignController,
  deleteCampaignController,
  getMyStatsController,
} = require("../controllers/campaignController");

// GET /api/campaigns - Get all campaigns (public)
router.get("/", getAllCampaignsController);

// GET /api/campaigns/public-stats - Get public statistics
router.get("/public-stats", async (req, res) => {
  try {
    const User = require("../models/User");
    const Donation = require("../models/Donation");
    
    // Get basic statistics
    const totalDonors = await User.countDocuments({ role: "donor" });
    const verifiedNGOs = await User.countDocuments({ 
      role: "ngo", 
      isVerified: true 
    });
    const activeCampaigns = await Campaign.countDocuments({ status: "Active" });
    
    // Get total donations amount
    const donations = await Donation.find({ status: "Completed" });
    const totalRaised = donations.reduce((sum, d) => sum + d.amount, 0);
    
    res.json({
      success: true,
      stats: {
        totalDonors,
        verifiedNGOs,
        activeCampaigns,
        totalRaised
      }
    });
  } catch (error) {
    console.error("Get public stats error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching statistics"
    });
  }
});

// GET /api/campaigns/my-stats - Get NGO's statistics
router.get("/my-stats", authenticate, getMyStatsController);

// GET /api/campaigns/:id - Get single campaign
router.get("/:id", getCampaignByIdController);

// POST /api/campaigns - Create campaign (NGO only)
router.post("/", authenticate, campaignUpload.single("image"), createCampaignController);

// PUT /api/campaigns/:id - Update campaign (NGO owner or Admin)
router.put("/:id", authenticate, campaignUpload.single("image"), updateCampaignController);

// DELETE /api/campaigns/:id - Delete campaign
router.delete("/:id", authenticate, deleteCampaignController);

module.exports = router;

