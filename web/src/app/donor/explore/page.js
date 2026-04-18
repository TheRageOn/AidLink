"use client";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ErrorState, LoadingState } from "@/components/ErrorStates";
import AidAssist from "@/components/AidAssist";
import DonorNavbar from "@/components/DonorNavbar";

export default function ExploreCampaigns() {
  const [user, setUser] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedUrgency, setSelectedUrgency] = useState("All Urgency");
  const router = useRouter();

  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("http://localhost:5000/api/campaigns");
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      if (data.success && data.campaigns) {
        setCampaigns(data.campaigns.map((c) => ({
          id: c._id,
          image: c.image
            ? (c.image.startsWith("data:") ? c.image : c.image.startsWith("http") ? c.image : `http://localhost:5000${c.image}`)
            : "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800",
          urgency: c.urgency,
          organization: c.ngo?.organizationName || "NGO",
          verified: c.ngo?.isVerified || false,
          title: c.title,
          location: c.location,
          date: new Date(c.createdAt).toLocaleDateString(),
          description: c.description,
          raised: c.raised || 0,
          goal: c.goal,
          donors: c.donors || 0,
          category: c.category,
          status: c.status || "Active",
        })));
      } else {
        setCampaigns([]);
      }
    } catch (err) {
      console.error(err);
      if (err.name === "TypeError" && err.message.includes("Failed to fetch")) setError("network");
      else setError("general");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    const u = JSON.parse(userData);
    if (u.role === "admin") { router.push("/admin/dashboard"); return; }
    if (u.role !== "donor") { router.push("/auth/login"); return; }
    setUser(u);
    fetchCampaigns();
  }, [router, fetchCampaigns]);

  const filtered = campaigns.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchSearch = c.title.toLowerCase().includes(q) || c.organization.toLowerCase().includes(q) || c.location.toLowerCase().includes(q);
    const matchCat = selectedCategory === "All Categories" || c.category === selectedCategory;
    const matchUrg = selectedUrgency === "All Urgency" || c.urgency === selectedUrgency;
    return matchSearch && matchCat && matchUrg;
  });

  if (error === "network") return <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300"><ErrorState title="Connection Error" message="Unable to connect. Check your internet and try again." onRetry={fetchCampaigns} /><AidAssist /></div>;
  if (error === "general") return <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300"><ErrorState title="Error Loading Campaigns" message="Something went wrong. Please try again." onRetry={fetchCampaigns} /><AidAssist /></div>;
  if (loading) return <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300"><LoadingState message="Loading campaigns…" /><AidAssist /></div>;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <DonorNavbar />

      {/* Header */}
      <section className="bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a] pt-12 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
            <span className="text-blue-600 dark:text-blue-400 font-black text-xs uppercase tracking-widest bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded-full mb-3 inline-block shadow-sm">Explore</span>
            <h1 className="text-3xl md:text-5xl font-black text-blue-950 dark:text-white tracking-tight mt-2">
              Browse Campaigns
            </h1>
            <p className="text-gray-500 dark:text-slate-400 font-medium text-lg mt-3 max-w-2xl">
              Filter through verified organizations and critical needs. Find a cause that speaks to you and make a direct impact where it matters most.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters & Campaigns */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-12 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6">
          
          {/* Filters */}
          <div className="bg-white dark:bg-slate-800 rounded-[20px] shadow-sm border border-gray-200 dark:border-slate-700/80 p-5 mb-10 flex flex-col md:flex-row gap-4 sticky top-20 z-40 transition-colors duration-300">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search campaigns, NGOs, or locations…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-slate-600 text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-gray-50 dark:bg-slate-900 transition-colors"
              />
            </div>
            <div className="flex gap-4">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-3 rounded-xl border border-gray-200 dark:border-slate-600 text-sm font-semibold text-gray-700 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-gray-50 dark:bg-slate-900 transition-colors cursor-pointer"
              >
                <option>All Categories</option>
                <option>Disaster Relief</option>
                <option>Education</option>
                <option>Healthcare</option>
                <option>Environment</option>
              </select>
              <select
                value={selectedUrgency}
                onChange={(e) => setSelectedUrgency(e.target.value)}
                className="px-4 py-3 rounded-xl border border-gray-200 dark:border-slate-600 text-sm font-semibold text-gray-700 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-gray-50 dark:bg-slate-900 transition-colors cursor-pointer"
              >
                <option>All Urgency</option>
                <option>HIGH</option>
                <option>MEDIUM</option>
                <option>LOW</option>
              </select>
            </div>
          </div>

          <div className="flex justify-between items-end mb-6 px-1">
             <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Active Opportunities</h2>
             <p className="text-sm font-bold bg-gray-200 dark:bg-slate-800 px-3 py-1 rounded-full text-gray-600 dark:text-slate-300 shadow-sm border border-transparent dark:border-slate-700">
               {filtered.length} found
             </p>
          </div>

          {/* Grid */}
          {filtered.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-[24px] border border-gray-100 dark:border-slate-700 shadow-sm p-20 text-center transition-colors">
              <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner dark:shadow-none border border-transparent dark:border-blue-800/30">🔍</div>
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2">No matching campaigns</h3>
              <p className="text-gray-500 dark:text-slate-400 font-medium text-lg">Adjust your search or filters to find more opportunities.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((c, i) => {
                const pct = Math.min(Math.round((c.raised / c.goal) * 100), 100);
                const isCompleted = c.status === "Completed";
                return (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_4px_20px_rgb(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.4)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.6)] overflow-hidden border border-gray-100 dark:border-slate-700/80 group transition-all duration-300 flex flex-col hover:-translate-y-1"
                  >
                    <div className="relative h-52 overflow-hidden">
                      <img src={c.image} alt={c.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-gray-900/40 dark:from-gray-900/70 to-transparent"></div>
                      <span className={`absolute top-4 right-4 text-[10px] font-black px-3 py-1.5 rounded-full border uppercase tracking-widest shadow-sm backdrop-blur-md ${c.urgency === 'HIGH' ? 'text-red-700 dark:text-red-300 border-red-100 dark:border-red-900/50 bg-white/90 dark:bg-slate-900/90' : 'text-gray-700 dark:text-slate-300 border-gray-200 dark:border-slate-600 bg-white/90 dark:bg-slate-900/90'}`}>
                        {c.urgency} Priority
                      </span>
                      {isCompleted && (
                        <span className="absolute top-4 left-4 bg-green-600 dark:bg-green-600/90 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full shadow-md backdrop-blur-md">
                          ✓ Completed
                        </span>
                      )}
                      {!isCompleted && c.verified && (
                        <span className="absolute bottom-4 left-4 font-bold bg-green-500/90 dark:bg-green-600/80 backdrop-blur-md text-white text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-md shadow-sm">
                          Verified NGO
                        </span>
                      )}
                    </div>
                    <div className="p-6 flex flex-col flex-grow">
                      <p className="text-xs font-black tracking-widest uppercase text-blue-600 dark:text-blue-400 mb-2 truncate">{c.organization}</p>
                      <h3 className="text-xl font-extrabold text-gray-900 dark:text-white line-clamp-2 mb-3 leading-snug">{c.title}</h3>
                      <p className="text-sm text-gray-500 dark:text-slate-400 line-clamp-2 mb-6 leading-relaxed font-medium">{c.description}</p>
                      <div className="mt-auto">
                        <div className="flex justify-between text-xs font-bold text-gray-900 dark:text-slate-300 mb-2">
                           <span>NPR {c.raised.toLocaleString()} raised</span>
                           <span className="text-blue-600 dark:text-blue-400">{pct}%</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 mb-6">
                          <div className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full shadow-sm transition-all duration-500" style={{ width: `${pct}%` }} />
                        </div>
                        <Link
                          href={`/donor/campaigns/${c.id}`}
                          className="block w-full py-3.5 bg-slate-50 dark:bg-slate-700/50 hover:bg-blue-600 dark:hover:bg-blue-600 text-gray-700 dark:text-slate-300 hover:text-white dark:hover:text-white font-bold rounded-xl transition-colors shadow-sm text-center text-sm border border-gray-200 dark:border-slate-600 hover:border-transparent dark:hover:border-transparent"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>
      
      <AidAssist />
    </div>
  );
}
