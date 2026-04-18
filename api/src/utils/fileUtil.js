// File utility - handles file operations and cleanup
const fs = require("fs");
const path = require("path");

// Helper function to convert file to base64
const fileToBase64 = (filePath) => {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    const base64String = fileBuffer.toString("base64");
    const mimeType = path.extname(filePath).toLowerCase() === ".pdf" ? "application/pdf" : "image/jpeg";
    return `data:${mimeType};base64,${base64String}`;
  } catch (error) {
    console.error("Error converting file to base64:", error);
    return null;
  }
};

// Helper function to delete file
const deleteFile = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error("Error deleting file:", error);
    return false;
  }
};

// Helper function to cleanup file after conversion
const cleanupFileAfterConversion = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`✅ Cleaned up temporary file: ${filePath}`);
    } else {
      console.log(`⚠️  File not found for cleanup: ${filePath}`);
    }
  } catch (error) {
    console.error(`❌ Error cleaning up file ${filePath}:`, error.message);
  }
};

// Helper function to delete impact images from filesystem
const deleteImpactImages = async (imagePaths) => {
  if (!imagePaths || imagePaths.length === 0) return;

  imagePaths.forEach((relPath) => {
    try {
      // imagePaths are stored as "/uploads/impact/filename.jpg"
      // we need to map them back to the disk path in src/uploads/impact/
      const filename = path.basename(relPath);
      const filePath = path.join(__dirname, "..", "uploads", "impact", filename);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`✅ Deleted impact image: ${filename}`);
      }
    } catch (error) {
      console.error(`❌ Error deleting impact image ${relPath}:`, error.message);
    }
  });
};

module.exports = {
  fileToBase64,
  deleteFile,
  cleanupFileAfterConversion,
  deleteImpactImages,
};
