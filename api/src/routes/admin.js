const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Campaign = require("../models/Campaign");
const Donation = require("../models/Donation");
const ImpactPost = require("../models/ImpactPost");
const authenticate = require("../middleware/auth");
const { sendNGOApprovalEmail, sendNGORejectionEmail } = require("../services/emailVerificationService");

// Middleware to check admin role
const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }
  next();
};

// GET /api/admin/pending-ngos - Get pending NGO verifications
router.get("/pending-ngos", authenticate, isAdmin, async (req, res) => {
  try {
    const pendingNGOs = await User.find({
      role: "ngo",
      isVerified: false,
    }).select("-password");

    res.json({
      success: true,
      ngo: pendingNGOs,
    });
  } catch (error) {
    console.error("Get pending NGOs error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching pending NGOs",
    });
  }
});

// POST /api/admin/verify-ngo/:id - Verify/reject NGO with Cascade
router.post("/verify-ngo/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const { approved, reason } = req.body;
    const ngo = await User.findById(req.params.id);

    if (!ngo || ngo.role !== "ngo") {
      return res.status(404).json({
        success: false,
        message: "NGO not found",
      });
    }

    if (approved) {
      ngo.isVerified = true;
      await ngo.save();

      // Send approval email (async)
      sendNGOApprovalEmail(ngo.email, ngo.organizationName).catch(err => {
        console.error("Failed to send NGO approval email:", err);
      });

      res.json({
        success: true,
        message: "NGO verified successfully and approval email sent",
        ngo,
      });
    } else {
      // Send rejection email before deleting (async)
      sendNGORejectionEmail(ngo.email, ngo.organizationName, reason).catch(err => {
        console.error("Failed to send NGO rejection email:", err);
      });

      // First get all campaign IDs before deleting campaigns
      const ngoCampaigns = await Campaign.find({ ngo: req.params.id }).select("_id");
      const campaignIds = ngoCampaigns.map(campaign => campaign._id);
      
      // Delete all donations related to this NGO's campaigns
      await Donation.deleteMany({ campaign: { $in: campaignIds } });
      
      // Delete all campaigns created by this NGO
      await Campaign.deleteMany({ ngo: req.params.id });
      
      // Delete all impact posts created by this NGO
      await ImpactPost.deleteMany({ ngo: req.params.id });
      
      // Finally delete NGO
      await User.findByIdAndDelete(req.params.id);
      res.json({
        success: true,
        message: "NGO rejected and all related campaigns, impact posts, and donations have been removed. Rejection email sent.",
      });
    }
  } catch (error) {
    console.error("Verify NGO error:", error);
    res.status(500).json({
      success: false,
      message: "Error verifying NGO",
    });
  }
});

// GET /api/admin/campaigns - Get all campaigns
router.get("/campaigns", authenticate, isAdmin, async (req, res) => {
  try {
    const campaigns = await Campaign.find()
      .populate("ngo", "organizationName email verified")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      campaigns,
    });
  } catch (error) {
    console.error("Get admin campaigns error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching campaigns",
    });
  }
});

// DELETE /api/admin/campaigns/:id - Delete campaign
router.delete("/campaigns/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found",
      });
    }

    await Campaign.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Campaign deleted successfully",
    });
  } catch (error) {
    console.error("Delete campaign error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting campaign",
    });
  }
});

// POST /api/admin/campaigns/:id/approve - Approve campaign
router.post(
  "/campaigns/:id/approve",
  authenticate,
  isAdmin,
  async (req, res) => {
    try {
      const campaign = await Campaign.findById(req.params.id);

      if (!campaign) {
        return res.status(404).json({
          success: false,
          message: "Campaign not found",
        });
      }

      campaign.status = "Active";
      campaign.verified = true;
      await campaign.save();

      res.json({
        success: true,
        message: "Campaign approved successfully",
        campaign,
      });
    } catch (error) {
      console.error("Approve campaign error:", error);
      res.status(500).json({
        success: false,
        message: "Error approving campaign",
      });
    }
  },
);

// POST /api/admin/campaigns/:id/reject - Reject campaign
router.post(
  "/campaigns/:id/reject",
  authenticate,
  isAdmin,
  async (req, res) => {
    try {
      const campaign = await Campaign.findById(req.params.id);

      if (!campaign) {
        return res.status(404).json({
          success: false,
          message: "Campaign not found",
        });
      }

      campaign.status = "Suspended";
      await campaign.save();

      res.json({
        success: true,
        message: "Campaign rejected",
        campaign,
      });
    } catch (error) {
      console.error("Reject campaign error:", error);
      res.status(500).json({
        success: false,
        message: "Error rejecting campaign",
      });
    }
  },
);

