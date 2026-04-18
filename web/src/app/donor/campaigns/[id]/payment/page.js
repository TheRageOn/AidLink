"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { paymentsAPI, campaignsAPI } from "@/lib/api";
import DonorNavbar from "@/components/DonorNavbar";
import AidAssist from "@/components/AidAssist";

export default function PaymentPage() {
  const params = useParams();
  const router = useRouter();
  const [amount, setAmount] = useState(500);
  const [paymentMethod, setPaymentMethod] = useState("khalti");
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    
    const user = JSON.parse(userData);
    if (user.role === "admin") { router.push("/admin/dashboard"); return; }
    if (user.role !== "donor") { router.push("/auth/login"); return; }

    const script = document.createElement('script');
    script.src = 'https://khalti.s3.ap-south-1.amazonaws.com/KhaltiCheckout/khalticheckout.js';
    script.async = true;
    document.body.appendChild(script);

    const fetchCampaign = async () => {
      try {
        const response = await campaignsAPI.getById(params.id);
        if (response.success) {
          setCampaign({
            id: response.campaign._id,
            title: response.campaign.title,
            organization: response.campaign.ngo?.organizationName || "NGO",
          });
          return;
        }
      } catch (error) { console.error("Error fetching campaign:", error); }
      // Fallback
      setCampaign({ id: params.id, title: "Campaign Loading...", organization: "Loading..." });
    };
    fetchCampaign();
  }, [params.id, router]);

  const initiateKhaltiPayment = async () => {
    if (amount < 1) {
      setError("Please enter a valid donation amount");
      setSuccess("");
      return;
    }

    setError("");
    setSuccess("");
    setProcessingPayment(true);

    try {
      const paymentData = { campaignId: params.id, amount, paymentMethod: "khalti" };
      const response = await paymentsAPI.khalti(paymentData);

      if (response.success && response.data?.payment_url) {
        window.location.href = response.data.payment_url;
      } else {
        setError(response.message || "Payment failed. Please try again.");
      }
    } catch (error) {
      console.error("Payment initiation error:", error);
      setError(error.message?.includes("Failed to fetch") ? "Unable to connect to payment service. Please try again later." : "Network error. Please check your connection and try again.");
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleDonate = async () => {
    if (paymentMethod === "khalti") {
      await initiateKhaltiPayment();
    } else {
      alert("Please use Khalti for now. Other payment methods coming soon.");
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const transactionId = urlParams.get('transaction_id');
    const pidx = urlParams.get('pidx');
    
    if (transactionId && pidx) verifyPayment(transactionId, pidx);
  }, [params.id, router]);

  const verifyPayment = async (transactionId, pidx) => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:5000/api/payments/verify/${transactionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pidx, transaction_id: transactionId })
      });

      const data = await response.json();
      if (data.success) {
        alert(`Payment successful! Your donation of NPR ${data.data.amount} has been recorded.`);
        router.push(`/donor/campaigns/${params.id}`);
      } else {
        alert(`Payment verification failed: ${data.message}`);
        router.push(`/donor/campaigns/${params.id}`);
      }
    } catch (error) {
      console.error("Payment verification error:", error);
      alert("Payment verification failed. Please contact support.");
      router.push(`/donor/campaigns/${params.id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <DonorNavbar />

      {/* Header & Back Button */}
      <section className="bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a] pt-8 pb-10 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-3xl mx-auto px-6">
          <Link href={`/donor/campaigns/${params.id}`} className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 mb-6 transition-colors bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-xl shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-gray-100 dark:border-slate-700/50">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
            Back to Campaign
          </Link>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3">
             <span className="text-blue-600 dark:text-blue-400 font-black text-[10px] uppercase tracking-widest bg-blue-100 dark:bg-blue-900/30 px-3 py-1.5 rounded-full shadow-sm self-start">Secure Checkout</span>
             <h1 className="text-2xl md:text-3xl font-black text-blue-950 dark:text-white tracking-tight">Complete Your Donation</h1>
             <p className="text-sm font-medium text-gray-500 dark:text-slate-400 max-w-2xl">
               You are securely contributing to <span className="font-bold text-gray-900 dark:text-white">{campaign?.title}</span> hosted by <span className="font-bold text-gray-900 dark:text-white">{campaign?.organization}</span>.
             </p>
          </motion.div>
        </div>
      </section>

      {/* Canvas & Payment Box */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-8 transition-colors duration-300">
        <div className="max-w-3xl mx-auto px-6">
          
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_4px_20px_rgb(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-700 p-6 md:p-8 transition-colors">
            
            {/* Error and Success Messages */}
            {error && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-[12px] text-red-700 dark:text-red-400">
                <div className="flex items-start gap-3">
                  <div className="bg-red-100 dark:bg-red-900/50 p-2 rounded-lg text-red-600 dark:text-red-400">
                     <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div>
                    <p className="font-bold text-base leading-tight">Payment Issue</p>
                    <p className="text-xs font-medium mt-1">{error}</p>
                    {error.includes("only needs NPR") && (
                      <p className="text-xs mt-2 font-bold text-red-600 dark:text-red-400">Please adjust your donation amount and try again.</p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {success && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-[12px] text-green-700 dark:text-green-400">
                <div className="flex items-start gap-3">
                  <div className="bg-green-100 dark:bg-green-900/50 p-2 rounded-lg text-green-600 dark:text-green-400">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div>
                    <p className="font-bold text-base leading-tight">Success</p>
                    <p className="text-xs font-medium mt-1">{success}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Donation Amount */}
            <div className="mb-8">
              <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-3">Enter Donation Amount (NPR)</label>
              <div className="relative">
                 <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                    <span className="text-gray-400 dark:text-slate-500 font-black text-lg">NPR</span>
                 </div>
                 <input
                   type="number"
                   value={amount}
                   onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
                   className="w-full rounded-[16px] border border-gray-200 dark:border-slate-600 pl-16 pr-5 py-3.5 text-2xl font-black text-gray-900 dark:text-white placeholder:text-gray-300 dark:placeholder:text-slate-600 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 focus:border-blue-500 dark:focus:border-blue-500 outline-none transition bg-white dark:bg-slate-900 shadow-inner"
                   placeholder="0"
                   min="1"
                 />
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {[500, 1000, 2500, 5000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setAmount(amt)}
                    className={`flex-1 min-w-[calc(25%-6px)] md:min-w-[0] px-3 py-2.5 rounded-lg font-black text-xs transition-all shadow-sm ${
                      amount === amt
                        ? "bg-blue-600 dark:bg-blue-600 text-white shadow-md relative z-10"
                        : "bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-600 border border-transparent dark:border-slate-600"
                    }`}
                  >
                    {amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method Selection */}
            <div className="mb-8">
              <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-3">Select Payment Gateway</label>
              <div className="grid md:grid-cols-2 gap-4">
                {/* Khalti */}
                <button
                  onClick={() => setPaymentMethod("khalti")}
                  className={`p-4 rounded-[16px] border-2 text-left transition-all relative overflow-hidden group ${
                    paymentMethod === "khalti"
                      ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="w-10 h-10 bg-purple-600 rounded-[10px] flex items-center justify-center text-white font-black text-lg shadow-sm">K</div>
                    <div>
                      <div className="font-extrabold text-gray-900 dark:text-white text-base">Khalti Wallet</div>
                      <div className="text-xs font-medium text-gray-500 dark:text-slate-400">Mobile Banking</div>
                    </div>
                  </div>
                  {paymentMethod === "khalti" && <div className="absolute inset-0 border-2 border-blue-600 rounded-[16px] pointer-events-none opacity-20"></div>}
                </button>

                {/* Stripe Placeholder */}
                <button
                  onClick={() => setPaymentMethod("stripe")}
                  disabled
                  className={`p-4 rounded-[16px] border text-left transition-all opacity-50 cursor-not-allowed ${
                    paymentMethod === "stripe"
                      ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-[10px] flex items-center justify-center text-white font-black text-lg shadow-sm">S</div>
                    <div>
                      <div className="font-extrabold text-gray-900 dark:text-white text-base">Stripe</div>
                      <div className="text-xs font-medium text-gray-500 dark:text-slate-400">Cards (Coming Soon)</div>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="bg-gray-50 dark:bg-slate-800/80 rounded-[16px] p-6 mb-8 border border-gray-100 dark:border-slate-700">
              <h3 className="text-base font-black text-gray-900 dark:text-white mb-4 tracking-tight">Donation Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500 dark:text-slate-400">Campaign</span>
                  <span className="text-xs font-bold text-gray-900 dark:text-white text-right max-w-[50%] truncate">{campaign?.title}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500 dark:text-slate-400">Recipient</span>
                  <span className="text-xs font-bold text-gray-900 dark:text-white">{campaign?.organization}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-gray-500 dark:text-slate-400">Method</span>
                  <span className="text-xs font-bold text-gray-900 dark:text-white capitalize">{paymentMethod}</span>
                </div>
                <div className="border-t border-dashed border-gray-200 dark:border-slate-700 pt-3 mt-3">
                  <div className="flex justify-between items-end">
                    <span className="text-sm font-black text-gray-900 dark:text-white">Total Secured</span>
                    <span className="text-lg font-black text-blue-600 dark:text-blue-400">NPR {amount.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Donate Button */}
            <motion.button
              onClick={handleDonate}
              disabled={loading || processingPayment || amount < 1}
              whileHover={{ scale: (loading || processingPayment || amount < 1) ? 1 : 1.02 }}
              whileTap={{ scale: (loading || processingPayment || amount < 1) ? 1 : 0.98 }}
              className="w-full py-4 bg-blue-600 dark:bg-blue-600 text-white font-black rounded-[14px] hover:bg-blue-700 dark:hover:bg-blue-500 transition-all duration-200 shadow-[0_4px_14px_rgba(37,99,235,0.2)] dark:shadow-[0_4px_20px_rgba(37,99,235,0.4)] disabled:opacity-50 disabled:cursor-not-allowed text-base tracking-wide"
            >
              {processingPayment ? "Preparing Khalti Link..." : 
               loading ? "Confirming..." : 
               `Proceed to Pay`}
            </motion.button>

            <div className="mt-5 flex flex-col items-center gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                <svg className="w-3 h-3 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 0116 0zm-3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 0l-2 2a1 1 0 001.414 1.414L9 12.414l2.293 2.293a1 1 0 001.414-1.414l-2-2z" clipRule="evenodd" /></svg>
                <span>End-to-End Encrypted</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
