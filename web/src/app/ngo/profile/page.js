"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { campaignsAPI, authAPI } from "@/lib/api";
import AidAssist from "@/components/AidAssist";
import NGONavbar from "@/components/NGONavbar";
import ImageModal from "@/components/ImageModal";

export default function NGOProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("campaigns");
  const [formData, setFormData] = useState({});
  const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [profilePictureUrl, setProfilePictureUrl] = useState("");
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const fileInputRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    const userObj = JSON.parse(userData);
    if (userObj.role === "admin") { router.push("/admin/dashboard"); return; }
    if (userObj.role !== "ngo") { router.push("/auth/login"); return; }
    setUser(userObj);
    if (userObj.profilePicture) setProfilePictureUrl(userObj.profilePicture);
    setFormData({ name: userObj.organizationName || userObj.name || "", email: userObj.email || "", phone: userObj.phone || "" });
    const fetchNGOCampaigns = async () => {
      try {
        setLoading(true);
        const response = await campaignsAPI.getAll({ ngoId: userObj._id });
        setCampaigns(response.success && response.campaigns ? response.campaigns : []);
      } catch (err) { console.error("Error fetching campaigns:", err); setCampaigns([]); }
      finally { setLoading(false); }
    };
    fetchNGOCampaigns();
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowPhotoMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [router]);

  const showMsg = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 3500);
  };

  const handleProfileUpdate = () => {
    if (!formData.name || !formData.email) { showMsg("error", "Name and email are required"); return; }
    const updatedUser = { ...user, ...formData };
    localStorage.setItem("user", JSON.stringify(updatedUser));
    setUser(updatedUser);
    showMsg("success", "Profile updated successfully!");
  };

  const handlePasswordChange = async () => {
    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      showMsg("error", "All password fields are required");
      return;
    }

    if (newPassword !== confirmPassword) {
      showMsg("error", "New passwords do not match");
      return;
    }

    // Advanced Strength Validation
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);

    if (newPassword.length < 8) {
      showMsg("error", "Password must be at least 8 characters long");
    } else if (!hasUpper || !hasLower) {
      showMsg("error", "Include both uppercase and lowercase letters");
    } else if (!hasNumber) {
      showMsg("error", "Include at least one number");
    } else if (!hasSpecial) {
      showMsg("error", "Include at least one special character (!@#$%^&*)");
    } else {
      try {
        const response = await authAPI.changePassword(passwordData);
        if (response.success) {
          showMsg("success", "Password updated successfully!");
          setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
          // Note: Form stays open as requested
        } else {
          let errorMessage = response.error === "Current password is incorrect." 
            ? "The current password you entered is incorrect." 
            : response.error || "Failed to change password.";
          showMsg("error", errorMessage);
        }
      } catch (err) {
        showMsg("error", "Network error occurred. Please try again.");
      }
    }
  };

  const handleProfilePictureUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { showMsg("error", "Please select an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { showMsg("error", "Image size should be less than 5MB."); return; }
    try {
      setUploadingProfile(true);
      const response = await authAPI.updateProfilePicture(file);
      if (response.success) {
        setProfilePictureUrl(response.profilePicture);
        const updatedUser = { ...user, profilePicture: response.profilePicture };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setUser(updatedUser);
        showMsg("success", "Profile picture updated successfully!");
      } else showMsg("error", response.error || "Failed to update profile picture.");
    } catch (err) { showMsg("error", "Network error occurred. Please try again."); }
    finally { setUploadingProfile(false); }
  };

  if (!user) return null;

  const totalRaised = campaigns.reduce((sum, c) => sum + (c.raised || 0), 0);
  const activeCampaigns = campaigns.filter(c => c.status === "Active").length;

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <NGONavbar />

      {/* Profile Hero Header */}
      <section className="bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-[#0f172a] pt-10 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end gap-8">
            {/* Avatar */}
            <div className="relative flex-shrink-0" ref={menuRef}>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowPhotoMenu(!showPhotoMenu)}
                className="cursor-pointer relative"
              >
                {profilePictureUrl ? (
                  <img src={profilePictureUrl} alt="Profile" className="w-28 h-28 rounded-[24px] object-cover border-4 border-white dark:border-slate-800 shadow-xl" />
                ) : (
                  <div className="w-28 h-28 bg-gradient-to-br from-green-600 to-emerald-700 rounded-[24px] flex items-center justify-center text-white text-4xl font-black border-4 border-white dark:border-slate-800 shadow-xl">
                    {user.organizationName?.charAt(0).toUpperCase() || "N"}
                  </div>
                )}
                <div className={`absolute -bottom-2 -right-2 bg-white dark:bg-slate-800 text-green-600 dark:text-green-400 shadow-md rounded-lg p-2 transition border border-gray-100 dark:border-slate-700 ${uploadingProfile ? "opacity-75" : ""}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
              </motion.div>

              <AnimatePresence>
                {showPhotoMenu && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute top-full left-0 mt-3 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-gray-100 dark:border-slate-700 z-50 overflow-hidden py-1"
                  >
                    {profilePictureUrl && (
                      <button
                        onClick={() => { setShowViewModal(true); setShowPhotoMenu(false); }}
                        className="w-full text-left px-4 py-3 text-sm font-bold text-gray-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 flex items-center gap-2 transition-colors"
                      >
                        <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        View Photo
                      </button>
                    )}
                    <button
                      onClick={() => { fileInputRef.current.click(); setShowPhotoMenu(false); }}
                      className="w-full text-left px-4 py-3 text-sm font-bold text-gray-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 flex items-center gap-2 transition-colors"
                    >
                      <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      {profilePictureUrl ? "Upload New Picture" : "Upload Photo"}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleProfilePictureUpload}
                className="hidden"
                disabled={uploadingProfile}
              />

              {uploadingProfile && (
                <div className="absolute inset-0 bg-black/50 rounded-[24px] flex items-center justify-center pointer-events-none z-10">
                  <div className="w-7 h-7 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </div>

            <ImageModal
              isOpen={showViewModal}
              onClose={() => setShowViewModal(false)}
              imageSrc={profilePictureUrl}
              alt="Profile Picture"
            />

            {/* Name & Info */}
            <div className="flex-1">
              <span className="text-green-600 dark:text-green-400 font-black text-[10px] uppercase tracking-widest bg-green-100 dark:bg-green-900/30 px-3 py-1.5 rounded-full shadow-sm inline-block mb-3">Verified NGO Partner</span>
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white tracking-tight">{user.organizationName || user.name || "NGO"}</h1>
              <p className="text-base font-medium text-gray-500 dark:text-slate-400 mt-1">{user.email}</p>
            </div>

            {/* Stats Cards */}
            <div className="flex gap-4 w-full md:w-auto">
              {[
                { label: "Total Campaigns", value: campaigns.length },
                { label: "Active Now", value: activeCampaigns },
                { label: "Total Raised", value: `NPR ${totalRaised.toLocaleString()}` },
              ].map(({ label, value }) => (
                <div key={label} className="flex-1 md:min-w-[120px] bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-[20px] p-4 shadow-[0_4px_20px_rgb(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] text-center transition-colors">
                  <div className="text-2xl font-black text-green-600 dark:text-green-400 leading-tight truncate">{value}</div>
                  <div className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mt-1">{label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Canvas & Tabbed Content */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-10 transition-colors duration-300 min-h-[50vh]">
        <div className="max-w-7xl mx-auto px-6">

          {/* Tabs */}
          <div className="flex gap-2 bg-white dark:bg-slate-800 rounded-[20px] p-2 shadow-sm border border-gray-100 dark:border-slate-700 mb-8 w-fit transition-colors">
            {["campaigns", "settings"].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} className={`px-6 py-2.5 rounded-[14px] font-black text-sm uppercase tracking-widest transition-all capitalize ${activeTab === tab ? "bg-green-600 text-white shadow-md" : "text-gray-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700"}`}>
                {tab === "campaigns" ? "My Campaigns" : "Settings"}
              </button>
            ))}
          </div>

          {/* Campaigns Tab */}
          <AnimatePresence mode="wait">
            {activeTab === "campaigns" && (
              <motion.div key="campaigns" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                {loading ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-700 border-t-green-600 rounded-full animate-spin mb-4"></div>
                      <p className="text-gray-500 dark:text-slate-400 font-bold animate-pulse">Loading campaigns...</p>
                    </div>
                  </div>
                ) : campaigns.length > 0 ? (
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {campaigns.map((campaign, index) => {
                      const pct = Math.min(Math.round((campaign.raised || 0) / (campaign.goal || 1) * 100), 100);
                      return (
                        <motion.div key={campaign._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} whileHover={{ y: -5 }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_4px_20px_rgb(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-700 p-6 transition-all">
                          <div className="flex items-start justify-between gap-3 mb-4">
                            <h3 className="font-black text-gray-900 dark:text-white leading-tight text-lg">{campaign.title}</h3>
                            <span className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-widest rounded-lg flex-shrink-0 ${campaign.status === "Active" ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" : "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400"}`}>{campaign.status}</span>
                          </div>
                          <div className="flex flex-wrap gap-2 mb-5 text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">
                            <span className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded-md">{campaign.category}</span>
                            <span>{new Date(campaign.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="mb-2 flex items-end justify-between">
                            <span className="text-xl font-black text-green-600 dark:text-green-400">NPR {(campaign.raised || 0).toLocaleString()}</span>
                            <span className="text-xs font-bold text-gray-400 dark:text-slate-500">of {(campaign.goal || 0).toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 shadow-inner">
                            <div className="h-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-400 shadow-sm" style={{ width: `${pct}%` }} />
                          </div>
                          <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 mt-2 uppercase tracking-widest">{pct}% funded</p>
                        </motion.div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white dark:bg-slate-800 rounded-[24px] p-16 text-center border border-gray-100 dark:border-slate-700 shadow-sm">
                    <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mx-auto mb-5">
                      <svg className="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                    </div>
                    <h3 className="text-xl font-black text-gray-900 dark:text-white mb-3">No campaigns yet</h3>
                    <p className="text-gray-500 dark:text-slate-400 font-medium mb-8">You haven't created any campaigns yet. Start making a difference today!</p>
                    <Link href="/ngo/campaigns/create" className="inline-flex items-center gap-2 px-8 py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg transition">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg> Create First Campaign
                    </Link>
                  </div>
                )}
              </motion.div>
            )}

            {/* Settings Tab */}
            {activeTab === "settings" && (
              <motion.div key="settings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="max-w-2xl space-y-6">
                {/* Messages */}
                <AnimatePresence>
                  {message.text && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className={`p-4 rounded-2xl border font-bold text-sm ${message.type === "success" ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/30 text-green-700 dark:text-green-400" : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/30 text-red-700 dark:text-red-400"}`}>
                      {message.text}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Profile Info Card */}
                <div className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm border border-gray-100 dark:border-slate-700 p-8 transition-colors">
                  <h3 className="font-black text-gray-900 dark:text-white text-lg mb-6 flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center text-green-600 dark:text-green-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    </div>
                    Organization Information
                  </h3>
                  <div className="space-y-5">
                    {[
                      { label: "Organization Name", key: "name", type: "text" },
                      { label: "Email Address", key: "email", type: "email" },
                      { label: "Contact Number", key: "phone", type: "tel" },
                    ].map(({ label, key, type }) => (
                      <div key={key}>
                        <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">{label}</label>
                        <input type={type} value={formData[key] || ""} onChange={(e) => setFormData({ ...formData, [key]: e.target.value })} className="w-full px-5 py-3.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white font-bold outline-none focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20 transition-all shadow-inner" />
                      </div>
                    ))}
                    <button onClick={handleProfileUpdate} className="px-8 py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg transition flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg> Save Changes
                    </button>
                  </div>
                </div>

                {/* Security Card */}
                <div className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm border border-gray-100 dark:border-slate-700 p-8 transition-colors">
                  <h3 className="font-black text-gray-900 dark:text-white text-lg mb-6 flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center text-amber-600 dark:text-amber-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                    </div>
                    Security Settings
                  </h3>
                  {!showPasswordForm ? (
                    <button onClick={() => setShowPasswordForm(true)} className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition">Change Password</button>
                  ) : (
                    <div className="space-y-5 bg-slate-50 dark:bg-slate-900/50 border border-gray-100 dark:border-slate-700 p-6 rounded-2xl">
                      {[
                        { label: "Current Password", key: "currentPassword", showKey: "current" },
                        { label: "New Password", key: "newPassword", showKey: "new" },
                        { label: "Confirm New Password", key: "confirmPassword", showKey: "confirm" },
                      ].map(({ label, key, showKey }) => (
                        <div key={key}>
                          <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">{label}</label>
                          <div className="relative group">
                            <input 
                              type={showPasswords[showKey] ? "text" : "password"} 
                              value={passwordData[key]} 
                              onChange={(e) => setPasswordData({ ...passwordData, [key]: e.target.value })} 
                              className="w-full pl-5 pr-12 py-3.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white font-bold outline-none focus:border-amber-500 dark:focus:border-amber-500 focus:ring-4 focus:ring-amber-100 dark:focus:ring-amber-900/20 transition-all shadow-inner" 
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasswords(prev => ({ ...prev, [showKey]: !prev[showKey] }))}
                              className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-amber-500 transition-colors"
                            >
                              {showPasswords[showKey] ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                              ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="flex gap-3 pt-2">
                        <button onClick={handlePasswordChange} className="flex-1 py-3.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl shadow-md transition">Update Password</button>
                        <button onClick={() => { setShowPasswordForm(false); setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" }); }} className="flex-1 py-3.5 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-300 font-bold rounded-xl transition">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
