"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import AidAssist from "@/components/AidAssist";
import NGONavbar from "@/components/NGONavbar";

export default function ManageCampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [formData, setFormData] = useState({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errors, setErrors] = useState({});
  const ITEMS_PER_PAGE = 5;

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    
    const user = JSON.parse(userData);
    if (user.role === "admin") { router.push("/admin/dashboard"); return; }
    if (user.role !== "ngo") { router.push("/auth/login"); return; }

    const fetchCampaigns = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`http://localhost:5000/api/campaigns?ngoId=${user._id}&page=${page}&limit=${ITEMS_PER_PAGE}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        
        if (data.success && data.campaigns) {
          const ngoCampaigns = data.campaigns.map((campaign) => ({
            id: campaign._id,
            title: campaign.title,
            image: campaign.image,
            description: campaign.description,
            fullDescription: campaign.fullDescription,
            category: campaign.category,
            location: campaign.location,
            urgency: campaign.urgency,
            goal: campaign.goal,
            raised: campaign.raised || 0,
            donors: campaign.donors || 0,
            status: campaign.status,
            date: new Date(campaign.createdAt).toLocaleDateString(),
          }));
          setCampaigns(ngoCampaigns);
          setTotalPages(data.pagination?.totalPages || 1);
          setTotalItems(data.pagination?.totalCampaigns || 0);
          return;
        }
      } catch (error) { console.error("Error fetching campaigns:", error); }
      finally { setLoading(false); }
    };
    
    fetchCampaigns();
  }, [router, page]);

  const handleDeleteCampaign = async (campaignId) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:5000/api/campaigns/${campaignId}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      
      if (data.success) {
        setCampaigns(campaigns.filter(c => c.id !== campaignId));
        setDeleteConfirm(null);
        alert("Campaign deleted successfully!");
      } else alert(data.message || "Failed to delete campaign");
    } catch (error) { alert("Error deleting campaign. Please try again."); } 
    finally { setLoading(false); }
  };

  const handleEditCampaign = (campaign) => {
    setEditingCampaign(campaign.id);
    setErrors({});
    setFormData({
      title: campaign.title, 
      description: campaign.description, 
      category: campaign.category, 
      location: campaign.location, 
      urgency: campaign.urgency, 
      goal: campaign.goal,
    });
  };

  const handleSaveEdit = async (campaignId) => {
    const descWords = (formData.description || "").trim().split(/\s+/).filter(w => w.length > 0).length;
    const titleWords = (formData.title || "").trim().split(/\s+/).filter(w => w.length > 0).length;
    let hasError = false;
    const newErrors = {};

    if (descWords < 20) {
      newErrors.description = `Description is too short (${descWords} words). Please provide at least 20 words.`;
      hasError = true;
    }

    if (titleWords > 14) {
      newErrors.title = `Title is too long (${titleWords} words). Please keep it under 14 words.`;
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:5000/api/campaigns/${campaignId}`, {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(formData),
      });
      const data = await response.json();
      
      if (data.success) {
        setCampaigns(campaigns.map(c => c.id === campaignId ? { ...c, ...formData } : c));
        setEditingCampaign(null);
        setFormData({});
        alert("Campaign updated successfully!");
      } else alert(data.message || "Failed to update campaign");
    } catch (error) { alert("Error updating campaign."); } 
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <NGONavbar />

      {/* Hero Header */}
      <section className="bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-[#0f172a] pt-12 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex flex-col gap-4">
               <span className="text-green-600 dark:text-green-400 font-black text-[10px] uppercase tracking-widest bg-green-100 dark:bg-green-900/30 px-3 py-1.5 rounded-full shadow-sm self-start">NGO Operations</span>
               <h1 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tight">
                 Manage Campaigns
               </h1>
               <p className="text-lg font-medium text-gray-500 dark:text-slate-400 max-w-2xl mt-1">
                 Review active missions, edit operational details, or close out completed objectives.
               </p>
            </div>

            {/* Create Campaign CTA */}
            <Link
              href="/ngo/campaigns/create"
              className="group flex-shrink-0 flex items-center gap-3 px-6 py-4 bg-green-600 hover:bg-green-700 dark:hover:bg-green-500 text-white font-bold rounded-[20px] shadow-[0_8px_20px_rgba(22,163,74,0.25)] dark:shadow-[0_8px_30px_rgba(22,163,74,0.35)] transition-all duration-200 hover:-translate-y-0.5 self-end md:self-auto"
            >
              <div className="w-9 h-9 bg-white/20 group-hover:bg-white/30 rounded-xl flex items-center justify-center transition-colors flex-shrink-0">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>
              </div>
              <span className="text-base tracking-wide">New Campaign</span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Canvas & Content */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-12 transition-colors duration-300 min-h-[50vh]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="space-y-6">
            {campaigns.map((campaign) => {
              const percentage = Math.min(Math.round((campaign.raised / campaign.goal) * 100), 100);
              return (
                <motion.div
                  key={campaign.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-700 transition-colors ${editingCampaign === campaign.id ? 'p-8 md:p-10' : 'p-6 md:p-8'}`}
                >
                  {/* Delete Confirmation Modal */}
                  <AnimatePresence>
                    {deleteConfirm === campaign.id && (
                      <div className="fixed inset-0 bg-gray-900/60 dark:bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white dark:bg-slate-900 rounded-[24px] p-8 max-w-md w-full shadow-2xl border border-gray-100 dark:border-slate-700 text-center">
                          <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-5 text-red-500">
                             <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </div>
                          <h3 className="text-xl font-black text-gray-900 dark:text-white mb-3">Delete Campaign?</h3>
                          <p className="text-sm font-medium text-gray-500 dark:text-slate-400 mb-8 leading-relaxed">
                            This action cannot be undone. All descriptive data and routing will be permanently removed from the public portal.
                          </p>
                          <div className="flex flex-col sm:flex-row gap-3">
                            <button onClick={() => setDeleteConfirm(null)} disabled={loading} className="flex-1 px-5 py-3.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold rounded-xl transition disabled:opacity-50">Cancel</button>
                            <button onClick={() => handleDeleteCampaign(campaign.id)} disabled={loading} className="flex-1 px-5 py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition shadow-lg disabled:opacity-50">
                              {loading ? "Deleting..." : "Erase Permanent"}
                            </button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>

                  {/* Edit Mode */}
                  {editingCampaign === campaign.id ? (
                    <div className="space-y-6">
                      <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-slate-700">
                        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center">
                           <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </div>
                        <div>
                           <h3 className="text-2xl font-black text-gray-900 dark:text-white">Edit Campaign Parameters</h3>
                           <p className="text-sm font-medium text-gray-500 dark:text-slate-400">Modify operational specifics for this active goal.</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <div className="flex justify-between items-center mb-2">
                             <label className="text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">Campaign Title</label>
                             <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${(formData.title || "").trim().split(/\s+/).filter(w => w.length > 0).length > 14 ? 'bg-red-100 text-red-600' : 'bg-gray-100 dark:bg-slate-700 text-gray-400'}`}>
                                {(formData.title || "").trim().split(/\s+/).filter(w => w.length > 0).length} / 14 words
                             </span>
                          </div>
                          <input 
                            type="text" 
                            value={formData.title} 
                            onChange={(e) => {
                              setFormData({...formData, title: e.target.value});
                              if (errors.title) setErrors({...errors, title: ""});
                            }} 
                            className={`w-full px-5 py-4 border-2 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white font-bold outline-none transition-all ${errors.title ? 'border-red-500 focus:ring-red-100 dark:focus:ring-red-900/20' : 'border-gray-200 dark:border-slate-700 focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20'}`} 
                          />
                          {errors.title && (
                            <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-red-500 text-[10px] font-bold mt-2 ml-1">
                              {errors.title}
                            </motion.p>
                          )}
                        </div>
                        
                        <div>
                          <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">Category</label>
                          <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} className="w-full px-5 py-4 border-2 border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900/50 text-gray-600 dark:text-slate-400 font-bold outline-none cursor-not-allowed" disabled>
                            <option value="Disaster Relief">Disaster Relief</option><option value="Education">Education</option><option value="Healthcare">Healthcare</option>
                          </select>
                        </div>
                        
                        <div>
                          <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">Location</label>
                          <input type="text" value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} className="w-full px-5 py-4 border-2 border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900/50 text-gray-600 dark:text-slate-400 font-bold outline-none cursor-not-allowed" disabled />
                        </div>
                        
                        <div>
                          <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">Goal Amount (NPR)</label>
                          <input type="number" value={formData.goal || ''} onChange={(e) => setFormData({...formData, goal: e.target.value ? parseInt(e.target.value) || 0 : ''})} className="w-full px-5 py-4 border-2 border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900/50 text-gray-600 dark:text-slate-400 font-bold outline-none cursor-not-allowed" disabled />
                        </div>
                        
                        <div>
                          <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">Urgency Priority</label>
                          <select value={formData.urgency} onChange={(e) => setFormData({...formData, urgency: e.target.value})} className="w-full px-5 py-4 border-2 border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white font-bold outline-none focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20 transition-all">
                            <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option>
                          </select>
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between items-end mb-2">
                          <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">Campaign Description</label>
                          <span className={`text-[10px] font-bold ${(formData.description || "").trim().split(/\s+/).filter(w => w.length > 0).length < 20 ? 'text-amber-500' : 'text-green-500'}`}>
                            {(formData.description || "").trim().split(/\s+/).filter(w => w.length > 0).length} / 20 words min
                          </span>
                        </div>
                        <textarea 
                          value={formData.description} 
                          onChange={(e) => {
                            setFormData({...formData, description: e.target.value});
                            if (errors.description) setErrors({...errors, description: ""});
                          }} 
                          rows={10} 
                          className={`w-full px-5 py-4 border-2 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white font-medium outline-none transition-all resize-y ${errors.description ? 'border-red-500 focus:ring-red-100 dark:focus:ring-red-900/20' : 'border-gray-200 dark:border-slate-700 focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20'}`} 
                        />
                        {errors.description && (
                          <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-red-500 text-[11px] font-bold mt-2 ml-1">
                            {errors.description}
                          </motion.p>
                        )}
                      </div>
                      
                      <div className="flex flex-col sm:flex-row gap-3 justify-end pt-6">
                        <button onClick={() => setEditingCampaign(null)} disabled={loading} className="px-6 py-4 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-300 font-bold rounded-xl transition disabled:opacity-50">Cancel Edits</button>
                        <button onClick={() => handleSaveEdit(campaign.id)} disabled={loading} className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition shadow-lg disabled:opacity-50 flex items-center justify-center gap-2">
                           {loading ? <span className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span> : <><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg> Save Updates</>}
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Normal View: Professional Horizontal Card */
                    <div className="flex flex-col md:flex-row h-full">
                      {/* Left: Campaign Image (Horizontal Layout) */}
                      <div className="md:w-[280px] h-[200px] md:h-auto relative overflow-hidden flex-shrink-0 group/img">
                        <img 
                          src={campaign.image} 
                          alt={campaign.title} 
                          className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />
                        
                        {/* Status Overlay for Image */}
                        <div className="absolute top-4 left-4 flex flex-col gap-2">
                           <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg shadow-sm ${
                             campaign.status === "Active" ? "bg-green-600 text-white" : "bg-gray-600 text-white"
                           }`}>
                             {campaign.status}
                           </span>
                        </div>
                      </div>

                      {/* Right: Content Section */}
                      <div className="flex-1 p-6 md:p-8 flex flex-col">
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              {campaign.urgency === 'HIGH' && (
                                <span className="px-2 py-0.5 text-[9px] font-black uppercase tracking-tight rounded-md bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800/30">
                                  High Priority
                                </span>
                              )}
                              <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest">{campaign.category}</span>
                            </div>
                            <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white mb-2 leading-tight group-hover:text-green-600 transition-colors">{campaign.title}</h3>
                            <div className="flex items-center gap-4 text-[11px] font-bold text-gray-400 dark:text-slate-500">
                              <span className="flex items-center gap-1.5"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg> {campaign.location}</span>
                              <span className="flex items-center gap-1.5"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> Launched {campaign.date}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Link 
                              href={`/ngo/campaigns/${campaign.id}`}
                              className="p-2.5 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 rounded-xl transition border border-emerald-100 dark:border-emerald-800/30 group/view"
                              title="Management View"
                            >
                              <svg className="w-5 h-5 transition-transform group-hover/view:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                            </Link>
                            <button 
                              onClick={() => handleEditCampaign(campaign)} 
                              className="p-2.5 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-xl transition border border-blue-100 dark:border-blue-800/30"
                              title="Edit Specifications"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                            </button>
                            <button 
                              onClick={() => setDeleteConfirm(campaign.id)} 
                              className="p-2.5 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-xl transition border border-red-100 dark:border-red-800/30"
                              title="Delete Campaign"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </button>
                          </div>
                        </div>

                        {/* Progress Section */}
                        <div className="mt-auto">
                          <div className="flex items-end justify-between mb-3">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-0.5">Fundraising Progress</span>
                              <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-green-700 dark:text-green-500 tracking-tight">NPR {campaign.raised.toLocaleString()}</span>
                                <span className="text-xs font-bold text-gray-400 dark:text-slate-600">of {campaign.goal.toLocaleString()} goal</span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end">
                               <span className="text-xl font-black text-gray-900 dark:text-white leading-none">{percentage}%</span>
                               <span className="text-[9px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-tighter">{campaign.donors} Donors</span>
                            </div>
                          </div>
                          
                          <div className="relative w-full h-2.5 bg-gray-100 dark:bg-slate-700/50 rounded-full overflow-hidden shadow-inner border border-gray-200/50 dark:border-slate-700">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${percentage}%` }}
                              transition={{ duration: 1.5, ease: "easeOut" }}
                              className={`absolute top-0 left-0 h-full rounded-full shadow-sm ${
                                percentage >= 100 
                                  ? 'bg-gradient-to-r from-emerald-500 to-green-500' 
                                  : 'bg-gradient-to-r from-green-500 to-emerald-400'
                              }`} 
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 py-8">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1 || loading}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-all shadow-sm"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                </button>
                
                {[...Array(totalPages)].map((_, i) => (
                  <button
                    key={i + 1}
                    onClick={() => setPage(i + 1)}
                    className={`w-10 h-10 rounded-xl font-bold transition-all shadow-sm ${
                      page === i + 1
                        ? "bg-green-600 text-white shadow-green-200 dark:shadow-green-900/20"
                        : "bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || loading}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-all shadow-sm"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            )}
            
            {campaigns.length === 0 && !loading && (
               <div className="py-20 text-center">
                  <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg className="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  </div>
                  <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2">No active campaigns formulated</h2>
                  <p className="text-gray-500 dark:text-slate-400 font-medium max-w-md mx-auto mb-8">You haven't initiated any resource collection models yet. Start your first campaign to assemble funding.</p>
                  <Link href="/ngo/campaigns/create" className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg transition inline-flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg> Initialize Campaign
                  </Link>
               </div>
            )}
          </div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
