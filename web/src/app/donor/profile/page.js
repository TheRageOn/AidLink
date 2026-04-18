"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { authAPI } from "@/lib/api";
import AidAssist from "@/components/AidAssist";
import DonorNavbar from "@/components/DonorNavbar";
import ImageModal from "@/components/ImageModal";

export default function DonorProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("donations");
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [profilePictureUrl, setProfilePictureUrl] = useState("");
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const fileInputRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    const user = JSON.parse(userData);
    if (user.role === "admin") { router.push("/admin/dashboard"); return; }
    if (user.role !== "donor") { router.push("/auth/login"); return; }
    
    setUser(user);
    if (user.profilePicture) setProfilePictureUrl(user.profilePicture);
    
    setFormData({ name: user.name || "", email: user.email || "", phone: user.phone || "" });

    const fetchUserDonations = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const response = await fetch("http://localhost:5000/api/donations/user", {
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        if (data.success && data.donations) setDonations(data.donations);
        else setDonations([]);
      } catch (error) {
        console.error("Error fetching donations:", error);
        setDonations([]);
      } finally { setLoading(false); }
    };
    fetchUserDonations();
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

  const handleProfileUpdate = () => {
    if (!formData.name || !formData.email) {
      setMessage({ type: 'error', text: 'Name and email are required' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }
    const updatedUser = { ...user, ...formData };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    setMessage({ type: 'success', text: 'Profile updated successfully!' });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handlePasswordChange = async () => {
    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setMessage({ type: 'error', text: 'All password fields are required' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }

    // Advanced Strength Validation
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasLower = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);

    if (newPassword.length < 8) {
      setMessage({ type: 'error', text: 'Password must be at least 8 characters long' });
    } else if (!hasUpper || !hasLower) {
      setMessage({ type: 'error', text: 'Include both uppercase and lowercase letters' });
    } else if (!hasNumber) {
      setMessage({ type: 'error', text: 'Include at least one number' });
    } else if (!hasSpecial) {
      setMessage({ type: 'error', text: 'Include at least one special character (!@#$%^&*)' });
    } else {
      try {
        const response = await authAPI.changePassword(passwordData);
        if (response.success) {
          setMessage({ type: 'success', text: 'Password updated successfully!' });
          setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
          // Note: Form stays open as requested
        } else {
          let errorMessage = 'Failed to change password.';
          if (response.error === 'Current password is incorrect.') {
            errorMessage = 'The current password you entered is incorrect.';
          } else if (response.error) {
            errorMessage = response.error;
          }
          setMessage({ type: 'error', text: errorMessage });
        }
      } catch (error) {
        console.error('Password change error:', error);
        setMessage({ type: 'error', text: 'Network error occurred. Please try again.' });
      }
    }
    setTimeout(() => setMessage({ type: '', text: '' }), 3500);
  };

  const handleProfilePictureUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please select an image file.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image size should be less than 5MB.' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      return;
    }
    try {
      setUploadingProfile(true);
      const response = await authAPI.updateProfilePicture(file);
      if (response.success) {
        setProfilePictureUrl(response.profilePicture);
        const updatedUser = { ...user, profilePicture: response.profilePicture };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
        setMessage({ type: 'success', text: 'Profile picture updated successfully!' });
      } else {
        setMessage({ type: 'error', text: response.error || 'Failed to update profile picture.' });
      }
    } catch (error) {
      console.error('Profile picture upload error:', error);
      setMessage({ type: 'error', text: 'Network error occurred. Please try again.' });
    } finally {
      setUploadingProfile(false);
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300 pb-20">
      <DonorNavbar />

      {/* Header */}
      <section className="bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a] pt-12 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row items-center md:items-start gap-8">
            <div className="relative" ref={menuRef}>
              <motion.div 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowPhotoMenu(!showPhotoMenu)}
                className="cursor-pointer relative"
              >
                {profilePictureUrl ? (
                  <img src={profilePictureUrl} alt="Profile" className="w-32 h-32 rounded-[24px] object-cover shadow-lg border border-gray-100 dark:border-slate-700" />
                ) : (
                  <div className="w-32 h-32 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-[24px] flex items-center justify-center text-5xl font-black shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] border border-blue-200 dark:border-blue-800/50">
                    {user.name?.charAt(0).toUpperCase() || "D"}
                  </div>
                )}
                
                <div className="absolute -bottom-2 -right-2 bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 rounded-lg p-2 transition shadow-md border border-gray-100 dark:border-slate-700">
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
                        <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        View Photo
                      </button>
                    )}
                    <button 
                      onClick={() => { fileInputRef.current.click(); setShowPhotoMenu(false); }}
                      className="w-full text-left px-4 py-3 text-sm font-bold text-gray-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 flex items-center gap-2 transition-colors"
                    >
                      <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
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
                <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-[24px] flex items-center justify-center pointer-events-none">
                  <div className="w-8 h-8 border-4 border-gray-200 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-500 rounded-full animate-spin"></div>
                </div>
              )}
            </div>
            
            <ImageModal 
              isOpen={showViewModal} 
              onClose={() => setShowViewModal(false)} 
              imageSrc={profilePictureUrl} 
              alt="Profile Picture" 
            />

            <div className="flex-1 text-center md:text-left">
              <span className="text-blue-600 dark:text-blue-400 font-black text-xs uppercase tracking-widest bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded-full mb-3 inline-block">Philanthropist</span>
              <h1 className="text-3xl md:text-5xl font-black text-blue-950 dark:text-white tracking-tight mt-1 mb-2">{user.name || "Donor"}</h1>
              <p className="text-gray-500 dark:text-slate-400 font-medium text-lg mb-6">{user.email}</p>
              
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                <div className="bg-slate-50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 rounded-[16px] px-6 py-4 shadow-sm text-gray-900 dark:text-white">
                  <div className="text-2xl font-black">{donations.length}</div>
                  <div className="text-[10px] uppercase tracking-widest text-gray-400 dark:text-slate-500 font-bold mt-1">Total Donations</div>
                </div>
                <div className="bg-blue-600 dark:bg-blue-500 border border-blue-700 dark:border-blue-600 rounded-[16px] px-6 py-4 shadow-md text-white">
                  <div className="text-2xl font-black">NPR {donations.reduce((sum, d) => sum + d.amount, 0).toLocaleString()}</div>
                  <div className="text-[10px] uppercase tracking-widest text-blue-200 dark:text-blue-100 font-bold mt-1">Total Contributed</div>
                </div>
              </div>
            </div>
            
            <div className="hidden md:block">
               <button onClick={() => setIsEditing(!isEditing)} className="px-6 py-3 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 font-bold border border-gray-200 dark:border-slate-700 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400 transition shadow-sm text-sm">
                 {isEditing ? "Cancel" : "Edit Profile"}
               </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Tabs & Content */}
      <section className="bg-slate-50 dark:bg-[#0f172a] pt-10 min-h-[500px] transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-6">
          
          <div className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm border border-gray-100 dark:border-slate-700 overflow-hidden transition-colors duration-300">
            <div className="flex border-b border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-900/50">
              <button
                onClick={() => setActiveTab("donations")}
                className={`flex-1 md:flex-none px-8 py-5 text-sm font-bold tracking-wide transition-all border-b-2 ${activeTab === "donations" ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400 bg-white dark:bg-slate-800" : "text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white border-transparent"}`}
              >
                Donation History
              </button>
              <button
                onClick={() => setActiveTab("settings")}
                className={`flex-1 md:flex-none px-8 py-5 text-sm font-bold tracking-wide transition-all border-b-2 ${activeTab === "settings" ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400 bg-white dark:bg-slate-800" : "text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white border-transparent"}`}
              >
                Security Settings
              </button>
            </div>

            {/* Donations Tab */}
            {activeTab === "donations" && (
              <div className="p-8">
                {loading ? (
                  <div className="text-center py-10">
                    <div className="inline-block w-8 h-8 border-4 border-gray-200 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-500 rounded-full animate-spin"></div>
                    <p className="text-gray-500 dark:text-slate-400 font-medium mt-4">Loading history...</p>
                  </div>
                ) : donations.length > 0 ? (
                  <div className="space-y-4">
                    {donations.map((donation, index) => (
                      <motion.div key={donation.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="bg-white dark:bg-slate-800 rounded-[20px] shadow-[0_2px_10px_rgba(0,0,0,0.02)] dark:shadow-none border border-gray-100 dark:border-slate-700 p-6 flex flex-col md:flex-row justify-between md:items-center gap-4 hover:border-gray-200 dark:hover:border-slate-600 hover:shadow-md transition-all duration-300">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                             <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center font-bold shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] border border-transparent dark:border-blue-800/30">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                             </div>
                             <div>
                               <h3 className="font-extrabold text-gray-900 dark:text-white leading-tight">{donation.campaign}</h3>
                               <p className="text-xs font-bold text-gray-400 dark:text-slate-500 mt-0.5">{donation.organization}</p>
                             </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-6 justify-between md:justify-end border-t md:border-t-0 border-gray-100 dark:border-slate-700 pt-3 md:pt-0">
                          <div>
                            <p className="text-[10px] uppercase font-bold tracking-widest text-gray-400 dark:text-slate-500 mb-1">{donation.date}</p>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 text-[10px] font-black uppercase tracking-wider rounded-md">{donation.paymentMethod}</span>
                              <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-md ${donation.status === 'Completed' || donation.status === 'Success' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'}`}>{donation.status}</span>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                             <div className="text-xl font-black text-gray-900 dark:text-white bg-gray-50 dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-gray-100 dark:border-slate-700/50 whitespace-nowrap">NPR {donation.amount.toLocaleString()}</div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 transition-colors">
                    <div className="text-6xl mb-6 opacity-30 dark:opacity-10 grayscale">🧾</div>
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2">No donations yet</h3>
                    <p className="text-gray-500 dark:text-slate-400 font-medium mb-6">You haven't made any donations yet. Start making a difference today!</p>
                    <Link href="/donor/explore" className="inline-block px-8 py-3.5 bg-blue-600 dark:bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-700 dark:hover:bg-blue-600 transition shadow-[0_8px_20px_rgba(37,99,235,0.2)] dark:shadow-none">Browse Campaigns</Link>
                  </div>
                )}
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === "settings" && (
              <div className="p-8">
                {message.text && (
                  <div className={`mb-8 p-4 rounded-xl font-bold flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/30' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/30'}`}>
                    <span>{message.text}</span>
                  </div>
                )}
                
                <div className="grid md:grid-cols-2 gap-12 text-left">
                  {/* Profile Edit */}
                  <div>
                    <h3 className="text-lg font-black text-gray-900 dark:text-white mb-5 relative pb-3 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-12 after:h-1 after:bg-blue-600 dark:after:bg-blue-500 after:rounded-full">Personal Information</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-2">Full Name</label>
                        <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full rounded-xl border border-gray-200 dark:border-slate-600 px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 dark:bg-slate-900 transition-colors" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-2">Email Address</label>
                        <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full rounded-xl border border-gray-200 dark:border-slate-600 px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 dark:bg-slate-900 transition-colors" />
                      </div>
                      <div>
                        <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-2">Phone Number</label>
                        <input type="tel" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full rounded-xl border border-gray-200 dark:border-slate-600 px-4 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 dark:bg-slate-900 transition-colors" />
                      </div>
                      <button onClick={handleProfileUpdate} className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition shadow-md mt-2">Save Changes</button>
                    </div>
                  </div>

                  {/* Password Edit */}
                  <div>
                    <h3 className="text-lg font-black text-gray-900 dark:text-white mb-5 relative pb-3 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-12 after:h-1 after:bg-blue-600 dark:after:bg-slate-500 after:rounded-full">Security Matrix</h3>
                    {!showPasswordForm ? (
                      <button onClick={() => setShowPasswordForm(true)} className="w-full py-3.5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 hover:border-gray-300 dark:hover:border-slate-600 text-gray-700 dark:text-slate-300 rounded-xl font-bold transition shadow-sm">Change Password</button>
                    ) : (
                      <div className="space-y-4">
                        {[
                          { label: "Current Password", key: "currentPassword", showKey: "current" },
                          { label: "New Password", key: "newPassword", showKey: "new" },
                          { label: "Confirm New Password", key: "confirmPassword", showKey: "confirm" },
                        ].map(({ label, key, showKey }) => (
                          <div key={key}>
                            <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-2">{label}</label>
                            <div className="relative group">
                              <input 
                                type={showPasswords[showKey] ? "text" : "password"} 
                                value={passwordData[key]} 
                                onChange={(e) => setPasswordData({...passwordData, [key]: e.target.value})} 
                                className="w-full rounded-xl border border-gray-200 dark:border-slate-600 pl-4 pr-12 py-3 text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 dark:bg-slate-900 transition-colors shadow-sm" 
                              />
                              <button
                                type="button"
                                onClick={() => setShowPasswords(prev => ({ ...prev, [showKey]: !prev[showKey] }))}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-blue-500 transition-colors"
                              >
                                {showPasswords[showKey] ? (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                )}
                              </button>
                            </div>
                          </div>
                        ))}
                        <div className="flex gap-3 pt-2">
                          <button onClick={handlePasswordChange} className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition shadow-md">Update</button>
                          <button onClick={() => { setShowPasswordForm(false); setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" }); }} className="px-5 py-3.5 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-300 rounded-xl font-bold transition">Cancel</button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
