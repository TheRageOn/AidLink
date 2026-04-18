"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { campaignsAPI, impactAPI } from "@/lib/api";
import AidAssist from "@/components/AidAssist";
import NGONavbar from "@/components/NGONavbar";

const StatCard = ({ icon, title, value, subtitle }) => (
  <div className="bg-white dark:bg-slate-800 border items-stretch border-transparent dark:border-slate-700 rounded-[20px] p-6 shadow-xl shadow-green-900/5 dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:-translate-y-1 transition-transform duration-300">
    <div className="flex items-start justify-between">
      <div>
        <h3 className="text-[11px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">{title}</h3>
        <p className="text-3xl font-extrabold text-green-950 dark:text-white tracking-tight">{value}</p>
        <p className="text-sm font-semibold text-gray-500 dark:text-slate-400 mt-1">{subtitle}</p>
      </div>
      <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center text-xl shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] border border-transparent dark:border-emerald-800/50 font-black">
        {icon}
      </div>
    </div>
  </div>
);

export default function NGODashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ activeCampaigns: 0, totalRaised: 0, totalDonors: 0 });
  const [recentCampaigns, setRecentCampaigns] = useState([]);
  const [impactPosts, setImpactPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    const userObj = JSON.parse(userData);
    if (userObj.role === "admin") { router.push("/admin/dashboard"); return; }
    if (userObj.role !== "ngo") {
      router.push(userObj.role === "donor" ? "/donor/dashboard" : "/auth/login");
      return;
    }
    setUser(userObj);
    fetchData();
  }, [router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, impactRes] = await Promise.all([
        campaignsAPI.getMyStats().catch(() => ({ success: false })),
        impactAPI.getMyPosts().catch(() => ({ success: false })),
      ]);

      if (statsRes.success && statsRes.stats) {
        setStats({
          activeCampaigns: statsRes.stats.activeCampaigns || 0,
          totalRaised: statsRes.stats.totalRaised || 0,
          totalDonors: statsRes.stats.totalDonors || 0,
        });
        setRecentCampaigns(statsRes.stats.recentCampaigns || []);
      }
      if (impactRes.success && impactRes.impactPosts) setImpactPosts(impactRes.impactPosts.slice(0, 3));
    } catch (error) {
      console.error("Error fetching NGO dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300">
        <NGONavbar />
        <div className="flex items-center justify-center h-[80vh]">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-slate-200 dark:border-slate-700 border-t-green-600 dark:border-t-green-500 rounded-full animate-spin mb-4"></div>
            <p className="text-gray-500 dark:text-slate-400 font-semibold tracking-wide animate-pulse">Loading your NGO dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const recentActivity = recentCampaigns.slice(0, 5);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <NGONavbar />

      {/* Header & Statistics Overview */}
      <section className="bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-[#0f172a] pt-12 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 mb-10">
            <div>
              <span className="text-green-600 dark:text-green-400 font-black text-xs uppercase tracking-widest bg-green-100 dark:bg-green-900/30 px-3 py-1 rounded-full mb-3 inline-block">NGO Dashboard</span>
              <h1 className="text-3xl md:text-5xl font-black text-green-950 dark:text-white tracking-tight mt-2">
                Welcome back, {user?.organizationName?.split(' ')[0]} 👋
              </h1>
              <p className="text-gray-500 dark:text-slate-400 font-medium text-lg mt-3 max-w-xl">Your campaigns are actively driving change. Here's a live look at your organization's impact.</p>
            </div>
            <Link href="/ngo/campaigns/create" className="px-7 py-3.5 bg-green-600 hover:bg-green-700 dark:bg-green-600 dark:hover:bg-green-500 text-white font-bold rounded-2xl transition shadow-[0_8px_20px_rgba(22,163,74,0.2)] dark:shadow-[0_8px_30px_rgba(22,163,74,0.4)] hover:-translate-y-0.5 whitespace-nowrap">
              + New Campaign
            </Link>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard icon="📊" title="Active Campaigns" value={stats.activeCampaigns.toString()} subtitle="Currently running" />
            <StatCard icon="💰" title="Total Raised" value={`NPR ${stats.totalRaised.toLocaleString()}`} subtitle="Lifetime funds secured" />
            <StatCard icon="❤️" title="Total Donors" value={stats.totalDonors.toString()} subtitle="Unique supporters" />
          </motion.div>
        </div>
      </section>

      {/* Recent Activity Highlight */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-20 border-b border-gray-200 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-black text-green-950 dark:text-white tracking-tight">Recent Campaigns</h2>
              <p className="text-gray-500 dark:text-slate-400 font-medium mt-2 text-lg">Your latest active missions and their progress.</p>
            </div>
            <Link href="/ngo/campaigns" className="text-green-600 dark:text-green-400 font-bold hover:text-green-800 dark:hover:text-green-300 transition bg-green-100/50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/40 px-4 py-2 rounded-xl hidden md:block">
              Manage All
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {recentCampaigns.length > 0 ? recentCampaigns.map((campaign, i) => {
              const percentage = Math.min(Math.round((campaign.raised / campaign.goal) * 100), 100);
              return (
                <motion.div key={campaign.id || i} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + (i * 0.1) }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)] overflow-hidden border border-gray-100 dark:border-slate-700 group transition-all duration-300 flex flex-col hover:-translate-y-1">
                  {/* Campaign Image */}
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={campaign.image} 
                      alt={campaign.title} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>

                  <div className="p-7 flex flex-col flex-grow">
                    <div className="flex items-center gap-2 mb-4">
                      <span className={`px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg ${campaign.status === "Active" ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" : "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400"}`}>{campaign.status || "Active"}</span>
                      {campaign.urgency === 'HIGH' && <span className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest">High Priority</span>}
                    </div>
                    <h3 className="font-extrabold text-gray-900 dark:text-white text-xl line-clamp-2 mb-5 leading-snug">{campaign.title}</h3>
                    <div className="mt-auto">
                      <div className="flex justify-between text-sm font-bold text-gray-900 dark:text-slate-300 mb-2">
                        <span>NPR {campaign.raised.toLocaleString()} raised</span>
                        <span className="text-green-600 dark:text-green-400">{percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-6">
                        <div className="bg-gradient-to-r from-green-500 to-emerald-400 dark:from-green-500 dark:to-emerald-400 h-2.5 rounded-full shadow-sm" style={{ width: `${percentage}%` }}></div>
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold text-gray-400 dark:text-slate-500">
                        <span>{campaign.donors} donors</span>
                        <span>Goal: NPR {campaign.goal.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            }) : (
              <div className="md:col-span-3 bg-white dark:bg-slate-800 rounded-[24px] p-16 text-center border border-gray-100 dark:border-slate-700 shadow-sm">
                <div className="text-6xl mb-4">🌱</div>
                <p className="text-gray-500 dark:text-slate-400 font-medium mb-6">No active campaigns yet. Start your first mission!</p>
                <Link href="/ngo/campaigns/create" className="inline-flex items-center gap-2 px-8 py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg transition">
                  Create First Campaign
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Community Impact & Controls */}
      <section className="bg-white dark:bg-[#0b1221] py-20 pb-32 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-3 gap-12">

            {/* Impact Activity Feed */}
            <div className="lg:col-span-2">
              <div className="flex justify-between items-end mb-8">
                <div>
                  <h2 className="text-3xl font-black text-green-950 dark:text-white tracking-tight">Latest Impact Posts</h2>
                  <p className="text-gray-500 dark:text-slate-400 font-medium mt-2 text-lg">Stories you've shared with the donor community.</p>
                </div>
                <Link href="/ngo/impact" className="text-green-600 dark:text-green-400 font-bold hover:text-green-800 dark:hover:text-green-300 transition bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/40 px-4 py-2 rounded-xl">View All</Link>
              </div>

              <div className="space-y-6">
                {impactPosts.length > 0 ? impactPosts.map((post, i) => (
                  <motion.div key={post._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + (i * 0.1) }} onClick={() => router.push('/ngo/impact')} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] border border-gray-200 dark:border-slate-700/80 p-6 flex flex-col sm:flex-row gap-6 hover:shadow-lg dark:hover:shadow-[0_8px_30px_rgba(0,0,0,0.5)] transition-all duration-300 group cursor-pointer hover:border-green-200 dark:hover:border-green-700/70">
                    {post.images && post.images.length > 0 ? (
                      <div className="w-full sm:w-48 h-48 sm:h-auto rounded-xl overflow-hidden relative flex-shrink-0">
                        <img src={`http://localhost:5000${post.images[0]}`} className="w-full h-full object-cover group-hover:scale-105 transition duration-700" alt="Impact" />
                      </div>
                    ) : (
                      <div className="w-full sm:w-48 h-48 sm:h-auto rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-5xl font-black flex-shrink-0 border border-emerald-100 dark:border-emerald-800/30">🌍</div>
                    )}
                    <div className="flex flex-col justify-center">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest">Impact Update</span>
                        <span className="text-xs text-gray-400 dark:text-slate-500 font-bold">{new Date(post.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-lg font-bold text-gray-900 dark:text-slate-200 line-clamp-3 leading-relaxed group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">
                        {post.content}
                      </p>
                    </div>
                  </motion.div>
                )) : (
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[24px] p-12 text-center border border-gray-100 dark:border-slate-700/50">
                    <p className="text-gray-500 dark:text-slate-400 font-medium">No impact posts shared yet. <Link href="/ngo/impact/create" className="text-green-600 dark:text-green-400 font-bold">Share your first story →</Link></p>
                  </div>
                )}
              </div>
            </div>

            {/* Management Controls */}
            <div>
              <h2 className="text-2xl font-black text-green-950 dark:text-white tracking-tight mb-8">Quick Actions</h2>

              <div className="bg-slate-50 dark:bg-slate-800/40 rounded-[30px] p-8 border border-gray-100 dark:border-slate-700/60 h-full">
                <div className="space-y-4">
                  {[
                    { label: "Create Campaign", href: "/ngo/campaigns/create", icon: "M12 4v16m8-8H4", color: "text-green-600 dark:text-green-400", bg: "bg-green-50 dark:bg-green-900/20" },
                    { label: "Manage Campaigns", href: "/ngo/campaigns", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-900/20" },
                    { label: "Post Impact Update", href: "/ngo/impact/create", icon: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z", color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-900/20" },
                    { label: "View Profile", href: "/ngo/profile", icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20" },
                  ].map(({ label, href, icon, color, bg }, i) => (
                    <motion.div key={label} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }}>
                      <Link href={href} className="group flex items-center gap-4 p-4 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 shadow-sm transition-all hover:-translate-y-0.5">
                        <div className={`w-12 h-12 rounded-2xl ${bg} ${color} flex items-center justify-center flex-shrink-0`}>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={icon} /></svg>
                        </div>
                        <span className={`font-bold text-gray-900 dark:text-white group-hover:${color} transition-colors`}>{label}</span>
                        <svg className="w-4 h-4 text-gray-300 dark:text-slate-600 ml-auto group-hover:text-gray-500 dark:group-hover:text-slate-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
