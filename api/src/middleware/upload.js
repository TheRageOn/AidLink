const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Create upload directories
const createUploadDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const baseUploadsDir = path.join(__dirname, "..", "uploads");
createUploadDir(path.join(baseUploadsDir, "pan-cards"));
createUploadDir(path.join(baseUploadsDir, "campaigns"));
createUploadDir(path.join(baseUploadsDir, "impact"));

// Configure multer storage
const createStorage = (subfolder, prefix) => {
  return multer.diskStorage({
    destination: function (req, file, cb) {
      const uploadsDir = path.join(baseUploadsDir, subfolder);
      createUploadDir(uploadsDir);
      cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      cb(null, `${prefix}-${uniqueSuffix}${ext}`);
    },
  });
};

// File filter for images
const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error("Only image files (JPEG, JPG, PNG) are allowed"));
  }
};

// File filter for PAN cards (images and PDFs)
const panFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error("Only image files (JPEG, JPG, PNG) and PDF files are allowed"));
  }
};

// Export different upload configurations
const panUpload = multer({
  storage: createStorage("pan-cards", "pan"),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: panFilter,
});

const campaignUpload = multer({
  storage: createStorage("campaigns", "campaign"),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: imageFilter,
});

const impactUpload = multer({
  storage: createStorage("impact", "impact"),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: imageFilter,
});

// Memory storage for profile pictures (stored in buffer)
const memoryStorage = multer.memoryStorage();

const profileUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: imageFilter,
});

module.exports = panUpload; // Default export for backward compatibility
module.exports.panUpload = panUpload;
module.exports.campaignUpload = campaignUpload;
module.exports.impactUpload = impactUpload;
module.exports.profileUpload = profileUpload;
