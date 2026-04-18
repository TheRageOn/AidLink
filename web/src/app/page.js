"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, useInView } from "framer-motion";

// Interactive Achievement Counter
function AnimatedCounter({ end, duration = 2 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) {
      let startTime;
      const animate = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min(
          (timestamp - startTime) / (duration * 1000),
          1,
        );
        setCount(Math.floor(progress * end));
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }
  }, [isInView, end, duration]);

  return <span ref={ref}>{count}</span>;
}

// Hero Dynamic Text Effect
function TypewriterEffect() {
  const phrases = [
    "Trusted Fundraising",
    "Transparent Donations",
    "Verified Impact",
  ];
  const [currentPhrase, setCurrentPhrase] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(
      () => {
        const current = phrases[currentPhrase];

        if (isDeleting) {
          setDisplayText(current.substring(0, displayText.length - 1));
          if (displayText === "") {
            setIsDeleting(false);
            setCurrentPhrase((prev) => (prev + 1) % phrases.length);
          }
        } else {
          setDisplayText(current.substring(0, displayText.length + 1));
          if (displayText === current) {
            setTimeout(() => setIsDeleting(true), 2000);
          }
        }
      },
      isDeleting ? 50 : 100,
    );

    return () => clearTimeout(timeout);
  }, [displayText, isDeleting, currentPhrase, phrases]);

  return <span className="text-blue-600">{displayText}</span>;
}

