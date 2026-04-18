"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export default function VerifyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get parameters from URL
  const email = searchParams.get('email');
  const tempToken = searchParams.get('token');
  const userType = searchParams.get('userType') || 'donor';
  
  // State management
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [mounted, setMounted] = useState(false);

  // Ensure component is mounted to prevent hydration issues
  useEffect(() => {
    setMounted(true);
    
    // Redirect if no email or token
    if (!email || !tempToken) {
      router.push("/auth/signup");
    }
  }, [email, tempToken, router]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Handle verification code input (auto-format and limit to 6 digits)
  const handleCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setVerificationCode(value);
    setError("");
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!verificationCode || verificationCode.length !== 6) {
      setError("Please enter a valid 6-digit verification code");
      return;
    }

    setLoading(true);

    try {
      // Create FormData for the request
      const formData = new FormData();
      formData.append("role", userType);
      formData.append("email", email);
      formData.append("phone", searchParams.get('phone') || "");
      formData.append("password", searchParams.get('password') || "");
      formData.append("verificationCode", verificationCode);
      formData.append("tempToken", tempToken);
      
      const officialWebsite = searchParams.get('officialWebsite');
      if (officialWebsite) {
        formData.append("officialWebsite", officialWebsite);
      }

      if (userType === "donor") {
        formData.append("name", searchParams.get('name') || "User");
      } else {
        // NGO
        formData.append("organizationName", searchParams.get('name') || "Organization");
        formData.append("panNumber", searchParams.get('panNumber') || "");
        
        // Get PAN photo from sessionStorage
        const panPhotoData = sessionStorage.getItem('panPhotoData');
        if (panPhotoData) {
          // Convert base64 back to file
          const response = await fetch(panPhotoData);
          const blob = await response.blob();
          const panPhotoInfo = JSON.parse(sessionStorage.getItem('panPhoto') || '{}');
          const file = new File([blob], panPhotoInfo.name || 'pan-card.jpg', { type: panPhotoInfo.type || 'image/jpeg' });
          formData.append("panPhoto", file);
        }
      }

      const response = await fetch("http://localhost:5000/api/auth/signup-with-verification", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Verification failed");
      }

      // Clean up sessionStorage
      sessionStorage.removeItem('panPhoto');
      sessionStorage.removeItem('panPhotoData');

      if (userType === "donor") {
        setSuccess("Account created successfully! You can now login to your account.");
        setTimeout(() => {
          router.push("/auth/login");
        }, 2000);
      } else {
        setSuccess("NGO account created successfully! Your documents have been submitted for verification. You will receive an email notification once your account is verified by the admin.");
        setTimeout(() => {
          router.push("/auth/login");
        }, 4000);
      }
      
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Resend verification code
  const handleResendCode = async () => {
    if (resendCooldown > 0) return;

    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/send-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          email: email, 
          name: searchParams.get('name') || 'User'
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to resend verification email");
      }

      setResendCooldown(60);
      setSuccess("New verification code sent to your email!");
      
    } catch (err) {
      setError(err.message || "Failed to resend verification code.");
    } finally {
      setLoading(false);
    }
  };

  // Don't render until mounted
  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Link
            href="/"
            className="relative inline-flex items-end gap-0 select-none mb-8"
          >
            <span className="text-3xl font-black tracking-tight text-blue-700">
              Aid
            </span>
            <span className="relative text-3xl font-black tracking-tight text-green-600">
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
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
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

            <div className="flex items-center gap-4">
              <Link
                href="/auth/login"
                className="px-4 py-2 text-gray-600 hover:text-blue-600 font-medium transition-all duration-200"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="pt-24 pb-12 px-4 flex items-center justify-center min-h-screen">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-200 p-8"
        >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
          >
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Verify Your Email
            </h1>
            <p className="text-gray-600">
              We've sent a 6-digit code to
            </p>
            <p className="text-blue-600 font-semibold">
              {email}
            </p>
            {userType === "ngo" && (
              <p className="text-sm text-orange-600 mt-2">
                After verification, your account will be sent to admin for approval
              </p>
            )}
          </motion.div>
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

        {/* Verification Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="verificationCode" className="block text-sm font-semibold text-gray-700 mb-3">
              Verification Code
            </label>
            <input
              id="verificationCode"
              type="text"
              value={verificationCode}
              onChange={handleCodeChange}
              placeholder="000000"
              className="w-full text-center text-2xl font-mono tracking-widest rounded-lg border px-4 py-4 text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all duration-200 bg-white border-gray-200"
              maxLength="6"
              autoComplete="one-time-code"
              required
            />
            <p className="text-xs text-gray-500 mt-2 text-center">
              Enter the 6-digit code sent to your email
            </p>
          </div>

          {/* Submit Button */}
          <motion.button
            type="submit"
            disabled={loading || verificationCode.length !== 6}
            whileHover={{ 
              scale: loading ? 1 : 1.02,
              boxShadow: loading ? "none" : "0 20px 25px -5px rgba(43, 89, 255, 0.3)"
            }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            className={`w-full py-3 rounded-lg font-semibold text-lg transition-all duration-200 ${
              loading || verificationCode.length !== 6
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
                Verifying...
              </span>
            ) : (
              userType === "donor" ? "Verify & Create Account" : "Verify & Submit for Review"
            )}
          </motion.button>
        </form>

        {/* Resend Code */}
        <div className="text-center mt-6 pt-6 border-t border-gray-100">
          <p className="text-gray-600 mb-3">
            Didn't receive the code?
          </p>
          <button
            type="button"
            onClick={handleResendCode}
            disabled={resendCooldown > 0 || loading}
            className={`font-semibold transition-colors duration-200 ${
              resendCooldown > 0 || loading
                ? "text-gray-400 cursor-not-allowed"
                : "text-blue-600 hover:text-blue-700 hover:underline"
            }`}
          >
            {resendCooldown > 0 
              ? `Resend in ${resendCooldown}s` 
              : "Resend verification code"
            }
          </button>
        </div>

        {/* Back to Signup */}
        <div className="text-center mt-4">
          <Link 
            href="/auth/signup" 
            className="text-gray-500 hover:text-gray-700 text-sm transition-colors duration-200"
          >
            ← Back to signup
          </Link>
        </div>
        </motion.div>
      </div>
    </div>
  );
}