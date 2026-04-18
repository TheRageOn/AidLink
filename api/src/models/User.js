const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["donor", "ngo", "admin"],
      required: true,
    },
    // Common fields
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    // Profile picture field (common for all users)
    profilePicture: {
      type: String, // Base64 encoded image data or URL
      default: null,
    },
    // Donor specific fields
    name: {
      type: String,
      required: function () {
        return this.role === "donor";
      },
    },
    // NGO specific fields
    organizationName: {
      type: String,
      required: function () {
        return this.role === "ngo";
      },
    },
    panNumber: {
      type: String,
      required: function () {
        return this.role === "ngo";
      },
    },
    officialWebsite: {
      type: String,
      required: function () {
        return this.role === "ngo";
      },
    },
    panPhoto: {
      type: String, // Base64 encoded image data
      required: function () {
        return this.role === "ngo";
      },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    // Email verification fields
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      default: null,
    },
    // Account status
    status: {
      type: String,
      enum: ["active", "suspended", "locked"],
      default: "active",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get user data without password
userSchema.methods.toJSON = function () {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

module.exports = mongoose.model("User", userSchema);

