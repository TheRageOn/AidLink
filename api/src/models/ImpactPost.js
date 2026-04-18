const mongoose = require("mongoose");

const impactPostSchema = new mongoose.Schema(
  {
    ngo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: function(v) {
          const words = v.trim().split(/\s+/).filter(word => word.length > 0);
          return words.length >= 5;
        },
        message: props => `Caption is too short (${props.value.trim().split(/\s+/).filter(w => w.length > 0).length} words). Please provide at least 5 words to describe your impact.`
      }
    },
    images: {
      type: [String],
      required: [true, "Please upload at least one photo to show transparency."],
      validate: {
        validator: function(v) {
          return v && v.length > 0;
        },
        message: "An impact post must have at least one photo."
      }
    },
    likes: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    comments: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        content: {
          type: String,
          required: true,
          trim: true,
        },
        replies: [
          {
            user: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "User",
              required: true,
            },
            content: {
              type: String,
              required: true,
              trim: true,
            },
            createdAt: {
              type: Date,
              default: Date.now,
            },
          },
        ],
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    likesCount: {
      type: Number,
      default: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
impactPostSchema.index({ ngo: 1 });
impactPostSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ImpactPost", impactPostSchema);

