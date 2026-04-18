const axios = require("axios");
const Campaign = require("../models/Campaign");
const Donation = require("../models/Donation");
const { createDonationNotification } = require("./notificationService");
const { fileToBase64, cleanupFileAfterConversion } = require("../utils/fileUtil");
const path = require("path");

class KhaltiService {
  /**
   * Initiate Khalti payment
   */
  static async initiatePayment(campaignId, amount, user) {
    // Validate campaign exists and check goal status
    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return {
        success: false,
        message: "Campaign not found"
      };
    }

    // Check if campaign is already completed
    if (campaign.status === 'Completed') {
      return {
        success: false,
        message: "This campaign has already reached its funding goal and is no longer accepting donations."
      };
    }

    // Check if campaign is active
    if (campaign.status !== 'Active') {
      return {
        success: false,
        message: "This campaign is not currently accepting donations."
      };
    }

    // Check if this donation would exceed goal
    if (campaign.raised + amount > campaign.goal) {
      const remainingAmount = campaign.goal - campaign.raised;
      return {
        success: false,
        message: `This campaign only needs NPR ${remainingAmount} more to reach its goal. Please reduce your donation amount.`
      };
    }

    // Generate unique transaction ID with campaign ID included
    const transactionId = `AIDLINK_${campaignId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Store donor info temporarily for verification (clean approach)
    // In production, use Redis or database. For now, use memory with TTL
    const donorInfo = {
      name: user.name,
      email: user.email,
      userId: user._id
    };
    
    // Simple in-memory storage (replace with Redis in production)
    if (!global.tempDonorStorage) {
      global.tempDonorStorage = new Map();
    }
    global.tempDonorStorage.set(transactionId, donorInfo);
    
    // Set TTL to clean up old entries (5 minutes)
    setTimeout(() => {
      global.tempDonorStorage.delete(transactionId);
    }, 5 * 60 * 1000);

    // Khalti payment configuration
    const khaltiConfig = {
      return_url: `http://localhost:3000/donor/campaigns/${campaignId}/payment?transaction_id=${transactionId}`,
      website_url: `http://localhost:3000/donor/campaigns/${campaignId}`,
      amount: amount * 100, // Convert to paisa
      purchase_order_id: transactionId,
      purchase_order_name: `Donation for campaign ${campaignId}`,
      customer_info: {
        name: user.name,
        email: user.email,
        phone: user.phone || ""
      }
    };

    // Initiate Khalti payment
    const khaltiResponse = await axios.post(
      `${process.env.KHALTI_BASE_URL}epayment/initiate/`,
      khaltiConfig,
      {
        headers: {
          'Authorization': `Key ${process.env.KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (khaltiResponse.status === 200 && khaltiResponse.data.pidx) {
      let paymentUrl = khaltiResponse.data.payment_url;
      
      // Force test-pay domain if in test mode but Khalti returns production domain
      if (process.env.KHALTI_MODE === 'test' && paymentUrl.includes('pay.khalti.com') && !paymentUrl.includes('test-pay')) {
        paymentUrl = paymentUrl.replace('pay.khalti.com', 'test-pay.khalti.com');
      }

      return {
        success: true,
        data: {
          payment_url: paymentUrl,
          transaction_id: transactionId,
          pidx: khaltiResponse.data.pidx
        }
      };
    } else {
      return {
        success: false,
        message: khaltiResponse.data.message || "Payment initiation failed"
      };
    }
  }

  /**
   * Verify Khalti payment and create donation
   */
  static async verifyPayment(transactionId, pidx, user = null) {
    // Verify payment with Khalti API
    const verificationResponse = await axios.post(
      `${process.env.KHALTI_BASE_URL}epayment/lookup/`,
      { pidx },
      {
        headers: {
          'Authorization': `Key ${process.env.KHALTI_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const paymentData = verificationResponse.data;

    if (paymentData.status !== 'Completed') {
      throw new Error(`Payment not completed. Status: ${paymentData.status}`);
    }

    // Extract campaign ID from transaction ID: AIDLINK_campaignId_timestamp_random
    const parts = transactionId.split('_');
    const campaignId = parts.length >= 2 ? parts[1] : null;

    // Get donor info from temporary storage
    let donorName = 'Anonymous';
    let donorEmail = 'anonymous@example.com';
    let donorId = null;
    
    if (global.tempDonorStorage && global.tempDonorStorage.has(transactionId)) {
      const storedDonorInfo = global.tempDonorStorage.get(transactionId);
      donorName = storedDonorInfo.name || 'Anonymous';
      donorEmail = storedDonorInfo.email || 'anonymous@example.com';
      donorId = storedDonorInfo.userId || null;
      
      // Clean up storage after use
      global.tempDonorStorage.delete(transactionId);
    }

    // If user is authenticated, use their info instead
    if (user) {
      donorName = user.name;
      donorEmail = user.email;
      donorId = user._id;
    }

    if (!campaignId) {
      throw new Error("Invalid transaction ID format");
    }

    // Verify campaign exists and check goal status
    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      throw new Error("Campaign not found");
    }

    // Check if campaign is already completed
    if (campaign.status === 'Completed') {
      throw new Error("This campaign has already reached its funding goal and is no longer accepting donations.");
    }

    // Check if campaign is active
    if (campaign.status !== 'Active') {
      throw new Error("This campaign is not currently accepting donations.");
    }

    // Get donation amount
    const donationAmount = paymentData.total_amount / 100; // Convert back to NPR

    // Check if this donation would exceed the goal
    if (campaign.raised + donationAmount > campaign.goal) {
      const remainingAmount = campaign.goal - campaign.raised;
      throw new Error(`This campaign only needs NPR ${remainingAmount} more to reach its goal. Please reduce your donation amount.`);
    }

    // Create donation record
    const donation = new Donation({
      donor: donorId,
      campaign: campaignId,
      amount: donationAmount,
      paymentMethod: 'khalti',
      paymentId: paymentData.pidx,
      status: 'Completed',
      donorName,
      donorEmail
    });

    // Save donation
    await donation.save();

    // Check if this donor has already donated to this campaign
    const existingDonation = await Donation.findOne({
      campaign: campaignId,
      donor: donorId,
      _id: { $ne: donation._id } // Exclude the current donation
    });

    // Calculate new raised amount
    const newRaisedAmount = campaign.raised + donationAmount;

    // Update campaign totals and check for goal completion
    const updateData = {
      $inc: { 
        raised: donationAmount,
        donors: existingDonation ? 0 : 1 // Only increment if first-time donor
      }
    };

    // Check if goal is reached after this donation
    if (newRaisedAmount >= campaign.goal) {
      updateData.$set = { status: 'Completed' };
    }

    await Campaign.findByIdAndUpdate(campaignId, updateData);

    // Create notification for NGO
    try {
      await createDonationNotification(
        campaign.ngo,
        campaignId,
        donorId,
        donationAmount
      );
    } catch (notificationError) {
      console.error("Failed to create donation notification:", notificationError);
      // Don't fail the payment if notification fails
    }

    return {
      success: true,
      message: "Payment verified and donation recorded successfully",
      data: {
        donation_id: donation._id,
        amount: donationAmount,
        campaign_title: campaign.title
      }
    };
  }
}

module.exports = KhaltiService;
