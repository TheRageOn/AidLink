"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import AidAssist from "@/components/AidAssist";
import NGONavbar from "@/components/NGONavbar";

export default function CreateCampaignPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: "", description: "", category: "", location: "", goal: "", urgency: "MEDIUM", image: null
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    
    const user = JSON.parse(userData);
    if (user.role === "admin") { router.push("/admin/dashboard"); return; }
    if (user.role !== "ngo") { router.push("/auth/login"); return; }
  }, [router]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const handleFileChange = (e) => setFormData({ ...formData, image: e.target.files[0] });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Client-side word count validation
    const descWords = formData.description.trim().split(/\s+/).filter(w => w.length > 0).length;
    const titleWords = formData.title.trim().split(/\s+/).filter(w => w.length > 0).length;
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
      setLoading(false);
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("title", formData.title);
      formDataToSend.append("description", formData.description);
      formDataToSend.append("category", formData.category);
      formDataToSend.append("location", formData.location);
      formDataToSend.append("goal", formData.goal);
      formDataToSend.append("urgency", formData.urgency);
      if (formData.image) formDataToSend.append("image", formData.image);

      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/campaigns", {
        method: "POST", headers: { Authorization: `Bearer ${token}` }, body: formDataToSend,
      });

      const data = await response.json();
      if (response.ok && data.success) {
        alert("Campaign created successfully! It is now visible to donors.");
        router.push("/ngo/campaigns");
      } else throw new Error(data.message || "Failed to create campaign");
    } catch (error) {
      console.error("Error creating campaign:", error);
      alert(`Error: ${error.message || "Failed to create campaign. Please try again."}`);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <NGONavbar />

      {/* Hero Header */}
      <section className="bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-[#0f172a] pt-8 pb-10 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-6">
          <Link href="/ngo/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 mb-6 transition-colors bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-gray-100 dark:border-slate-700/50">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
            Cancel Genesis
          </Link>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
             <span className="text-green-600 dark:text-green-400 font-black text-[10px] uppercase tracking-widest bg-green-100 dark:bg-green-900/30 px-3 py-1.5 rounded-full shadow-sm self-start">Campaign Setup</span>
             <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white tracking-tight">Initiate New Campaign Structure</h1>
             <p className="text-sm font-medium text-gray-500 dark:text-slate-400 max-w-2xl">
               Detail your organization's newest aid objective here. All parameters will be verified upon processing.
             </p>
          </motion.div>
        </div>
      </section>

      {/* Canvas & Form */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-8 transition-colors duration-300 min-h-[50vh]">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-700 p-6 md:p-10 transition-colors">
            
            <form onSubmit={handleSubmit} className="space-y-6">
              
              <div>
                    <div className="flex justify-between items-center mb-2">
                       <label className="text-gray-900 dark:text-white font-black text-xs uppercase tracking-widest pl-1">Campaign Title</label>
                       <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${formData.title.trim().split(/\s+/).filter(w => w.length > 0).length > 14 ? 'bg-red-100 text-red-600' : 'bg-gray-100 dark:bg-slate-700 text-gray-500'}`}>
                          {formData.title.trim().split(/\s+/).filter(w => w.length > 0).length} / 14 words
                       </span>
                    </div>
                    <input 
                      type="text" 
                      value={formData.title} 
                      onChange={(e) => {
                        setFormData({...formData, title: e.target.value});
                        if (errors.title) setErrors({...errors, title: ""});
                      }} 
                      placeholder="e.g., Immediate Disaster Relief in Kathmandu"
                      className={`w-full px-5 py-4 border-2 rounded-xl bg-white dark:bg-slate-900 text-gray-900 dark:text-white font-medium outline-none transition-all ${errors.title ? 'border-red-500 focus:ring-red-100 dark:focus:ring-red-900/20' : 'border-gray-200 dark:border-slate-700 focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20'}`} 
                    />
                    {errors.title && (
                      <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-red-500 text-[11px] font-bold mt-2 ml-1">
                        {errors.title}
                      </motion.p>
                    )}
                  </div>

              <div>
                <div className="flex justify-between items-end mb-2">
                  <label className="block text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400">Campaign Description</label>
                  <span className={`text-[10px] font-bold ${formData.description.trim().split(/\s+/).filter(w => w.length > 0).length < 20 ? 'text-amber-500' : 'text-green-500'}`}>
                    {formData.description.trim().split(/\s+/).filter(w => w.length > 0).length} / 20 words min
                  </span>
                </div>
                <textarea 
                  name="description" 
                  value={formData.description} 
                  onChange={handleChange} 
                  required 
                  rows={8} 
                  placeholder="Tell the story of your mission in detail (minimum 20 words)..." 
                  className={`w-full px-5 py-3.5 border rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-600 font-medium outline-none transition-all resize-y shadow-inner ${errors.description ? 'border-red-500 focus:ring-red-100 dark:focus:ring-red-900/20' : 'border-gray-200 dark:border-slate-700 focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20'}`} 
                />
                {errors.description && (
                  <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-red-500 text-[11px] font-bold mt-2 ml-1">
                    {errors.description}
                  </motion.p>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-2">Classification Axis</label>
                  <select name="category" value={formData.category} onChange={handleChange} required className="w-full px-5 py-3.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white font-bold outline-none focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20 transition-all shadow-inner appearance-none cursor-pointer">
                    <option value="" disabled className="text-gray-400">Select Parameter</option>
                    <option value="Disaster Relief">Disaster Relief</option><option value="Education">Education</option><option value="Healthcare">Healthcare</option><option value="Basic Needs">Basic Needs</option><option value="Infrastructure">Infrastructure</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-2">Deployment Location</label>
                  <input type="text" name="location" value={formData.location} onChange={handleChange} required placeholder="e.g., Kathmandu Coordinates..." className="w-full px-5 py-3.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-600 font-bold outline-none focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20 transition-all shadow-inner" />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-2">Budget Objective (NPR)</label>
                  <input type="number" name="goal" value={formData.goal} onChange={handleChange} required placeholder="500000" className="w-full px-5 py-3.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-600 font-bold outline-none focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20 transition-all shadow-inner" />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-2">Priority Level</label>
                  <select name="urgency" value={formData.urgency} onChange={handleChange} required className="w-full px-5 py-3.5 border border-gray-200 dark:border-slate-700 rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white font-bold outline-none focus:border-green-500 dark:focus:border-green-500 focus:ring-4 focus:ring-green-100 dark:focus:ring-green-900/20 transition-all shadow-inner appearance-none cursor-pointer">
                    <option value="LOW">Low Level</option><option value="MEDIUM">Medium Base</option><option value="HIGH">High Criticality</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase tracking-widest text-gray-500 dark:text-slate-400 mb-2">Media Upload</label>
                <div className="border-2 border-dashed border-gray-300 dark:border-slate-600 hover:border-green-500 dark:hover:border-green-500 transition-colors bg-gray-50 dark:bg-slate-900/50 rounded-xl p-8 text-center grid place-items-center cursor-pointer relative">
                  <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" required />
                  <svg className="w-10 h-10 text-gray-400 dark:text-slate-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                  <span className="text-gray-900 dark:text-white font-black text-sm">Upload Context Image</span>
                  <span className="text-xs text-gray-500 dark:text-slate-400 mt-1">Accepting Standard Media (PNG, JPG)</span>
                  {formData.image && <span className="mt-3 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-3 py-1 font-bold text-xs rounded-full shadow-sm z-10 pointer-events-none">Captured: {formData.image.name}</span>}
                </div>
              </div>

              <div className="border-t border-gray-100 dark:border-slate-700 pt-6 mt-6 flex flex-col md:flex-row gap-4">
                <button type="button" onClick={() => router.back()} disabled={loading} className="flex-1 px-5 py-4 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-300 font-bold rounded-xl transition disabled:opacity-50 tracking-wide text-sm">Cancel Sequence</button>
                <button type="submit" disabled={loading} className="flex-1 px-5 py-4 bg-green-600 text-white font-black rounded-xl hover:bg-green-700 dark:hover:bg-green-500 transition shadow-[0_8px_20px_rgba(22,163,74,0.2)] dark:shadow-[0_8px_30px_rgba(22,163,74,0.3)] disabled:opacity-50 tracking-wide text-sm flex justify-center items-center gap-2">
                   {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span> : <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> Initialize Campaign</>}
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
