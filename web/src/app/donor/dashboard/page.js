"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { impactAPI } from "@/lib/api";
import AidAssist from "@/components/AidAssist";
import DonorNavbar from "@/components/DonorNavbar";

const StatCard = ({ icon, title, value, subtitle }) => (
  <div className="bg-white dark:bg-slate-800 border items-stretch border-transparent dark:border-slate-700 rounded-[20px] p-6 shadow-xl shadow-blue-900/5 dark:shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:-translate-y-1 transition-transform duration-300">
    <div className="flex items-start justify-between">
      <div>
        <h3 className="text-[11px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-1.5">{title}</h3>
        <p className="text-3xl font-extrabold text-blue-950 dark:text-white tracking-tight">{value}</p>
        <p className="text-sm font-semibold text-gray-500 dark:text-slate-400 mt-1">{subtitle}</p>
      </div>
      <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center text-xl shadow-inner dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] border border-transparent dark:border-blue-800/50 font-black">
        {icon}
      </div>
    </div>
  </div>
);

export default function DonorDashboard() {
  const [user, setUser] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [donations, setDonations] = useState([]);
  const [impactPosts, setImpactPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    const parsedUser = JSON.parse(userData);
    if (parsedUser.role === "admin") { router.push("/admin/dashboard"); return; }
    if (parsedUser.role !== "donor") { router.push("/auth/login"); return; }
    setUser(parsedUser);

    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token");
        const [campaignsRes, donationsRes, impactRes] = await Promise.all([
          fetch("http://localhost:5000/api/campaigns").then(res => res.ok ? res.json() : { success: false }).catch(() => ({ success: false })),
          fetch("http://localhost:5000/api/donations/user", { headers: { 'Authorization': `Bearer ${token}` } }).then(res => res.ok ? res.json() : { success: false }).catch(() => ({ success: false })),
          impactAPI.getAll().catch(() => ({ success: false }))
        ]);

        if (campaignsRes.success && campaignsRes.campaigns) {
          const transformed = campaignsRes.campaigns.map(c => ({
            id: c._id,
            image: c.image ? (c.image.startsWith('http') || c.image.startsWith('data:') ? c.image : `http://localhost:5000${c.image}`) : "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800",
            urgency: c.urgency, organization: c.ngo?.organizationName || "NGO", title: c.title, raised: c.raised || 0, goal: c.goal, status: c.status || "Active",
          }));
          setCampaigns(transformed);
        }
        if (donationsRes.success && donationsRes.donations) setDonations(donationsRes.donations);
        if (impactRes.success && impactRes.impactPosts) setImpactPosts(impactRes.impactPosts);
      } catch (err) {
        console.error(err);
      } finally { setLoading(false); }
    };
    fetchData();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300">
        <DonorNavbar />
        <div className="flex items-center justify-center h-[80vh]">
           <div className="flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-slate-200 dark:border-slate-700 border-t-blue-600 dark:border-t-blue-500 rounded-full animate-spin mb-4"></div>
              <p className="text-gray-500 dark:text-slate-400 font-semibold tracking-wide animate-pulse">Personalizing your dashboard...</p>
           </div>
        </div>
      </div>
    );
  }

  const totalDonations = donations.reduce((sum, d) => sum + d.amount, 0);
  const campaignsSupported = new Set(donations.map(d => d.campaignId || d.campaign)).size;
  const recentDonation = donations.length > 0 ? donations[0].amount : 0;
  
  const recommendedCampaigns = campaigns.filter(c => c.status !== 'Completed').sort((a, b) => (a.urgency === 'HIGH' ? -1 : 1)).slice(0, 3);
  const recentActivity = donations.slice(0, 5);
  const recentImpact = impactPosts.slice(0, 3);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <DonorNavbar />

      {/* Header & Statistics Overview */}
      <section className="bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a] pt-12 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 mb-10">
            <div>
              <span className="text-blue-600 dark:text-blue-400 font-black text-xs uppercase tracking-widest bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded-full mb-3 inline-block">Dashboard</span>
              <h1 className="text-3xl md:text-5xl font-black text-blue-950 dark:text-white tracking-tight mt-2">
                Welcome back, {user?.name?.split(' ')[0]} 👋
              </h1>
              <p className="text-gray-500 dark:text-slate-400 font-medium text-lg mt-3 max-w-xl">Your generosity is actively sparking real change across the globe. Here's a look at your footprint.</p>
            </div>
            <Link href="/donor/explore" className="px-7 py-3.5 bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-bold rounded-2xl transition shadow-[0_8px_20px_rgba(37,99,235,0.2)] dark:shadow-[0_8px_30px_rgba(37,99,235,0.4)] hover:-translate-y-0.5">
              Discover New Campaigns
            </Link>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard icon="✨" title="Total Impact" value={`NPR ${totalDonations.toLocaleString()}`} subtitle="Lifetime contributions" />
            <StatCard icon="🤝" title="Missions Backed" value={campaignsSupported.toString()} subtitle="Unique campaigns funded" />
            <StatCard icon="💎" title="Recent Gift" value={recentDonation > 0 ? `NPR ${recentDonation.toLocaleString()}` : "N/A"} subtitle="Your latest footprint" />
          </motion.div>
        </div>
      </section>

      {/* Campaign Recommendations */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-20 border-b border-gray-200 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-black text-blue-950 dark:text-white tracking-tight">Recommended for You</h2>
              <p className="text-gray-500 dark:text-slate-400 font-medium mt-2 text-lg">High-priority campaigns that align with your mission.</p>
            </div>
            <Link href="/donor/explore" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-800 dark:hover:text-blue-300 transition bg-blue-100/50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 px-4 py-2 rounded-xl hidden md:block">
              View All Campaigns
            </Link>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {recommendedCampaigns.map((c, i) => (
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + (i * 0.1) }} key={c.id} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.5)] overflow-hidden border border-gray-100 dark:border-slate-700 group transition-all duration-300 flex flex-col hover:-translate-y-1">
                <div className="relative h-56 overflow-hidden">
                  <img src={c.image} alt={c.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 dark:from-gray-900/80 to-transparent"></div>
                  {c.urgency === 'HIGH' && <span className="absolute top-4 right-4 bg-red-100/90 dark:bg-red-900/90 text-red-700 dark:text-red-300 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm">High Priority</span>}
                  <p className="absolute bottom-4 left-4 text-white font-bold text-sm bg-blue-600/80 dark:bg-blue-900/80 backdrop-blur-md px-3 py-1 rounded-lg">{c.organization}</p>
                </div>
                <div className="p-7 flex flex-col flex-grow">
                  <h3 className="font-extrabold text-gray-900 dark:text-white text-xl line-clamp-2 mb-5 leading-snug">{c.title}</h3>
                  <div className="mt-auto">
                    <div className="flex justify-between text-sm font-bold text-gray-900 dark:text-slate-300 mb-2">
                        <span>NPR {c.raised.toLocaleString()} raised</span>
                        <span className="text-blue-600 dark:text-blue-400">{Math.round((c.raised/c.goal)*100)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 mb-6">
                      <div className="bg-blue-600 dark:bg-blue-500 h-2.5 rounded-full shadow-sm" style={{width: `${Math.min((c.raised/c.goal)*100, 100)}%`}}></div>
                    </div>
                    <Link href={`/donor/campaigns/${c.id}`} className="block w-full py-3.5 bg-slate-50 dark:bg-slate-700/50 hover:bg-blue-600 dark:hover:bg-blue-600 text-gray-700 dark:text-slate-300 hover:text-white dark:hover:text-white font-bold rounded-xl transition-colors shadow-sm text-center border border-gray-200 dark:border-slate-600 hover:border-transparent dark:hover:border-transparent">
                      View Campaign details
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Community Updates & Activity */}
      <section className="bg-white dark:bg-[#0b1221] py-20 pb-32 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-3 gap-12">
            
            {/* Recent Impact Feed */}
            <div className="lg:col-span-2">
              <div className="flex justify-between items-end mb-8">
                <div>
                  <h2 className="text-3xl font-black text-blue-950 dark:text-white tracking-tight">Latest Stories</h2>
                  <p className="text-gray-500 dark:text-slate-400 font-medium mt-2 text-lg">Directly from the communities you empower.</p>
                </div>
                <Link href="/donor/stories" className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-800 dark:hover:text-blue-300 transition bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 px-4 py-2 rounded-xl">View Stories</Link>
              </div>

              <div className="space-y-6">
                {recentImpact.length > 0 ? recentImpact.map((post, i) => (
                  <motion.div key={post._id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + (i * 0.1) }} onClick={() => router.push('/donor/stories')} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] border border-gray-200 dark:border-slate-700/80 p-6 flex flex-col sm:flex-row gap-6 hover:shadow-lg dark:hover:shadow-[0_8px_30px_rgba(0,0,0,0.5)] transition-all duration-300 group cursor-pointer hover:border-blue-200 dark:hover:border-blue-700/70">
                    {post.images && post.images.length > 0 ? (
                        <div className="w-full sm:w-48 h-48 sm:h-auto rounded-xl overflow-hidden relative flex-shrink-0">
                          <img src={`http://localhost:5000${post.images[0]}`} className="w-full h-full object-cover group-hover:scale-105 transition duration-700" />
                        </div>
                    ) : (
                        <div className="w-full sm:w-48 h-48 sm:h-auto rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400 text-5xl font-black flex-shrink-0 border border-blue-100 dark:border-blue-800/30">🌍</div>
                    )}
                    <div className="flex flex-col justify-center">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest">{post.ngo?.organizationName || "NGO"}</span>
                        <span className="text-xs text-gray-400 dark:text-slate-500 font-bold">{new Date(post.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-lg font-bold text-gray-900 dark:text-slate-200 line-clamp-3 leading-relaxed group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {post.content}
                      </p>
                    </div>
                  </motion.div>
                )) : (
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-[24px] p-12 text-center border border-gray-100 dark:border-slate-700/50">
                      <p className="text-gray-500 dark:text-slate-400 font-medium">Stories are currently being updated by NGOs.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Activity History */}
            <div>
               <h2 className="text-2xl font-black text-blue-950 dark:text-white tracking-tight mb-8">Recent Activity</h2>
               
               <div className="bg-slate-50 dark:bg-slate-800/40 rounded-[30px] p-8 border border-gray-100 dark:border-slate-700/60 h-full">
                  <div className="space-y-7">
                    {recentActivity.length > 0 ? recentActivity.map((activity, i) => (
                        <div key={i} className="flex gap-4 group">
                          <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800/80 text-blue-600 dark:text-blue-400 border dark:border-slate-700 flex items-center justify-center flex-shrink-0 shadow-[0_4px_10px_rgba(0,0,0,0.03)] dark:shadow-none relative overflow-hidden group-hover:-translate-y-1 transition duration-300 relative group">
                            <svg className="w-5 h-5 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          </div>
                          <div className="flex flex-col justify-center">
                            <p className="text-[14px] font-bold text-gray-900 dark:text-white leading-snug">
                                Donated <span className="text-blue-600 dark:text-blue-400 px-1">NPR {activity.amount.toLocaleString()}</span>
                            </p>
                            <p className="text-xs text-gray-500 dark:text-slate-400 font-medium mt-1 truncate max-w-[200px]">to {activity.campaign || activity.organization || "a campaign"}</p>
                            <p className="text-[10px] uppercase tracking-widest text-gray-400 dark:text-slate-500 font-black mt-2">
                              {activity.date}
                            </p>
                          </div>
                        </div>
                    )) : (
                        <div className="text-center py-10">
                          <div className="text-6xl mb-6 opacity-80 mix-blend-luminosity dark:opacity-40">🌱</div>
                          <p className="text-gray-500 dark:text-slate-400 font-medium mb-6">Begin your giving journey.</p>
                          <Link href="/donor/explore" className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:text-white hover:bg-blue-600 dark:hover:text-white dark:hover:bg-blue-500 transition bg-white dark:bg-slate-800 px-6 py-3 rounded-xl shadow-sm border border-transparent dark:border-slate-700 font-bold">Browse Projects</Link>
                        </div>
                    )}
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
