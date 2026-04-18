// Auth controller - handles HTTP requests/responses for authentication
const {
  validateUserInput,
  checkUserExists,
  processNGOFile,
  prepareUserData,
  createUser,
  generateUserResponse,
  verifyLoginCredentials,
  generateLoginResponse,
  changePassword,
  updateProfilePicture,
  generateEmailVerification,
  verifyEmailVerificationCode,
  createUserWithEmailVerification,
} = require("../services/authService");
const verificationStore = require("../utils/verificationStore");

// POST /api/auth/signup - Register a new user (Donor or NGO)
const signup = async (req, res) => {
  try {
    const { role, email, phone, password, name, organizationName, panNumber, officialWebsite } = req.body;

    // Validate input
    const validation = validateUserInput(role, email, phone, password);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    // Check if user already exists
    const existingCheck = await checkUserExists(email, phone);
    if (existingCheck.exists) {
      return res.status(400).json({
        success: false,
        message: existingCheck.message,
      });
    }

    let ngoData = null;
    
    // Process NGO file upload if role is NGO
    if (role === "ngo") {
      ngoData = await processNGOFile(req.file, organizationName, panNumber, officialWebsite);
    }

    // Prepare user data
    const userData = prepareUserData(role, email, phone, password, name, ngoData);

    // Create user
    const user = await createUser(userData);

    // Generate response
    const response = generateUserResponse(user, role, role === "donor");
    
    res.status(201).json(response);
  } catch (error) {
    console.error("Signup error:", error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "User with this email already exists.",
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Server error during registration.",
    });
  }
};

// POST /api/auth/login - Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // Verify credentials
    const user = await verifyLoginCredentials(email, password);

    // Generate response
    const response = generateLoginResponse(user);
    
    res.json(response);
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error during login.",
    });
  }
};

// PUT /api/auth/change-password - Change user password (Private)
const changePasswordController = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "All password fields are required.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    // Change password
    const result = await changePassword(req.user._id, currentPassword, newPassword);
    
    res.json(result);
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error during password change.",
    });
  }
};

// PUT /api/auth/profile-picture - Update user profile picture (Private)
const updateProfilePictureController = async (req, res) => {
  try {
    console.log('Profile picture upload request received');
    console.log('User ID:', req.user._id);
    console.log('File exists:', !!req.file);
    console.log('File details:', req.file ? {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      bufferLength: req.file.buffer ? req.file.buffer.length : 'undefined'
    } : 'No file');
    
    if (!req.file) {
      console.log('No file provided in request');
      return res.status(400).json({
        success: false,
        message: "No profile picture file provided.",
      });
    }

    // Update profile picture
    const result = await updateProfilePicture(req.user._id, req.file.buffer);
    
    console.log('Profile picture update result:', result);
    res.json(result);
  } catch (error) {
    console.error("Update profile picture error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error during profile picture update.",
    });
  }
};

// POST /api/auth/send-verification - Send email verification code for signup
const sendVerificationCode = async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required for verification.",
      });
    }

    // Check if user already exists
    const existingCheck = await checkUserExists(email);
    if (existingCheck.exists) {
      return res.status(400).json({
        success: false,
        message: existingCheck.message,
      });
    }

    // Generate and send verification code
    const verificationData = await generateEmailVerification(email, name || 'User');
    
    // Store verification data temporarily
    verificationStore.set(verificationData.tempToken, {
      email,
      verificationCode: verificationData.verificationCode,
      timestamp: verificationData.timestamp
    });
    
    res.json({
      success: true,
      message: "Verification code sent to your email address.",
      tempToken: verificationData.tempToken,
    });
  } catch (error) {
    console.error("Send verification error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server error during verification code sending.",
    });
  }
};

// POST /api/auth/signup-with-verification - Complete signup with email verification
const signupWithVerification = async (req, res) => {
  try {
    const { 
      role, email, phone, password, name, organizationName, panNumber, officialWebsite,
      verificationCode, tempToken 
    } = req.body;

    // Validate input
    const validation = validateUserInput(role, email, phone, password);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    // Validate verification code
    if (!verificationCode || !tempToken) {
      return res.status(400).json({
        success: false,
        message: "Verification code and token are required.",
      });
    }

    // Get stored verification data
    const storedData = verificationStore.get(tempToken);
    if (!storedData) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification token.",
      });
    }

    // Verify email matches
    if (storedData.email.toLowerCase() !== email.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: "Email mismatch with verification token.",
      });
    }

    // Verify the code
    const isCodeValid = verifyEmailVerificationCode(verificationCode, storedData);
    if (!isCodeValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code.",
      });
    }

    // Check if user already exists (double-check)
    const existingCheck = await checkUserExists(email, phone);
    if (existingCheck.exists) {
      return res.status(400).json({
        success: false,
        message: existingCheck.message,
      });
    }

    let ngoData = null;
    
    // Process NGO file upload if role is NGO
    if (role === "ngo") {
      ngoData = await processNGOFile(req.file, organizationName, panNumber, officialWebsite);
    }

    // Prepare user data
    const userData = prepareUserData(role, email, phone, password, name, ngoData);

    // Create user with email verification
    const user = await createUserWithEmailVerification(userData);

    // Clean up verification data
    verificationStore.delete(tempToken);

    // Generate response
    const response = generateUserResponse(user, role, role === "donor");
    
    res.status(201).json(response);
  } catch (error) {
    console.error("Signup with verification error:", error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "User with this email already exists.",
      });
    }
    
    res.status(500).json({
      success: false,
      message: error.message || "Server error during registration.",
    });
  }
};

module.exports = {
  signup,
  login,
  changePassword: changePasswordController,
  updateProfilePicture: updateProfilePictureController,
  sendVerificationCode,
  signupWithVerification,
};