export default function HomePage() {
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [stats, setStats] = useState({
    totalDonors: 0,
    verifiedNGOs: 0,
    totalRaised: 0,
    activeCampaigns: 0,
  });
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [campaignsLoading, setCampaignsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/campaigns/public-stats`,
        );
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setStats(data.stats);
          }
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/campaigns?status=Active`,
        );
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            const topCampaigns = data.campaigns
              .sort((a, b) => (b.raised || 0) - (a.raised || 0))
              .slice(0, 3);
            setCampaigns(topCampaigns);
          }
        }
      } catch (error) {
        console.error("Error fetching campaigns:", error);
      } finally {
        setCampaignsLoading(false);
      }
    };
    fetchCampaigns();
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      const parsedUser = JSON.parse(userData);
      if (parsedUser.role === "donor") {
        router.push("/donor/dashboard");
      } else if (parsedUser.role === "ngo") {
        router.push("/ngo/dashboard");
      } else if (parsedUser.role === "admin") {
        router.push("/admin/dashboard");
      }
    }
  }, [router]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Main Navigation */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-white shadow-sm border-b border-gray-200"
            : "bg-white/95 backdrop-blur-sm"
        }`}
      >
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
                href="auth/login"
                className="px-4 py-2 text-gray-600 hover:text-blue-600 font-medium transition-all duration-200"
              >
                Sign in
              </Link>
              <Link
                href="auth/signup?role=donor"
                className="px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Join as Donor
              </Link>
              <Link
                href="auth/signup?role=ngo"
                className="px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-all duration-200 shadow-md hover:shadow-lg"
              >
                Apply as NGO
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Branding Hero */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-left">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="text-lg text-blue-600 font-semibold mb-4"
              >
                <TypewriterEffect />
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight"
              >
                Connecting verified NGOs with generous donors
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="text-xl text-gray-600 mb-8 leading-relaxed"
              >
                Support verified NGO campaigns with confidence. Every
                organization is thoroughly vetted by our admin team before they
                can raise funds, ensuring your donations reach legitimate
                causes.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.6 }}
                className="flex flex-col sm:flex-row gap-4"
              >
                <Link
                  href="auth/signup?role=donor"
                  className="px-8 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl text-center"
                >
                  Start Donating
                </Link>
                <Link
                  href="auth/signup?role=ngo"
                  className="px-8 py-4 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-all duration-200 shadow-lg hover:shadow-xl text-center"
                >
                  Apply as NGO
                </Link>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="relative"
            >
              <div className="relative h-96 lg:h-[500px] rounded-2xl overflow-hidden shadow-2xl">
                <Image
                  src="/hero-bg.jpg"
                  alt="People helping communities"
                  fill
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Live Impact Statistics */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {loading
                ? "Loading platform statistics..."
                : "Trusted by thousands worldwide"}
            </h2>
            <p className="text-lg text-gray-600">
              {loading
                ? "Fetching real-time data from our platform..."
                : "Join a community that's raised thousands for causes that matter"}
            </p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              {
                key: "totalDonors",
                number: stats.totalDonors,
                suffix: "+",
                label: "Active Donors",
                icon: "👥",
              },
              {
                key: "verifiedNGOs",
                number: stats.verifiedNGOs,
                suffix: "+",
                label: "Verified NGOs",
                icon: "✅",
              },
              {
                key: "totalRaised",
                number: Math.floor(stats.totalRaised / 1000),
                prefix: "$",
                suffix: "K+",
                label: "Funds Raised",
                icon: "💰",
              },
              {
                key: "activeCampaigns",
                number: stats.activeCampaigns,
                suffix: "+",
                label: "Active Campaigns",
                icon: "🎯",
              },
            ].map((stat, index) => (
              <motion.div
                key={stat.key}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="bg-slate-50 p-6 rounded-xl"
              >
                <div className="text-3xl mb-2">{stat.icon}</div>
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {loading ? (
                    <div className="animate-pulse bg-gray-300 h-8 w-16 mx-auto rounded"></div>
                  ) : (
                    <>
                      {stat.prefix}
                      <AnimatedCounter end={stat.number} />
                      {stat.suffix}
                    </>
                  )}
                </div>
                <div className="text-sm text-gray-600 font-medium">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Operational Workflow */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              How{" "}
              <span className="relative inline-flex items-end gap-0 select-none">
                <span className="text-blue-700">Aid</span>
                <span className="relative text-green-600">
                  Link
                  <span className="absolute -bottom-1 left-0 w-full h-0.5 rounded-full bg-gradient-to-r from-green-500 to-blue-500 opacity-60" />
                </span>
              </span>{" "}
              works
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              A simple, secure process that connects those who need help with
              those who want to help
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "1",
                title: "NGO Verification Process",
                description:
                  "NGOs submit verified documents during registration. Our admin team thoroughly reviews each application to ensure legitimacy before approval.",
                icon: (
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                ),
              },
              {
                step: "2",
                title: "Create Verified Campaigns",
                description:
                  "Once approved, verified NGOs can create fundraising campaigns with detailed goals, impact metrics, and transparent fund usage plans.",
                icon: (
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                ),
              },
              {
                step: "3",
                title: "Donors Support with Confidence",
                description:
                  "Donors browse verified campaigns, make secure donations, and receive detailed impact reports showing exactly how their contributions are used.",
                icon: (
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                    />
                  </svg>
                ),
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: index * 0.2 }}
                viewport={{ once: true }}
                className="bg-white p-8 rounded-2xl shadow-lg border border-gray-200"
              >
                <div className="w-16 h-16 bg-blue-50 rounded-xl flex items-center justify-center mb-6">
                  {item.icon}
                </div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">
                    {item.title}
                  </h3>
                </div>
                <p className="text-gray-600 leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Competitive Advantages */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why donors choose{" "}
              <span className="relative inline-flex items-end gap-0 select-none">
                <span className="text-blue-700">Aid</span>
                <span className="relative text-green-600">
                  Link
                  <span className="absolute -bottom-1 left-0 w-full h-0.5 rounded-full bg-gradient-to-r from-green-500 to-blue-500 opacity-60" />
                </span>
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Every NGO is verified by our admin team before they can create
              campaigns, ensuring your donations reach legitimate causes
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.8, staggerChildren: 0.15 }}
            viewport={{ once: true }}
            className="grid md:grid-cols-3 gap-8"
          >
            {[
              {
                title: "Admin-Verified NGOs",
                desc: "Every NGO undergoes rigorous document verification by our admin team. Only legitimate organizations with proper credentials can create campaigns.",
                icon: (
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                    />
                  </svg>
                ),
              },
              {
                title: "Complete Transparency",
                desc: "Track every donation with detailed impact reports. See exactly how your contributions are used and the real change you're creating in communities.",
                icon: (
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                ),
              },
              {
                title: "Secure Payments",
                desc: "Bank-grade security with encrypted transactions, fraud protection, and compliance with international standards.",
                icon: (
                  <svg
                    className="w-8 h-8 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                ),
              },
            ].map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.3 }}
                className="bg-slate-50 p-8 rounded-2xl border border-gray-200 group"
              >
                <div className="w-16 h-16 bg-blue-50 rounded-xl flex items-center justify-center mb-6 group-hover:bg-blue-100 transition-colors">
                  {f.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {f.title}
                </h3>
                <p className="text-gray-600">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* High-Impact NGO Campaigns */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              {campaignsLoading
                ? "Loading verified campaigns..."
                : "Verified campaigns making real impact"}
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              {campaignsLoading
                ? "Fetching the latest campaigns from our verified NGOs..."
                : "Support admin-verified NGO campaigns and see the direct impact of your donations in communities worldwide"}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {campaignsLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200"
                >
                  <div className="h-48 bg-slate-200 animate-pulse"></div>
                  <div className="p-6">
                    <div className="h-6 bg-slate-200 animate-pulse rounded mb-2"></div>
                    <div className="h-4 bg-slate-200 animate-pulse rounded mb-3 w-3/4"></div>
                    <div className="h-16 bg-slate-200 animate-pulse rounded mb-4"></div>
                    <div className="h-2 bg-slate-200 animate-pulse rounded mb-4"></div>
                    <div className="h-12 bg-slate-200 animate-pulse rounded"></div>
                  </div>
                </div>
              ))
            ) : campaigns.length > 0 ? (
              campaigns.map((campaign, index) => (
                <motion.div
                  key={campaign._id}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: index * 0.1 }}
                  viewport={{ once: true }}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200 hover:shadow-xl transition-shadow"
                >
                  <div className="h-48 bg-slate-50 flex items-center justify-center border-b border-gray-100">
                    {campaign.image ? (
                      <img
                        src={campaign.image}
                        alt={campaign.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center">
                        <div className="w-16 h-16 bg-blue-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                          <svg
                            className="w-8 h-8 text-blue-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M13 10V3L4 14h7v7l9-11h-7z"
                            />
                          </svg>
                        </div>
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                          {campaign.category}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {campaign.title}
                    </h3>
                    <p className="text-blue-600 font-medium mb-3">
                      {campaign.ngo?.organizationName || "Verified NGO"}
                    </p>
                    <p className="text-gray-600 mb-4 text-sm leading-relaxed line-clamp-3">
                      {campaign.description}
                    </p>

                    <div className="flex justify-between text-sm text-gray-500 mb-2">
                      <span>{campaign.donors || 0} donors</span>
                      <span>
                        {Math.round(
                          ((campaign.raised || 0) / campaign.goal) * 100,
                        )}
                        % funded
                      </span>
                    </div>

                    <div className="mb-5">
                      <div className="flex justify-between text-sm font-medium text-gray-700 mb-2">
                        <span>
                          ${(campaign.raised || 0).toLocaleString()} raised
                        </span>
                        <span>${campaign.goal.toLocaleString()} goal</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <motion.div
                          className="bg-blue-500 h-2 rounded-full"
                          initial={{ width: 0 }}
                          whileInView={{
                            width: `${Math.min(((campaign.raised || 0) / campaign.goal) * 100, 100)}%`,
                          }}
                          transition={{
                            duration: 1.5,
                            delay: 0.5 + index * 0.2,
                          }}
                          viewport={{ once: true }}
                        />
                      </div>
                    </div>

                    {/* FIXED: was solid bg-blue-600, now outlined — less heavy */}
                    <Link
                      href={`/donor/campaigns/${campaign._id}`}
                      className="block w-full px-4 py-3 border-2 border-blue-600 text-blue-600 rounded-lg font-semibold hover:bg-blue-600 hover:text-white transition-all duration-200 text-center"
                    >
                      Donate Now
                    </Link>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-3 text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Active Campaigns
                </h3>
                <p className="text-gray-600">
                  Check back soon for new verified campaigns from our NGO
                  partners.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="relative bg-slate-50 border border-gray-200 rounded-3xl p-12 md:p-16 text-center overflow-hidden"
          >
            {/* Thin gradient accent at top */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-1 rounded-b-full bg-gradient-to-r from-blue-500 to-green-500" />

            {/* Soft blobs — barely visible, just add depth */}
            <div className="absolute -top-10 -left-10 w-48 h-48 bg-blue-100 rounded-full blur-3xl opacity-30 pointer-events-none" />
            <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-green-100 rounded-full blur-3xl opacity-30 pointer-events-none" />

            <div className="relative z-10">
              <p className="text-sm font-bold text-blue-600 uppercase tracking-widest mb-3">
                Join the movement
              </p>
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-5">
                Ready to make a difference?
              </h2>
              <p className="text-lg text-gray-500 mb-10 max-w-2xl mx-auto leading-relaxed">
                Join thousands of donors supporting verified NGO campaigns, or
                apply as an NGO to start raising funds for your cause.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="auth/signup?role=donor"
                  className="px-8 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all duration-200 shadow-md hover:shadow-lg text-lg"
                >
                  Start Donating
                </Link>
                <Link
                  href="auth/signup?role=ngo"
                  className="px-8 py-4 border-2 border-green-600 text-green-700 rounded-lg font-semibold hover:bg-green-50 transition-all duration-200 text-lg"
                >
                  Apply as NGO
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Global Footer */}
      <footer className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="relative inline-flex items-end gap-0 select-none text-3xl font-bold leading-none">
                  <span className="text-blue-400 font-black tracking-tight">
                    Aid
                  </span>
                  <span className="relative text-white font-black tracking-tight">
                    Link
                    <span className="absolute -bottom-1 left-0 w-full h-0.5 rounded-full bg-gradient-to-r from-blue-400 to-green-400 opacity-60" />
                  </span>
                </span>
              </div>
              <p className="text-gray-400 mb-4">
                The trusted fundraising platform connecting verified NGOs with
                generous donors. Every organization is admin-verified before
                they can raise funds.
              </p>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4">Platform</h4>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    For Donors
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    For NGOs
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Verification Process
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Success Stories
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Help Center
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Contact Us
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Community
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Resources
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-gray-400">
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Cookie Policy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition-colors">
                    Security
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>
              &copy; 2026 AidLink. All rights reserved. Made with ❤️ for a
              better world.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
