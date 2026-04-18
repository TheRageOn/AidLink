"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";

// Form Validation Utilities
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) return { isValid: false, message: "Email is required" };
  if (!emailRegex.test(email)) return { isValid: false, message: "Invalid email format" };
  return { isValid: true, message: "" };
};

const validatePassword = (password) => {
  if (!password) return { isValid: false, strength: "none", message: "Password is required", score: 0 };
  
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  const score = [minLength, hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  
  let strength = "weak";
  let message = "Password is too weak";
  
  if (score >= 5) {
    strength = "strong";
    message = "Strong password";
  } else if (score >= 3) {
    strength = "medium";
    message = "Medium strength password";
  }
  
  const requirements = [];
  if (!minLength) requirements.push("8+ characters");
  if (!hasUpper) requirements.push("uppercase letter");
  if (!hasLower) requirements.push("lowercase letter");
  if (!hasNumber) requirements.push("number");
  if (!hasSpecial) requirements.push("special character");
  
  if (requirements.length > 0) {
    message = `Missing: ${requirements.join(", ")}`;
  }
  
  return { 
    isValid: score >= 4, 
    strength, 
    message, 
    score,
    requirements: {
      minLength,
      hasUpper,
      hasLower,
      hasNumber,
      hasSpecial
    }
  };
};

const validatePhone = (phone) => {
  if (!phone) return { isValid: false, message: "Phone number is required" };
  
  const nepalPhoneRegex = /^(\+977|977|98|97)\d{8,10}$/;
  if (!nepalPhoneRegex.test(phone.replace(/\s+/g, ''))) {
    return { isValid: false, message: "Invalid Nepal phone format (+977 or 98/97)" };
  }
  
  return { isValid: true, message: "" };
};

const validateName = (name) => {
  if (!name.trim()) return { isValid: false, message: "Name is required" };
  if (name.trim().length < 2) return { isValid: false, message: "Name must be at least 2 characters" };
  return { isValid: true, message: "" };
};

const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) return { isValid: false, message: "Please confirm your password" };
  if (password !== confirmPassword) return { isValid: false, message: "Passwords do not match" };
  return { isValid: true, message: "" };
};

const validatePanNumber = (panNumber, isRequired = true) => {
  if (!panNumber && !isRequired) return { isValid: true, message: "" }; // Optional for donors
  if (!panNumber) return { isValid: false, message: "PAN number is required" };
  
  const panRegex = /^\d{9}$/;
  if (!panRegex.test(panNumber)) {
    return { isValid: false, message: "PAN must be exactly 9 digits" };
  }
  
  return { isValid: true, message: "" };
};

const validateUrl = (url, isRequired = true) => {
  if (!url && !isRequired) return { isValid: true, message: "" };
  if (!url) return { isValid: false, message: "Official website URL is required" };
  
  try {
    const parsedUrl = new URL(url);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return { isValid: false, message: "URL must start with http:// or https://" };
    }
    return { isValid: true, message: "" };
  } catch (e) {
    return { isValid: false, message: "Invalid URL format (e.g., https://example.com)" };
  }
};

const validateFile = (file, isRequired = true) => {
  if (!file && !isRequired) return { isValid: true, message: "" }; // Optional for donors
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

// UI Components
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

// Password Strength Visualizer
const PasswordStrengthIndicator = ({ strength, score }) => {
  const getStrengthColor = () => {
    switch (strength) {
      case "strong": return "bg-green-500";
      case "medium": return "bg-yellow-500";
      case "weak": return "bg-red-500";
      default: return "bg-gray-300";
    }
  };

  const getStrengthText = () => {
    switch (strength) {
      case "strong": return "Strong";
      case "medium": return "Medium";
      case "weak": return "Weak";
      default: return "";
    }
  };

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 mb-2">
        <div className="flex-1 bg-gray-200 rounded-full h-2">
          <motion.div
            className={`h-2 rounded-full transition-all duration-300 ${getStrengthColor()}`}
            initial={{ width: 0 }}
            animate={{ width: `${(score / 5) * 100}%` }}
          />
        </div>
        <span className={`text-sm font-medium ${
          strength === "strong" ? "text-green-600" : 
          strength === "medium" ? "text-yellow-600" : 
          "text-red-500"
        }`}>
          {getStrengthText()}
        </span>
      </div>
    </div>
  );
};

