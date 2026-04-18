"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import AidAssist from "@/components/AidAssist";
import { campaignsAPI } from "@/lib/api";
import { ErrorState, CampaignNotFoundState, LoadingState } from "@/components/ErrorStates";
import NGONavbar from "@/components/NGONavbar";

export default function NGOCampaignDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    
    const userObj = JSON.parse(userData);
    if (userObj.role === "admin") { router.push("/admin/dashboard"); return; }
    if (userObj.role !== "ngo") { router.push("/auth/login"); return; }
    
    setUser(userObj);

    const fetchCampaign = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await campaignsAPI.getById(params.id);
        if (response.success && response.campaign) {
          setCampaign(response.campaign);
        } else {
          setError('not_found');
        }
      } catch (error) {
        console.error("Error fetching campaign:", error);
        if (error.response?.status === 404) setError('not_found');
        else setError('general');
      } finally {
        setLoading(false);
      }
    };

    fetchCampaign();
  }, [params.id, router]);

  const handleRetry = () => window.location.reload();

  if (loading) return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <NGONavbar />
      <div className="flex items-center justify-center h-[80vh]">
         <div className="flex flex-col items-center">
            <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-700 border-t-emerald-600 dark:border-t-emerald-500 rounded-full animate-spin mb-4"></div>
            <p className="text-gray-500 dark:text-slate-400 font-semibold tracking-wide animate-pulse text-sm">Loading campaign details...</p>
         </div>
      </div>
      <AidAssist />
    </div>
  );

  if (error === 'not_found' || !campaign) return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300">
      <NGONavbar />
      <CampaignNotFoundState />
      <AidAssist />
    </div>
  );

  const transformedCampaign = {
    ...campaign,
    image: campaign.image 
      ? (campaign.image.startsWith('data:') ? campaign.image : (campaign.image.startsWith('http') ? campaign.image : `http://localhost:5000${campaign.image}`))
      : "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800",
    date: new Date(campaign.createdAt).toLocaleDateString(),
    raised: campaign.raised || 0,
    goal: campaign.goal,
    donors: campaign.donors || 0,
  };

  const percentage = Math.min(Math.round((transformedCampaign.raised / transformedCampaign.goal) * 100), 100);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <NGONavbar />

      {/* Dashboard Hero - Optimized Height */}
      <section className="bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/20 dark:to-[#0f172a] pt-6 pb-8 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <Link href="/ngo/campaigns" className="inline-flex items-center gap-2 text-[10px] font-black text-gray-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 uppercase tracking-widest">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
              Manage Campaigns
            </Link>
            
            <div className="flex items-center gap-3">
               <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/40 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/50 shadow-sm">Manager View</span>
               <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border border-transparent shadow-sm ${transformedCampaign.status === 'Active' ? 'bg-green-600 text-white' : 'bg-gray-600 text-white'}`}>
                  {transformedCampaign.status || "Active"}
               </span>
            </div>
          </div>

          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl">
             <h1 className="text-2xl md:text-3xl font-black text-gray-900 dark:text-white tracking-tight leading-tight mb-3">{transformedCampaign.title}</h1>
             <p className="text-xs font-bold text-gray-500 dark:text-slate-400 flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5 uppercase tracking-wider"><svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>{transformedCampaign.location}</span>
                <span className="flex items-center gap-1.5 uppercase tracking-wider"><svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>{transformedCampaign.date}</span>
             </p>
          </motion.div>
        </div>
      </section>

      {/* Metrics Dashboard - Compact Cards */}
      <section className="bg-white dark:bg-[#0f172a] -mt-6 pt-0 pb-6 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="bg-white dark:bg-slate-800/80 p-5 rounded-[20px] shadow-[0_10px_40px_rgba(0,0,0,0.02)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.2)] border border-gray-100 dark:border-slate-700/50 flex flex-col gap-1 backdrop-blur-xl transition-colors">
                 <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-0.5">Funds Raised</span>
                 <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">NPR {transformedCampaign.raised.toLocaleString()}</h2>
                 <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500">Goal: NPR {transformedCampaign.goal.toLocaleString()}</p>
                 <div className="w-full bg-emerald-50 dark:bg-emerald-900/20 h-1.5 rounded-full mt-3 overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 1.5, ease: "easeOut" }} className="bg-emerald-500 h-full rounded-full" />
                 </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-slate-800/80 p-5 rounded-[20px] shadow-[0_10px_40px_rgba(0,0,0,0.02)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.2)] border border-gray-100 dark:border-slate-700/50 flex flex-col gap-1 backdrop-blur-xl transition-colors">
                 <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-0.5">No. of Donors</span>
                 <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">{transformedCampaign.donors}</h2>
                 <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500">Verified Contributors</p>
                 <div className="flex -space-x-1.5 mt-3">
                    {[1,2,3].map(i => <div key={i} className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-800 bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center text-[8px] font-bold text-emerald-700 dark:text-emerald-300">●</div>)}
                 </div>
              </motion.div>

              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-slate-800/80 p-5 rounded-[20px] shadow-[0_10px_40px_rgba(0,0,0,0.02)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.2)] border border-gray-100 dark:border-slate-700/50 flex flex-col gap-1 backdrop-blur-xl transition-colors">
                 <span className="text-[9px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-0.5">Category</span>
                 <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight mt-0.5">{transformedCampaign.category}</h2>
                 <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500">Field of Operation</p>
                 <div className="flex items-center gap-2 mt-3 text-emerald-600 dark:text-emerald-400 font-black text-[9px] uppercase tracking-tighter">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    Verified Mission
                 </div>
              </motion.div>
           </div>
        </div>
      </section>

      {/* Content Grid - Reduced Spacing */}
      <section className="bg-slate-50/50 dark:bg-[#0f172a] py-6 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
           <div className="grid lg:grid-cols-3 gap-8">
              
              {/* Left Column: Media & Story */}
              <div className="lg:col-span-2 space-y-6">
                 {/* Main Image Viewport - Compacted Height */}
                 <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="relative h-[250px] md:h-[320px] rounded-[24px] overflow-hidden shadow-xl border-4 border-white dark:border-slate-800 group transition-colors">
                    <img src={transformedCampaign.image} alt={transformedCampaign.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent transition-opacity" />
                 </motion.div>

                 {/* Campaign Narrative - Compact Padding */}
                 <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-slate-800 p-6 md:p-8 rounded-[24px] shadow-sm border border-gray-100 dark:border-slate-700/80 transition-colors">
                    <div className="flex items-center gap-2 mb-6">
                       <span className="w-1 h-6 bg-emerald-500 rounded-full" />
                       <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Executive Summary</h3>
                    </div>
                    <div className="prose prose-emerald prose-base dark:prose-invert max-w-none text-gray-700 dark:text-slate-300 font-medium leading-relaxed">
                       <p className="whitespace-pre-wrap">{transformedCampaign.description}</p>
                       {transformedCampaign.fullDescription && transformedCampaign.fullDescription !== transformedCampaign.description && (
                         <div className="mt-6 pt-6 border-t border-gray-100 dark:border-slate-700/50 font-normal italic text-gray-500 dark:text-slate-400 text-sm">
                            Legacy Documentation:
                            <div className="mt-3 not-italic text-gray-700 dark:text-slate-300" dangerouslySetInnerHTML={{ __html: transformedCampaign.fullDescription.replace(/\n/g, '<br>') }} />
                         </div>
                       )}
                    </div>
                 </motion.div>
              </div>

              {/* Right Column: Configuration Sidebar - Tightened */}
              <div className="space-y-6">
                 <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="bg-white dark:bg-slate-800 p-6 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] border border-gray-100 dark:border-slate-700 sticky top-28 transition-colors">
                    <div className="flex items-center gap-2 mb-5">
                       <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                       <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-900 dark:text-white">Technical Metadata</h3>
                    </div>

                    <div className="space-y-3 pt-1">
                       <div className="flex justify-between text-[10px] font-bold py-2.5 border-b border-gray-50 dark:border-slate-700/50"><span className="text-gray-500 uppercase">Category Axis</span><span className="text-gray-900 dark:text-white">{transformedCampaign.category}</span></div>
                       <div className="flex justify-between text-[10px] font-bold py-2.5 border-b border-gray-50 dark:border-slate-700/50"><span className="text-gray-500 uppercase">Priority Level</span><span className={transformedCampaign.urgency === 'HIGH' ? 'text-red-600' : 'text-emerald-600'}>{transformedCampaign.urgency}</span></div>
                       <div className="flex justify-between text-[10px] font-bold py-2.5"><span className="text-gray-500 uppercase">Deployment</span><span className="text-gray-900 dark:text-white">{transformedCampaign.location}</span></div>
                    </div>
                 </motion.div>

                 {/* Manager Insight Card - Compact */}
                 <div className="bg-emerald-600 rounded-[24px] p-6 text-white shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-emerald-500 rounded-full opacity-40 blur-2xl group-hover:scale-110 transition-transform duration-700" />
                    <h4 className="text-base font-black tracking-tight mb-1.5 relative z-10">Manager Insight</h4>
                    <p className="text-[10px] font-medium text-emerald-50 relative z-10 opacity-80 leading-relaxed uppercase tracking-wider">
                       Executive oversight active. All metrics are live and reflect global donor interactions.
                    </p>
                 </div>
              </div>
           </div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
