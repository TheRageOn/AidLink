"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import AidAssist from "@/components/AidAssist";
import { campaignsAPI } from "@/lib/api";
import { ErrorState, CampaignNotFoundState, LoadingState } from "@/components/ErrorStates";
import DonorNavbar from "@/components/DonorNavbar";

export default function CampaignDetailPage() {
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
    if (userObj.role !== "donor") { router.push("/auth/login"); return; }
    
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
        if (error.message?.includes('Network Error') || error.code === 'NETWORK_ERROR') {
          setError('network');
        } else if (error.response?.status === 404) {
          setError('not_found');
        } else {
          setError('general');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCampaign();
  }, [params.id, router]);

  const handleRetry = () => {
    setLoading(true);
    // Simulating retry
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300">
        <DonorNavbar />
        <div className="flex items-center justify-center h-[80vh]">
           <div className="flex flex-col items-center">
              <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-500 rounded-full animate-spin mb-4"></div>
              <p className="text-gray-500 dark:text-slate-400 font-semibold tracking-wide animate-pulse">Loading campaign details...</p>
           </div>
        </div>
        <AidAssist />
      </div>
    );
  }

  if (error === 'not_found' || (!campaign && error !== 'network' && error !== 'general')) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300">
        <DonorNavbar />
        <CampaignNotFoundState />
        <AidAssist />
      </div>
    );
  }

  if (error === 'network') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300">
        <DonorNavbar />
        <ErrorState title="Connection Error" message="Unable to connect to our servers. Please check your internet connection and try again." onRetry={handleRetry} />
        <AidAssist />
      </div>
    );
  }

  if (error === 'general') {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] transition-colors duration-300">
        <DonorNavbar />
        <ErrorState title="Error Loading Campaign" message="We encountered an error while loading this campaign. Please try again or contact support if the problem persists." onRetry={handleRetry} />
        <AidAssist />
      </div>
    );
  }

  const transformedCampaign = {
    ...campaign,
    image: campaign.image 
      ? (campaign.image.startsWith('data:') ? campaign.image : (campaign.image.startsWith('http') ? campaign.image : `http://localhost:5000${campaign.image}`))
      : "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800",
    organization: campaign.ngo?.organizationName || "NGO",
    verified: campaign.ngo?.isVerified || false,
    date: new Date(campaign.createdAt).toLocaleDateString(),
    raised: campaign.raised || 0,
    goal: campaign.goal,
    donors: campaign.donors || 0,
  };

  const percentage = Math.min(Math.round((transformedCampaign.raised / transformedCampaign.goal) * 100), 100);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <DonorNavbar />

      {/* Header & Back Button */}
      <section className="bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a] pt-8 pb-10 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <Link href="/donor/explore" className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 mb-6 transition-colors bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-gray-100 dark:border-slate-700/50">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
            Back to Campaigns
          </Link>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row gap-8 items-start">
            {/* Main Title Area */}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <span className="text-blue-600 dark:text-blue-400 font-black text-[10px] uppercase tracking-widest bg-blue-100 dark:bg-blue-900/30 px-3 py-1.5 rounded-full shadow-sm">{transformedCampaign.organization}</span>
                {transformedCampaign.verified && (
                  <span className="text-green-700 dark:text-green-400 font-black text-[10px] uppercase tracking-widest bg-green-100 dark:bg-green-900/30 px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 0116 0zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                    Verified
                  </span>
                )}
                {transformedCampaign.urgency === 'HIGH' && (
                  <span className="text-red-700 dark:text-red-300 font-black text-[10px] uppercase tracking-widest bg-red-100 dark:bg-red-900/30 px-3 py-1.5 rounded-full shadow-sm hidden md:inline-block">High Priority</span>
                )}
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-blue-950 dark:text-white tracking-tight leading-tight mb-4">{transformedCampaign.title}</h1>
              
              <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-gray-500 dark:text-slate-400">
                <span className="flex items-center gap-2 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg border border-transparent dark:border-slate-700/50">
                  <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  {transformedCampaign.location}
                </span>
                <span className="flex items-center gap-2 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-lg border border-transparent dark:border-slate-700/50">
                  <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  {transformedCampaign.date}
                </span>
              </div>
            </div>
            
            {/* Info Quick Card */}
            <div className="w-full md:w-auto flex flex-row gap-4 bg-white dark:bg-slate-800 p-4 rounded-[16px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-700 self-start">
               <div className="flex flex-col gap-1 pr-5 border-r border-gray-100 dark:border-slate-700">
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">Category</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">{transformedCampaign.category}</span>
               </div>
               <div className="flex flex-col gap-1 pl-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">Status</span>
                  <span className="text-sm font-bold text-green-600 dark:text-green-400">{transformedCampaign.status || "Active"}</span>
               </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Canvas & Content */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-8 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-3 gap-8">
            
            {/* Main Content (Left) */}
            <div className="lg:col-span-2 space-y-6">
              {/* Campaign Image */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="relative h-[300px] md:h-[400px] rounded-[24px] overflow-hidden shadow-[0_10px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.5)] border-4 border-white dark:border-slate-800">
                <img
                  src={transformedCampaign.image}
                  alt={transformedCampaign.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 dark:from-gray-900/80 to-transparent"></div>
                {transformedCampaign.urgency === 'HIGH' && (
                  <div className="absolute bottom-5 left-5 bg-red-600/90 dark:bg-red-600/80 backdrop-blur-md px-3 py-1.5 rounded-xl text-white font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-300 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                    </span>
                    High Priority Mission
                  </div>
                )}
              </motion.div>

              {/* Story/Description Card */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm border border-gray-100 dark:border-slate-700 p-6 md:p-8 transition-colors">
                <h2 className="text-xl font-black text-gray-900 dark:text-white mb-4 tracking-tight">About this Campaign</h2>
                <div className="prose prose-base dark:prose-invert max-w-none text-gray-700 dark:text-slate-300 font-medium leading-relaxed">
                  <p className="whitespace-pre-wrap">{transformedCampaign.description}</p>
                  {transformedCampaign.fullDescription && transformedCampaign.fullDescription !== transformedCampaign.description && (
                    <div className="mt-5 whitespace-pre-wrap pt-5 border-t border-gray-100 dark:border-slate-700/50" dangerouslySetInnerHTML={{ __html: transformedCampaign.fullDescription.replace(/\s+/g, ' ').length > 20 ? transformedCampaign.fullDescription.replace(/\n/g, '<br>') : '' }} />
                  )}
                </div>
              </motion.div>
            </div>

            {/* Sidebar (Right) */}
            <div className="space-y-6 relative">
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="sticky top-28 bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] border border-gray-100 dark:border-slate-700 p-6 md:p-8 transition-colors">
                <h2 className="text-[11px] uppercase tracking-widest font-black text-gray-400 dark:text-slate-500 mb-4">Funding Progress</h2>
                
                {/* Progress */}
                <div className="mb-6">
                  <div className="flex items-end gap-1 mb-1">
                    <span className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                      NPR {transformedCampaign.raised.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-gray-400 dark:text-slate-500 mb-5">
                    raised of NPR {transformedCampaign.goal.toLocaleString()} goal
                  </div>
                  
                  <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-3 shadow-inner">
                    <div 
                      className={`h-2.5 rounded-full transition-all duration-1000 ease-out shadow-sm ${
                        percentage >= 100 ? "bg-green-600 dark:bg-green-500" :
                        percentage >= 75 ? "bg-green-500 dark:bg-green-400" :
                        "bg-blue-600 dark:bg-blue-500"
                      }`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                  
                  <div className="flex justify-between items-center text-xs font-bold">
                     <span className="text-gray-900 dark:text-slate-300">{transformedCampaign.donors} donors</span>
                     <span className="text-blue-600 dark:text-blue-400">{percentage}% funded</span>
                  </div>
                </div>

                {/* Donate Button */}
                {transformedCampaign.status === 'Completed' ? (
                  <div className="w-full py-3.5 bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400 font-bold rounded-xl cursor-not-allowed text-center border border-gray-200 dark:border-slate-600">
                    Campaign Completed
                  </div>
                ) : (
                  <button
                    onClick={() => router.push(`/donor/campaigns/${campaign._id}/payment`)}
                    className="w-full py-3.5 bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-bold rounded-xl transition-all duration-200 shadow-[0_4px_14px_rgba(37,99,235,0.2)] dark:shadow-[0_4px_20px_rgba(37,99,235,0.4)] text-base hover:-translate-y-0.5"
                  >
                    Donate Now
                  </button>
                )}
                
                <p className="text-center text-xs font-bold text-gray-400 dark:text-slate-500 mt-4">
                  Guaranteed secure transaction
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
