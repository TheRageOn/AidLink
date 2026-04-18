// Campaign service - handles all campaign business logic
const Campaign = require("../models/Campaign");
const Donation = require("../models/Donation");
const { fileToBase64, cleanupFileAfterConversion } = require("../utils/fileUtil");
const path = require("path");

// Build campaign query based on filters
const buildCampaignQuery = (search, category, urgency, status, ngoId) => {
  const query = {};

  // If ngoId provided, show all campaigns for that NGO
  if (ngoId) {
    query.ngo = ngoId;
  } else {
    // For public/donors, show both Active and Completed campaigns by default
    // Only filter if status is explicitly provided
    if (status) {
      query.status = status;
    }
  }

  if (category) {
    query.category = category;
  }

  if (urgency) {
    query.urgency = urgency;
  }

  return query;
};

// Apply text search filter to campaigns
const applyTextSearch = (campaigns, search) => {
  if (!search) return campaigns;
  
  return campaigns.filter(
    (campaign) =>
      campaign.title.toLowerCase().includes(search.toLowerCase()) ||
      campaign.description.toLowerCase().includes(search.toLowerCase()) ||
      campaign.location.toLowerCase().includes(search.toLowerCase()) ||
      campaign.ngo.organizationName.toLowerCase().includes(search.toLowerCase())
  );
};

// Get all campaigns with filters and pagination
const getAllCampaigns = async (search, category, urgency, status, ngoId, page = 1, limit = 10) => {
  try {
    const query = buildCampaignQuery(search, category, urgency, status, ngoId);
    
    // Count total documents for pagination
    const totalCampaigns = await Campaign.countDocuments(query);
    const totalPages = Math.ceil(totalCampaigns / limit);
    const skip = (page - 1) * limit;

    let campaigns = await Campaign.find(query)
      .populate("ngo", "organizationName email verified")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Apply text search if provided
    if (search) {
      campaigns = applyTextSearch(campaigns, search);
    }

    return {
      success: true,
      campaigns,
      pagination: {
        totalCampaigns,
        totalPages,
        currentPage: parseInt(page),
        limit: parseInt(limit)
      }
    };
  } catch (error) {
    console.error("Get campaigns error:", error);
    throw new Error("Error fetching campaigns");
  }
};

// Get single campaign by ID
const getCampaignById = async (id, isPublic = true) => {
  try {
    const campaign = await Campaign.findById(id).populate(
      "ngo",
      "organizationName email verified"
    );

    if (!campaign) {
      throw new Error("Campaign not found");
    }

    // Allow both Active and Completed campaigns to be viewed by public/donors
    // Only restrict campaigns that are Suspended
    if (isPublic && campaign.status === "Suspended") {
      throw new Error("Campaign is not available");
    }

    return {
      success: true,
      campaign,
    };
  } catch (error) {
    console.error("Get campaign error:", error);
    throw error;
  }
};

// Validate NGO permissions for campaign operations
const validateNGOPermissions = (user, isVerified = true) => {
  if (user.role !== "ngo") {
    throw new Error("Only NGOs can create campaigns");
  }

  if (isVerified && !user.isVerified) {
    throw new Error("Your NGO account must be verified by admin to create campaigns. Please wait for verification.");
  }
};

// Process campaign image upload
const processCampaignImage = async (file) => {
  if (!file) {
    throw new Error("Campaign image is required");
  }

  // Convert uploaded file to base64 and store in database
  const filePath = path.join(__dirname, "..", "uploads", "campaigns", file.filename);
  const base64Image = fileToBase64(filePath);
  
  if (!base64Image) {
    // Clean up uploaded file if conversion fails
    cleanupFileAfterConversion(filePath);
    throw new Error("Error processing campaign image. Please try again.");
  }

  // Delete the temporary file after converting to base64
  cleanupFileAfterConversion(filePath);
  
  return base64Image;
};

// Prepare campaign data
const prepareCampaignData = (userId, campaignData, imageBase64) => {
  return {
    ngo: userId,
    title: campaignData.title,
    description: campaignData.description,
    fullDescription: campaignData.description, // Sync for compatibility
    category: campaignData.category,
    location: campaignData.location,
    goal: parseInt(campaignData.goal),
    urgency: campaignData.urgency || "MEDIUM",
    image: imageBase64, // Store base64 in database
    status: "Active", // Immediately visible to donors
    verified: true,
  };
};

