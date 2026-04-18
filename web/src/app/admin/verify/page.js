"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import ImageModal from "@/components/ImageModal";
import AdminNavbar from "@/components/AdminNavbar";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function AdminVerifyPage() {
  const router = useRouter();
  const [pendingNGOs, setPendingNGOs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New State for Professional Verification Card
  const [verificationAction, setVerificationAction] = useState(null); // { ngo, approved: boolean }
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData || JSON.parse(userData).role !== "admin") {
      router.push("/auth/login");
      return;
    }
    fetchPendingNGOs();
  }, [router]);

  const fetchPendingNGOs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        "http://localhost:5000/api/admin/pending-ngos",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();

      if (data.success && data.ngo) {
        const transformedNGOs = data.ngo.map((ngo) => ({
          id: ngo._id,
          organizationName: ngo.organizationName,
          email: ngo.email,
          phone: ngo.phone,
          panNumber: ngo.panNumber,
          officialWebsite: ngo.officialWebsite,
          panPhoto: ngo.panPhoto
            ? ngo.panPhoto.startsWith("data:")
              ? ngo.panPhoto
              : `http://localhost:5000${ngo.panPhoto}`
            : null,
          submittedDate: new Date(ngo.createdAt).toLocaleDateString(),
        }));
        setPendingNGOs(transformedNGOs);
      }
    } catch (error) {
      toast.error("Error fetching pending list");
    } finally {
      setLoading(false);
    }
  };

  const executeVerification = async () => {
    if (!verificationAction) return;
    const { ngo, approved } = verificationAction;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:5000/api/admin/verify-ngo/${ngo.id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ 
            approved,
            reason: !approved ? rejectionReason : undefined
          }),
        },
      );

      const data = await response.json();

      if (data.success) {
        setPendingNGOs(pendingNGOs.filter((item) => item.id !== ngo.id));
        setRejectionReason("");
        toast.success(
          approved
            ? `${ngo.organizationName} approved!`
            : "NGO registration rejected.",
        );
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      toast.error(error.message || "Action failed");
    } finally {
      setVerificationAction(null);
    }
  };

  const openImageModal = (imageSrc) => {
    setSelectedImage(imageSrc);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      <AdminNavbar />
      <ToastContainer theme="dark" position="bottom-right" />

      <div className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold mb-2">Verify NGOs</h1>
          <p className="text-gray-400">
            Review and verify NGO registrations before they can access the
            platform.
          </p>
        </motion.div>

        {loading ? (
          <div className="text-center py-20 text-gray-500">
            Processing records...
          </div>
        ) : pendingNGOs.length > 0 ? (
          <div className="space-y-6">
            {pendingNGOs.map((ngo, index) => (
              <motion.div
                key={ngo.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gray-800 rounded-3xl shadow-xl border border-gray-700 overflow-hidden"
              >
                <div className="p-8">
                  <div className="grid lg:grid-cols-2 gap-12">
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-2xl font-bold text-white mb-1">
                          {ngo.organizationName}
                        </h3>
                        <p className="text-sm text-gray-500 font-medium">
                          Applied on {ngo.submittedDate}
                        </p>
                      </div>

                      <div className="space-y-4">
                        <InfoItem icon="📧" label="Email" value={ngo.email} />
                        <InfoItem icon="📞" label="Phone" value={ngo.phone} />
                        <InfoItem
                          icon="🆔"
                          label="PAN Number"
                          value={ngo.panNumber}
                          font="mono"
                        />
                        <InfoItem
                          icon="🌐"
                          label="Official Website"
                          value={
                            ngo.officialWebsite ? (
                              <a 
                                href={ngo.officialWebsite} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-400 hover:text-blue-300 hover:underline flex items-center gap-1 transition-colors"
                              >
                                {ngo.officialWebsite.replace(/^https?:\/\//, '')}
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                              </a>
                            ) : "Not provided"
                          }
                        />
                      </div>
                    </div>

                    <div className="bg-gray-900/50 p-6 rounded-2xl border border-gray-700/50">
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">
                        Identity Document
                      </h4>
                      {ngo.panPhoto ? (
                        <div
                          className="relative group cursor-pointer overflow-hidden rounded-xl"
                          onClick={() => openImageModal(ngo.panPhoto)}
                        >
                          <img
                            src={ngo.panPhoto}
                            alt="PAN Card"
                            className="w-full h-48 object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-full text-sm font-bold border border-white/20">
                              View Full Document
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="h-48 flex items-center justify-center bg-gray-800 rounded-xl border-2 border-dashed border-gray-700 text-gray-500">
                          No photo provided
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-8 py-5 bg-gray-950/30 border-t border-gray-700/50 flex gap-4">
                  <button
                    onClick={() =>
                      setVerificationAction({ ngo, approved: true })
                    }
                    className="flex-1 py-3.5 bg-green-600 hover:bg-green-500 text-white rounded-2xl font-bold transition-all shadow-lg shadow-green-900/20"
                  >
                    Verify & Approve
                  </button>
                  <button
                    onClick={() =>
                      setVerificationAction({ ngo, approved: false })
                    }
                    className="px-8 py-3.5 bg-transparent hover:bg-red-600/10 text-red-500 border border-red-500/20 rounded-2xl font-bold transition-all"
                  >
                    Reject Registration
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="bg-gray-800 rounded-3xl p-20 text-center border border-gray-700">
            <span className="text-5xl mb-4 block">✨</span>
            <h3 className="text-2xl font-bold text-white">Queue Empty</h3>
            <p className="text-gray-500 mt-2">
              All NGO registration requests have been processed.
            </p>
          </div>
        )}
      </div>

      {/* REUSABLE PROFESSIONAL VERIFICATION MODAL */}
      <AnimatePresence>
        {verificationAction && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-800 border border-gray-700 rounded-[2.5rem] p-10 max-w-md w-full text-center shadow-2xl"
            >
              <div
                className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${verificationAction.approved ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"}`}
              >
                {verificationAction.approved ? (
                  <svg
                    className="w-10 h-10"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-10 h-10"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                )}
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {verificationAction.approved
                  ? "Approve NGO?"
                  : "Reject Request?"}
              </h2>
              <p className="text-gray-400 mb-6 leading-relaxed">
                {verificationAction.approved
                  ? `Once approved, ${verificationAction.ngo.organizationName} will be notified and can immediately start posting campaigns.`
                  : `Are you sure you want to reject ${verificationAction.ngo.organizationName}? This will remove their application.`}
              </p>

              {!verificationAction.approved && (
                <div className="mb-6 text-left">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 px-1">
                    Reason for Rejection (Optional)
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Blurry PAN photo, incomplete organization details..."
                    className="w-full bg-gray-900 border border-gray-700 rounded-2xl p-4 text-gray-300 focus:border-red-500 outline-none transition-colors resize-none h-24 text-sm"
                  />
                </div>
              )}
              <div className="flex flex-col gap-3">
                <button
                  onClick={executeVerification}
                  className={`w-full py-4 rounded-2xl font-bold text-white transition shadow-lg ${verificationAction.approved ? "bg-green-600 hover:bg-green-500" : "bg-red-600 hover:bg-red-500"}`}
                >
                  Confirm{" "}
                  {verificationAction.approved ? "Approval" : "Rejection"}
                </button>
                <button
                  onClick={() => {
                    setVerificationAction(null);
                    setRejectionReason("");
                  }}
                  className="w-full py-4 bg-transparent hover:bg-gray-700 text-gray-500 rounded-2xl font-bold transition"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ImageModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedImage(null);
        }}
        imageSrc={selectedImage}
        alt="NGO Identity Document"
      />
    </div>
  );
}

// Small helper component for the info items
function InfoItem({ icon, label, value, font = "sans" }) {
  return (
    <div className="flex items-start gap-3">
      <div className="text-lg">{icon}</div>
      <div>
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-0.5">
          {label}
        </p>
        <p className={`text-gray-300 font-${font} text-sm`}>{value}</p>
      </div>
    </div>
  );
}