// GET /api/admin/users - Get only Donors and NGOs
router.get("/users", authenticate, isAdmin, async (req, res) => {
  try {
    // FIX: Filter out admins so they don't appear in the list
    const users = await User.find({ role: { $ne: "admin" } })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ success: false, message: "Error fetching users" });
  }
});

// DELETE /api/admin/users/:id - Permanent Delete with Cascade
router.delete("/users/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // If the user is an NGO, delete all related campaigns and impact posts
    if (user.role === "ngo") {
      // First get all campaign IDs before deleting campaigns
      const ngoCampaigns = await Campaign.find({ ngo: req.params.id }).select("_id");
      const campaignIds = ngoCampaigns.map(campaign => campaign._id);
      
      // Delete all donations related to this NGO's campaigns
      await Donation.deleteMany({ campaign: { $in: campaignIds } });
      
      // Delete all campaigns created by this NGO
      await Campaign.deleteMany({ ngo: req.params.id });
      
      // Delete all impact posts created by this NGO
      await ImpactPost.deleteMany({ ngo: req.params.id });
    }

    // Finally delete the user
    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: user.role === "ngo" 
        ? "NGO and all related campaigns, impact posts, and donations have been permanently removed"
        : "User account has been permanently removed",
    });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ success: false, message: "Error deleting user" });
  }
});

// GET /api/admin/impact-posts - Get all impact posts
router.get("/impact-posts", authenticate, isAdmin, async (req, res) => {
  try {
    const impactPosts = await ImpactPost.find()
      .populate("ngo", "organizationName email verified")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      impactPosts,
    });
  } catch (error) {
    console.error("Get admin impact posts error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching impact posts",
    });
  }
});

// DELETE /api/admin/impact-posts/:id - Delete impact post
router.delete("/impact-posts/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const impactPost = await ImpactPost.findById(req.params.id);

    if (!impactPost) {
      return res.status(404).json({
        success: false,
        message: "Impact post not found",
      });
    }

    await ImpactPost.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Impact post deleted successfully",
    });
  } catch (error) {
    console.error("Delete impact post error:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting impact post",
    });
  }
});

// GET /api/admin/analytics - Get platform analytics
router.get("/analytics", authenticate, isAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDonors = await User.countDocuments({ role: "donor" });
    const totalNGOs = await User.countDocuments({ role: "ngo" });
    const verifiedNGOs = await User.countDocuments({
      role: "ngo",
      isVerified: true,
    });
    const pendingVerifications = await User.countDocuments({
      role: "ngo",
      isVerified: false,
    });
    const totalCampaigns = await Campaign.countDocuments();
    const activeCampaigns = await Campaign.countDocuments({ status: "Active" });

    const donations = await Donation.find({ status: "Completed" });
    const totalDonations = donations.reduce((sum, d) => sum + d.amount, 0);

    // Monthly donations for the last 6 months
    const monthlyDonations = await Donation.aggregate([
      {
        $match: {
          status: "Completed",
          createdAt: { $gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          amount: { $sum: "$amount" },
          count: { $sum: 1 }
        }
      },
      { $sort: { "_id": 1 } }
    ]);

    // NGO performance - top NGOs by total raised
    const ngoPerformance = await Campaign.aggregate([
      { $match: { status: "Active" } },
      {
        $group: {
          _id: "$ngo",
          totalRaised: { $sum: "$raised" },
          campaignCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "ngoInfo"
        }
      },
      { $unwind: "$ngoInfo" },
      {
        $project: {
          organizationName: "$ngoInfo.organizationName",
          totalRaised: 1,
          campaignCount: 1
        }
      },
      { $sort: { totalRaised: -1 } },
      { $limit: 10 }
    ]);

    // Campaign categories distribution
    const categoryDistribution = await Campaign.aggregate([
      { $match: { status: "Active" } },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
          totalRaised: { $sum: "$raised" }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Top campaigns
    const topCampaigns = await Campaign.find({ status: "Active" })
      .sort({ raised: -1 })
      .limit(5)
      .select("title raised goal")
      .populate("ngo", "organizationName");

    // Recent activity
    const recentActivity = await Donation.find({ status: "Completed" })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("campaign", "title")
      .populate("donor", "name");

    res.json({
      success: true,
      analytics: {
        totalUsers,
        totalDonors,
        totalNGOs,
        verifiedNGOs,
        pendingVerifications,
        totalCampaigns,
        activeCampaigns,
        totalDonations,
        topCampaigns,
        monthlyDonations: monthlyDonations.map(m => ({
          month: new Date(m._id + "-01").toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          amount: m.amount,
          count: m.count
        })),
        ngoPerformance,
        categoryDistribution,
        recentActivity
      },
    });
  } catch (error) {
    console.error("Get analytics error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching analytics",
    });
  }
});

module.exports = router;
