"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

// Validation functions
const validatePanNumber = (panNumber) => {
  if (!panNumber) return { isValid: false, message: "PAN number is required" };
  
  const panRegex = /^\d{9}$/;
  if (!panRegex.test(panNumber)) {
    return { isValid: false, message: "PAN must be exactly 9 digits" };
  }
  
  return { isValid: true, message: "" };
};

const validateFile = (file) => {
  if (!file) return { isValid: false, message: "PAN card photo is required" };
  
  const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
  const maxSize = 5 * 1024 * 1024; // 5MB
  
  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, message: "Only PNG, JPG, or PDF files allowed" };
  }
  
  if (file.size > maxSize) {
    return { isValid: false, message: "File size must be less than 5MB" };
  }
  
  return { isValid: true, message: "" };
};

// Error message component
const ErrorMessage = ({ message, show }) => (
  <AnimatePresence>
    {show && message && (
      <motion.p
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.2 }}
        className="text-sm text-red-500 mt-1"
        role="alert"
      >
        {message}
      </motion.p>
    )}
  </AnimatePresence>
);

export default function NGODetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get parameters from URL
  const email = searchParams.get('email');
  const tempToken = searchParams.get('token');
  const verificationCode = searchParams.get('code');
  
  // State management
  const [panNumber, setPanNumber] = useState("");
  const [panPhoto, setPanPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mounted, setMounted] = useState(false);
  
  // Validation state
  const [validation, setValidation] = useState({
    panNumber: { isValid: false, message: "", touched: false },
    panPhoto: { isValid: false, message: "", touched: false },
  });

  // Ensure component is mounted
  useEffect(() => {
    setMounted(true);
    
    // Redirect if missing required parameters
    if (!email || !tempToken || !verificationCode) {
      router.push("/auth/signup");
    }
  }, [email, tempToken, verificationCode, router]);

  // Handle PAN number change
  const handlePanChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 9);
    setPanNumber(value);
    
    const validationResult = validatePanNumber(value);
    setValidation(prev => ({
      ...prev,
      panNumber: { ...validationResult, touched: true }
    }));
    setError("");
  };

  // Handle file change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setPanPhoto(file);
    
    const validationResult = validateFile(file);
    setValidation(prev => ({
      ...prev,
      panPhoto: { ...validationResult, touched: true }
    }));
    setError("");
  };

  // Get input styling
  const getInputStyling = (fieldValidation, touched) => {
    const baseClasses = "w-full rounded-xl border-2 px-4 py-4 text-slate-900 placeholder:text-slate-400 focus:ring-4 focus:ring-opacity-20 outline-none transition-all duration-200 bg-white shadow-sm";
    
    if (!touched) {
      return `${baseClasses} border-slate-200 focus:ring-blue-500 focus:border-blue-500 hover:border-slate-300`;
    }
    
    if (fieldValidation.isValid) {
      return `${baseClasses} border-green-400 focus:ring-green-500 focus:border-green-500 bg-green-50/30`;
    } else {
      return `${baseClasses} border-red-400 focus:ring-red-500 focus:border-red-500 bg-red-50/30`;
    }
  };

  // Check if form is valid
  const isFormValid = () => {
    return validation.panNumber.isValid && validation.panPhoto.isValid;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Validate all fields
    const panValidation = validatePanNumber(panNumber);
    const fileValidation = validateFile(panPhoto);
    
    setValidation({
      panNumber: { ...panValidation, touched: true },
      panPhoto: { ...fileValidation, touched: true },
    });

    if (!panValidation.isValid || !fileValidation.isValid) {
      setError("Please fix all errors before submitting");
      return;
    }

    setLoading(true);

    try {
      // Create FormData for NGO signup with verification
      const formData = new FormData();
      formData.append("role", "ngo");
      formData.append("organizationName", searchParams.get('name') || "Organization");
      formData.append("email", email);
      formData.append("phone", searchParams.get('phone') || "");
      formData.append("password", searchParams.get('password') || "");
      formData.append("panNumber", panNumber);
      formData.append("panPhoto", panPhoto);
      formData.append("verificationCode", verificationCode);
      formData.append("tempToken", tempToken);

      const response = await fetch("http://localhost:5000/api/auth/signup-with-verification", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      // NGO account created but needs admin verification
      setSuccess("NGO account created successfully! Your documents have been submitted for verification. You will receive an email notification once your account is verified by the admin.");
      
      setTimeout(() => {
        router.push("/auth/login");
      }, 5000);
      
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Don't render until mounted
  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/20 p-8"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-green-600 via-blue-600 to-green-800 bg-clip-text text-transparent mb-2">
              NGO Verification
            </h1>
            <p className="text-gray-600">
              Complete your NGO registration with required documents
            </p>
          </motion.div>
        </div>

        {/* Info Alert */}
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-700 flex items-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            Your account will be reviewed by our admin team before activation
          </p>
        </div>

        {/* Error/Success Messages */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
            >
              {error}
            </motion.div>
          )}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm"
            >
              {success}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* PAN Number */}
          <div>
            <label htmlFor="panNumber" className="block text-sm font-semibold text-gray-700 mb-3">
              PAN Number <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="panNumber"
                type="text"
                value={panNumber}
                onChange={handlePanChange}
                placeholder="123456789"
                className={getInputStyling(validation.panNumber, validation.panNumber.touched)}
                maxLength="9"
                required
              />
              {validation.panNumber.touched && validation.panNumber.isValid && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2"
                >
                  <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                </motion.div>
              )}
            </div>
            <ErrorMessage 
              message={validation.panNumber.message} 
              show={validation.panNumber.touched && !validation.panNumber.isValid} 
            />
          </div>

          {/* PAN Card Photo */}
          <div>
            <label htmlFor="panPhoto" className="block text-sm font-semibold text-gray-700 mb-3">
              PAN Card Photo <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer hover:bg-slate-50 transition ${
                validation.panPhoto.touched && !validation.panPhoto.isValid 
                  ? 'border-red-300 bg-red-50' 
                  : validation.panPhoto.touched && validation.panPhoto.isValid
                  ? 'border-green-300 bg-green-50'
                  : 'border-slate-300'
              }`}>
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  {panPhoto ? (
                    <>
                      <svg className="w-8 h-8 mb-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      <p className="text-sm text-green-600 font-semibold">{panPhoto.name}</p>
                      <p className="text-xs text-gray-500">{(panPhoto.size / 1024 / 1024).toFixed(2)} MB</p>
                    </>
                  ) : (
                    <>
                      <svg className="w-10 h-10 mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-gray-500">PNG, JPG, PDF (MAX. 5MB)</p>
                    </>
                  )}
                </div>
                <input
                  id="panPhoto"
                  type="file"
                  onChange={handleFileChange}
                  accept="image/*,.pdf"
                  className="hidden"
                  required
                />
              </label>
            </div>
            <ErrorMessage 
              message={validation.panPhoto.message} 
              show={validation.panPhoto.touched && !validation.panPhoto.isValid} 
            />
          </div>

          {/* Submit Button */}
          <motion.button
            type="submit"
            disabled={loading || !isFormValid()}
            whileHover={{ 
              scale: loading ? 1 : 1.02,
              boxShadow: loading ? "none" : "0 20px 25px -5px rgba(34, 197, 94, 0.3)"
            }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            className={`w-full py-4 rounded-xl font-bold text-white text-lg transition-all duration-300 ${
              loading || !isFormValid()
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 shadow-lg hover:shadow-xl"
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Submitting for Review...
              </span>
            ) : (
              "Submit for Admin Review"
            )}
          </motion.button>
        </form>

        {/* Back Link */}
        <div className="text-center mt-6">
          <Link 
            href="/auth/signup" 
            className="text-gray-500 hover:text-gray-700 text-sm transition-colors duration-200"
          >
            ← Back to signup
          </Link>
        </div>
      </motion.div>
    </div>
  );
}