export default function SignupPage() {
  const router = useRouter();
  
  // Registration Type (donor | ngo)
  const [userType, setUserType] = useState("donor");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Form data state
  const [formData, setFormData] = useState({
    name: "",
    organizationName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    panNumber: "",
    officialWebsite: "",
    panPhoto: null,
  });

  // Validation state
  const [validation, setValidation] = useState({
    name: { isValid: false, message: "", touched: false },
    organizationName: { isValid: false, message: "", touched: false },
    email: { isValid: false, message: "", touched: false },
    phone: { isValid: false, message: "", touched: false },
    password: { isValid: false, message: "", touched: false, strength: "none", score: 0, requirements: {} },
    confirmPassword: { isValid: false, message: "", touched: false },
    panNumber: { isValid: false, message: "", touched: false },
    officialWebsite: { isValid: false, message: "", touched: false },
    panPhoto: { isValid: false, message: "", touched: false },
  });

  // Input Event Handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError("");

    // Field-specific validation logic
    let validationResult = {};
    switch (name) {
      case 'name':
        validationResult = validateName(value);
        break;
      case 'organizationName':
        validationResult = validateName(value);
        break;
      case 'email':
        validationResult = validateEmail(value);
        break;
      case 'phone':
        validationResult = validatePhone(value);
        break;
      case 'password':
        validationResult = validatePassword(value);
        // Also revalidate confirm password if it exists
        if (formData.confirmPassword) {
          const confirmValidation = validateConfirmPassword(value, formData.confirmPassword);
          setValidation(prev => ({
            ...prev,
            confirmPassword: { ...confirmValidation, touched: prev.confirmPassword.touched }
          }));
        }
        break;
      case 'confirmPassword':
        validationResult = validateConfirmPassword(formData.password, value);
        break;
      case 'panNumber':
        validationResult = validatePanNumber(value, userType === "ngo");
        break;
      case 'officialWebsite':
        validationResult = validateUrl(value, userType === "ngo");
        break;
      default:
        return;
    }

    setValidation(prev => ({
      ...prev,
      [name]: { ...validationResult, touched: true }
    }));
  };

  // Handle PAN number change (digits only)
  const handlePanChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 9);
    setFormData({ ...formData, panNumber: value });
    
    const validationResult = validatePanNumber(value, userType === "ngo");
    setValidation(prev => ({
      ...prev,
      panNumber: { ...validationResult, touched: true }
    }));
    setError("");
  };

  // Handle file change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFormData({ ...formData, panPhoto: file });
    
    const validationResult = validateFile(file, userType === "ngo");
    setValidation(prev => ({
      ...prev,
      panPhoto: { ...validationResult, touched: true }
    }));
    setError("");
  };

  // Toggle context between Donor and NGO (updates requirements)
  const handleUserTypeChange = (newUserType) => {
    setUserType(newUserType);
    
    // Revalidate PAN fields based on new user type requirements
    const panNumberValidation = validatePanNumber(formData.panNumber, newUserType === "ngo");
    const officialWebsiteValidation = validateUrl(formData.officialWebsite, newUserType === "ngo");
    const panPhotoValidation = validateFile(formData.panPhoto, newUserType === "ngo");
    
    setValidation(prev => ({
      ...prev,
      panNumber: { ...panNumberValidation, touched: prev.panNumber.touched },
      officialWebsite: { ...officialWebsiteValidation, touched: prev.officialWebsite.touched },
      panPhoto: { ...panPhotoValidation, touched: prev.panPhoto.touched }
    }));
  };

  // Handle field blur
  const handleBlur = (e) => {
    const { name } = e.target;
    setValidation(prev => ({
      ...prev,
      [name]: { ...prev[name], touched: true }
    }));
  };

  // Form UI Styling Logic
  const getInputStyling = (fieldValidation, touched) => {
    const baseClasses = "w-full rounded-lg border px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-opacity-20 outline-none transition-all duration-200 bg-white";
    
    if (!touched) {
      return `${baseClasses} border-gray-200 focus:ring-blue-500 focus:border-blue-500 hover:border-gray-300`;
    }
    
    if (fieldValidation.isValid) {
      return `${baseClasses} border-green-300 focus:ring-green-500 focus:border-green-500 bg-green-50/30`;
    } else {
      return `${baseClasses} border-red-300 focus:ring-red-500 focus:border-red-500 bg-red-50/30`;
    }
  };

  // Global Form State Validation
  const isFormValid = () => {
    const baseValid = Object.entries(validation)
      .filter(([key]) => !['panNumber', 'officialWebsite', 'panPhoto', 'name', 'organizationName'].includes(key)) // Exclude conditional fields
      .every(([, field]) => field.isValid) && validation.password.score >= 4;
    
    // Check the appropriate name field based on user type
    const nameFieldValid = userType === "donor" ? validation.name.isValid : validation.organizationName.isValid;
    
    // For NGOs, PAN fields and Website are required
    if (userType === "ngo") {
      return baseValid && nameFieldValid && validation.panNumber.isValid && validation.officialWebsite.isValid && validation.panPhoto.isValid;
    }
    
    // For donors, PAN fields are optional (always considered valid if empty)
    return baseValid && nameFieldValid;
  };

  // Form Submission Procedure
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // Final validation audit before API call
    const nameValidation = userType === "donor" ? validateName(formData.name) : validateName(formData.organizationName);
    const emailValidation = validateEmail(formData.email);
    const phoneValidation = validatePhone(formData.phone);
    const passwordValidation = validatePassword(formData.password);
    const confirmPasswordValidation = validateConfirmPassword(formData.password, formData.confirmPassword);
    
    let panNumberValidation = { isValid: true, message: "" };
    let officialWebsiteValidation = { isValid: true, message: "" };
    let panPhotoValidation = { isValid: true, message: "" };
    
    // Validate NGO fields based on user type
    if (userType === "ngo") {
      panNumberValidation = validatePanNumber(formData.panNumber, true);
      officialWebsiteValidation = validateUrl(formData.officialWebsite, true);
      panPhotoValidation = validateFile(formData.panPhoto, true);
    } else {
      // For donors, these fields are optional
      panNumberValidation = validatePanNumber(formData.panNumber, false);
      officialWebsiteValidation = validateUrl(formData.officialWebsite, false);
      panPhotoValidation = validateFile(formData.panPhoto, false);
    }
    
    setValidation({
      name: userType === "donor" ? { ...nameValidation, touched: true } : { isValid: true, message: "", touched: false },
      organizationName: userType === "ngo" ? { ...nameValidation, touched: true } : { isValid: true, message: "", touched: false },
      email: { ...emailValidation, touched: true },
      phone: { ...phoneValidation, touched: true },
      password: { ...passwordValidation, touched: true },
      confirmPassword: { ...confirmPasswordValidation, touched: true },
      panNumber: { ...panNumberValidation, touched: true },
      officialWebsite: { ...officialWebsiteValidation, touched: true },
      panPhoto: { ...panPhotoValidation, touched: true },
    });
    
    const allFieldsValid = nameValidation.isValid && 
                          emailValidation.isValid && 
                          phoneValidation.isValid && 
                          passwordValidation.isValid && 
                          confirmPasswordValidation.isValid &&
                          passwordValidation.score >= 4 &&
                          (userType === "donor" || (panNumberValidation.isValid && officialWebsiteValidation.isValid && panPhotoValidation.isValid));

    if (!allFieldsValid) {
      setError("Please fix all errors before submitting");
      return;
    }

    setLoading(true);

    try {
      // Send verification email first
      const response = await fetch("http://localhost:5000/api/auth/send-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          email: formData.email, 
          name: userType === "donor" ? formData.name : formData.organizationName
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to send verification email");
      }

      // Show success message and redirect to verification page
      setSuccess("Verification code sent to your email! Redirecting to verification page...");
      
      const params = new URLSearchParams({
        email: formData.email,
        token: data.tempToken,
        userType: userType,
        name: userType === "donor" ? formData.name : formData.organizationName,
        phone: formData.phone,
        password: formData.password
      });
      
      // Add NGO data for NGOs
      if (userType === "ngo") {
        params.append('panNumber', formData.panNumber);
        params.append('officialWebsite', formData.officialWebsite);
        // We'll handle the file in the verification page
        sessionStorage.setItem('panPhoto', JSON.stringify({
          name: formData.panPhoto.name,
          size: formData.panPhoto.size,
          type: formData.panPhoto.type
        }));
        // Store the actual file in a way we can retrieve it
        const reader = new FileReader();
        reader.onload = function(e) {
          sessionStorage.setItem('panPhotoData', e.target.result);
        };
        reader.readAsDataURL(formData.panPhoto);
      }
      
      setTimeout(() => {
        router.push(`/auth/verify?${params.toString()}`);
      }, 2000);
      
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Loading State / Hydration Guard
  if (!mounted) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <Link
            href="/"
            className="relative inline-flex items-end gap-0 select-none mb-8"
          >
            <span className="text-2xl font-black tracking-tight text-blue-700">
              Aid
            </span>
            <span className="relative text-2xl font-black tracking-tight text-green-600">
              Link
              <span className="absolute -bottom-1 left-0 w-full h-0.5 rounded-full bg-gradient-to-r from-green-500 to-blue-500 opacity-60" />
            </span>
          </Link>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* LEFT – IMAGE SECTION */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={userType}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            {/* Background Image */}
            <div className="absolute inset-0">
              <Image
                src={userType === "donor" ? "/signupasdonor.jpg" : "/signupasngo.jpg"}
                alt={userType === "donor" ? "Donor connecting with community" : "NGO managing impact"}
                fill
                className="object-cover"
                unoptimized
              />
              {/* Subtle overlay for better text readability */}
              <div className="absolute inset-0 bg-gradient-to-br from-gray-900/60 via-gray-900/40 to-gray-900/60"></div>
            </div>

            {/* Content Overlay */}
            <div className="relative z-10 h-full flex flex-col justify-center items-center p-8 text-white">
              {userType === "donor" ? (
                // Donor Content
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.6 }}
                  className="text-center max-w-md"
                >
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.6, duration: 0.6 }}
                    className="space-y-6"
                  >
                    <div className="w-16 h-16 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/20">
                      <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                    </div>
                    <h3 className="text-3xl font-bold text-white">
                      Connect Directly
                    </h3>
                    <p className="text-blue-100 text-lg leading-relaxed">
                      Your donations reach communities in Nepal instantly through our secure digital bridge. 
                      Every contribution creates real impact.
                    </p>
                  </motion.div>
                </motion.div>
              ) : (
                // NGO Content
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.6 }}
                  className="text-center max-w-md"
                >
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.6, duration: 0.6 }}
                    className="space-y-6"
                  >
                    <div className="w-16 h-16 bg-green-500/20 rounded-xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/20">
                      <svg className="w-8 h-8 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <h3 className="text-3xl font-bold text-white">
                      Manage Impact
                    </h3>
                    <p className="text-blue-100 text-lg leading-relaxed">
                      Track and distribute resources efficiently to communities across Nepal. 
                      Your organization makes the difference.
                    </p>
                  </motion.div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* RIGHT – SIGNUP FORM */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12 bg-white overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="w-full max-w-md"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
            >
              <div className="mb-6">
                <Link
                  href="/"
                  className="relative inline-flex items-end gap-0 select-none"
                >
                  <span className="text-2xl font-black tracking-tight text-blue-700">
                    Aid
                  </span>
                  <span className="relative text-2xl font-black tracking-tight text-green-600">
                    Link
                    <span className="absolute -bottom-1 left-0 w-full h-0.5 rounded-full bg-gradient-to-r from-green-500 to-blue-500 opacity-60" />
                  </span>
                </Link>
              </div>
              <h1 className="text-4xl font-bold text-gray-900 mb-3">
                Join AidLink
              </h1>
              <p className="text-gray-600 text-lg">
                Connect with those who need help most
              </p>
            </motion.div>
          </div>

          {/* User Type Switcher */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="relative flex rounded-xl bg-slate-50 p-1 mb-8 border border-gray-200"
          >
            <motion.div
              className="absolute top-1 bottom-1 bg-white rounded-lg shadow-sm border border-gray-200"
              animate={{
                left: userType === "donor" ? "4px" : "50%",
                width: "calc(50% - 4px)"
              }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
            <motion.button
              type="button"
              onClick={() => handleUserTypeChange("donor")}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`relative z-10 flex-1 py-3 rounded-lg font-semibold transition-all duration-200 ${
                userType === "donor"
                  ? "text-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <span className="flex items-center justify-center space-x-2">
                <span>💝</span>
                <span>Donor</span>
              </span>
            </motion.button>
            <motion.button
              type="button"
              onClick={() => handleUserTypeChange("ngo")}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`relative z-10 flex-1 py-3 rounded-lg font-semibold transition-all duration-200 ${
                userType === "ngo"
                  ? "text-green-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <span className="flex items-center justify-center space-x-2">
                <span>🏢</span>
                <span>NGO</span>
              </span>
            </motion.button>
          </motion.div>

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
          <motion.form
            onSubmit={handleSubmit}
            className="space-y-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.4 }}
            >
              <label htmlFor={userType === "donor" ? "name" : "organizationName"} className="block text-sm font-semibold text-gray-700 mb-2">
                {userType === "donor" ? "Full Name" : "Organization Name"} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id={userType === "donor" ? "name" : "organizationName"}
                  type="text"
                  name={userType === "donor" ? "name" : "organizationName"}
                  value={userType === "donor" ? formData.name : formData.organizationName}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={userType === "donor" ? "John Doe" : "ABC Foundation"}
                  className={getInputStyling(
                    userType === "donor" ? validation.name : validation.organizationName, 
                    userType === "donor" ? validation.name.touched : validation.organizationName.touched
                  )}
                  required
                />
                {((userType === "donor" && validation.name.touched && validation.name.isValid) || 
                  (userType === "ngo" && validation.organizationName.touched && validation.organizationName.isValid)) && (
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
                message={userType === "donor" ? validation.name.message : validation.organizationName.message} 
                show={(userType === "donor" ? validation.name.touched && !validation.name.isValid : validation.organizationName.touched && !validation.organizationName.isValid)} 
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.4 }}
            >
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder={userType === "donor" ? "john@example.com" : "contact@organization.com"}
                  className={getInputStyling(validation.email, validation.email.touched)}
                  required
                />
                {validation.email.touched && validation.email.isValid && (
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
                message={validation.email.message} 
                show={validation.email.touched && !validation.email.isValid} 
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.4 }}
            >
              <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 mb-2">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="+977 98XXXXXXXX"
                  className={getInputStyling(validation.phone, validation.phone.touched)}
                  required
                />
                {validation.phone.touched && validation.phone.isValid && (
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
                message={validation.phone.message} 
                show={validation.phone.touched && !validation.phone.isValid} 
              />
            </motion.div>

            {/* PAN Number - ONLY visible for NGOs */}
            {userType === "ngo" && (
              <div className="space-y-2">
                <label htmlFor="panNumber" className="block text-sm font-semibold text-gray-700 mb-2">
                  PAN Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="panNumber"
                    type="text"
                    name="panNumber"
                    value={formData.panNumber}
                    onChange={handlePanChange}
                    onBlur={handleBlur}
                    placeholder="123456789"
                    className={getInputStyling(validation.panNumber, validation.panNumber.touched)}
                    maxLength="9"
                    required={userType === "ngo"}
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
            )}

            {/* Official Website - ONLY visible for NGOs */}
            {userType === "ngo" && (
              <div className="space-y-2">
                <label htmlFor="officialWebsite" className="block text-sm font-semibold text-gray-700 mb-2">
                  Official Website URL <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="officialWebsite"
                    type="url"
                    name="officialWebsite"
                    value={formData.officialWebsite}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="https://www.organization.org"
                    className={getInputStyling(validation.officialWebsite, validation.officialWebsite.touched)}
                    required={userType === "ngo"}
                  />
                  {validation.officialWebsite.touched && validation.officialWebsite.isValid && (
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
                  message={validation.officialWebsite.message} 
                  show={validation.officialWebsite.touched && !validation.officialWebsite.isValid} 
                />
              </div>
            )}

            {/* PAN Card Photo - ONLY visible for NGOs */}
            {userType === "ngo" && (
              <div className="space-y-2">
                <label htmlFor="panPhoto" className="block text-sm font-semibold text-gray-700 mb-2">
                  PAN Card Photo <span className="text-red-500">*</span>
                </label>
                <div className="mt-1">
                  <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-slate-50 transition ${
                    validation.panPhoto.touched && !validation.panPhoto.isValid 
                      ? 'border-red-300 bg-red-50' 
                      : validation.panPhoto.touched && validation.panPhoto.isValid
                    ? 'border-green-300 bg-green-50'
                    : 'border-gray-300 hover:border-gray-400'
                  }`}>
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      {formData.panPhoto ? (
                        <>
                          <svg className="w-8 h-8 mb-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                          </svg>
                          <p className="text-sm text-green-600 font-semibold">{formData.panPhoto.name}</p>
                          <p className="text-xs text-gray-500">{(formData.panPhoto.size / 1024 / 1024).toFixed(2)} MB</p>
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
                      required={userType === "ngo"}
                    />
                  </label>
                </div>
                <ErrorMessage 
                  message={validation.panPhoto.message} 
                  show={validation.panPhoto.touched && !validation.panPhoto.isValid} 
                />
              </div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1, duration: 0.4 }}
            >
              <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="••••••••"
                  className={getInputStyling(validation.password, validation.password.touched)}
                  required
                />
                {validation.password.touched && validation.password.isValid && (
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
                message={validation.password.message} 
                show={validation.password.touched && !validation.password.isValid} 
              />
              {formData.password && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.3 }}
                >
                  <PasswordStrengthIndicator 
                    strength={validation.password.strength}
                    score={validation.password.score}
                  />
                </motion.div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2, duration: 0.4 }}
            >
              <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-700 mb-2">
                Confirm Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="••••••••"
                  className={getInputStyling(validation.confirmPassword, validation.confirmPassword.touched)}
                  required
                />
                {validation.confirmPassword.touched && validation.confirmPassword.isValid && (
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
                message={validation.confirmPassword.message} 
                show={validation.confirmPassword.touched && !validation.confirmPassword.isValid} 
              />
            </motion.div>

            {/* Submit Button */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.3, duration: 0.4 }}
              className="pt-4"
            >
              <motion.button
                type="submit"
                disabled={loading || !isFormValid()}
                whileHover={{ 
                  scale: loading ? 1 : 1.02
                }}
                whileTap={{ scale: loading ? 1 : 0.98 }}
                className={`w-full py-3 rounded-lg font-semibold text-lg transition-all duration-200 ${
                  loading || !isFormValid()
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : userType === "donor" 
                    ? "bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg"
                    : "bg-green-600 text-white hover:bg-green-700 shadow-md hover:shadow-lg"
                }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating Account...
                  </span>
                ) : (
                  "Submit"
                )}
              </motion.button>
            </motion.div>
          </motion.form>

          {/* Footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.5 }}
            className="text-center mt-8 pt-6 border-t border-gray-100"
          >
            <p className="text-gray-600">
              Already have an account?{" "}
              <Link 
                href="/auth/login" 
                className="text-blue-600 hover:text-blue-700 font-semibold transition-colors duration-200 hover:underline"
              >
                Sign in here
              </Link>
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}