// Create new campaign
const createCampaign = async (userId, campaignData, imageFile) => {
  try {
    // Process image
    const imageBase64 = await processCampaignImage(imageFile);
    
    // Prepare data
    const campaignDataToSave = prepareCampaignData(userId, campaignData, imageBase64);
    
    // Create campaign
    const campaign = new Campaign(campaignDataToSave);
    const savedCampaign = await campaign.save();
    await savedCampaign.populate("ngo", "organizationName email verified");

    return {
      success: true,
      message: "Campaign created successfully! It is now visible to donors.",
      campaign: savedCampaign,
    };
  } catch (error) {
    console.error("Create campaign error:", error);
    throw error;
  }
};

// Check if user can update/delete campaign
const checkCampaignOwnership = async (campaignId, userId, userRole) => {
  const campaign = await Campaign.findById(campaignId);

  if (!campaign) {
    throw new Error("Campaign not found");
  }

  // Check permissions
  if (
    userRole !== "admin" &&
    campaign.ngo.toString() !== userId.toString()
  ) {
    throw new Error("Not authorized to modify this campaign");
  }

  return campaign;
};

// Process campaign image for update
const processCampaignImageUpdate = async (file) => {
  if (!file) return null;

  // Convert uploaded file to base64
  const filePath = path.join(__dirname, "..", "uploads", "campaigns", file.filename);
  const base64Image = fileToBase64(filePath);
  
  if (base64Image) {
    // Delete the temporary file after converting to base64
    cleanupFileAfterConversion(filePath);
    return base64Image;
  }
  
  return null;
};

// Prepare update data
const prepareUpdateData = (updateData, imageBase64) => {
  const data = { ...updateData };
  
  if (imageBase64) {
    data.image = imageBase64; // Store base64 in database
  }

  if (data.goal) {
    data.goal = parseInt(data.goal);
  }

  return data;
};

// Update campaign
const updateCampaign = async (campaignId, userId, userRole, updateData, imageFile) => {
  try {
    // Check ownership
    const campaign = await checkCampaignOwnership(campaignId, userId, userRole);
    
    // Process image if provided
    const imageBase64 = await processCampaignImageUpdate(imageFile);
    
    // Prepare update data
    const dataToUpdate = prepareUpdateData(updateData, imageBase64);
    
    // Update campaign
    const updatedCampaign = await Campaign.findByIdAndUpdate(
      campaignId,
      dataToUpdate,
      { new: true, runValidators: true }
    );

    return {
      success: true,
      message: "Campaign updated successfully",
      campaign: updatedCampaign,
    };
  } catch (error) {
    console.error("Update campaign error:", error);
    throw error;
  }
};

// Delete campaign
const deleteCampaign = async (campaignId, userId, userRole) => {
  try {
    // Check ownership
    await checkCampaignOwnership(campaignId, userId, userRole);
    
    // Check for donations
    const donationExists = await Donation.findOne({ campaign: campaignId, status: "Completed" });
    if (donationExists) {
      throw new Error("This campaign has already received donations and cannot be deleted.");
    }
    
    // Delete campaign
    await Campaign.findByIdAndDelete(campaignId);

    return {
      success: true,
      message: "Campaign deleted successfully",
    };
  } catch (error) {
    console.error("Delete campaign error:", error);
    throw error;
  }
};

// Get NGO statistics
const getMyStats = async (ngoId) => {
  try {
    // Get all campaigns for this NGO
    const campaigns = await Campaign.find({ ngo: ngoId });
    
    // Calculate statistics
    const activeCampaigns = campaigns.filter(c => c.status === "Active").length;
    const totalRaised = campaigns.reduce((sum, c) => sum + (c.raised || 0), 0);
    
    // Get unique donor count for this NGO's campaigns
    const campaignIds = campaigns.map(c => c._id);
    const donations = await Donation.find({ 
      campaign: { $in: campaignIds },
      status: "Completed"
    });
    const uniqueDonors = new Set(donations.map(d => d.donor?.toString())).size;
    
    // Get recent campaigns (last 3)
    const recentCampaigns = campaigns
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 3)
      .map(c => ({
        id: c._id,
        title: c.title,
        image: c.image,
        raised: c.raised || 0,
        goal: c.goal,
        donors: c.donors || 0,
        status: c.status,
        urgency: c.urgency,
        createdAt: c.createdAt
      }));

    return {
      success: true,
      stats: {
        activeCampaigns,
        totalRaised,
        totalDonors: uniqueDonors,
        recentCampaigns
      }
    };
  } catch (error) {
    console.error("Get NGO stats error:", error);
    throw new Error("Error fetching NGO statistics");
  }
};

module.exports = {
  getAllCampaigns,
  getCampaignById,
  validateNGOPermissions,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getMyStats,
};
