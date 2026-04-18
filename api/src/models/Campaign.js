const mongoose = require("mongoose");

const campaignSchema = new mongoose.Schema(
  {
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: function(v) {
          const words = v.trim().split(/\s+/).filter(word => word.length > 0);
          return words.length <= 14;
        },
        message: "Campaign title must not exceed 14 words for optimal visibility."
      }
    },
    description: {
      type: String,
      required: [true, "Campaign description is required"],
      validate: {
        validator: function(v) {
          const words = v.trim().split(/\s+/).filter(word => word.length > 0);
          return words.length >= 20;
        },
        message: "Description must be at least 20 words long to provide enough detail for donors."
      }
    },
    fullDescription: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      required: true,
      enum: ["Disaster Relief", "Education", "Healthcare", "Basic Needs", "Infrastructure"],
    },
    location: {
      type: String,
      required: true,
    },
    goal: {
      type: Number,
      required: true,
      min: 1,
    },
    raised: {
      type: Number,
      default: 0,
      min: 0,
    },
    urgency: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH"],
      default: "MEDIUM",
    },
    image: {
      type: String, // Base64 encoded image data
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Active", "Suspended", "Completed"],
      default: "Pending",
    },
    verified: {
      type: Boolean,
      default: false,
    },
    donors: {
      type: Number,
      default: 0,
    },
    updates: [
      {
        title: String,
        content: String,
        images: [String],
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Index for search
campaignSchema.index({ title: "text", description: "text", location: "text" });

module.exports = mongoose.model("Campaign", campaignSchema);

