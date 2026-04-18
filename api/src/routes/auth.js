// Authentication routes - defines API endpoints for auth
const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const authenticate = require("../middleware/auth");
const { signup, login, changePassword, updateProfilePicture, sendVerificationCode, signupWithVerification } = require("../controllers/authController");

// POST /api/auth/signup - Register a new user (Donor or NGO)
router.post("/signup", upload.single("panPhoto"), signup);

// POST /api/auth/send-verification - Send email verification code for signup
router.post("/send-verification", sendVerificationCode);

// POST /api/auth/signup-with-verification - Complete signup with email verification
router.post("/signup-with-verification", upload.single("panPhoto"), signupWithVerification);

// POST /api/auth/login - Login user
router.post("/login", login);

// PUT /api/auth/change-password - Change user password (Private)
router.put("/change-password", authenticate, changePassword);

// PUT /api/auth/profile-picture - Update user profile picture (Private)
router.put("/profile-picture", authenticate, upload.profileUpload.single("profilePicture"), updateProfilePicture);

module.exports = router;
