"use client";
import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

export default function AdminNavbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);

  // State for logout confirmation
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/auth/login");
  };

  const isActive = (path) => pathname === path;

  const getNavLinkClass = (path) => {
    const baseClass =
      "px-4 py-2 font-medium transition-all duration-200 relative";
    return isActive(path)
      ? `${baseClass} text-white`
      : `${baseClass} text-gray-400 hover:text-white`;
  };

  return (
    <header className="bg-gray-900 shadow-lg border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-3 group"
          >
            <span className="relative inline-flex items-end gap-0 select-none">
              <span className="text-2xl font-black tracking-tight text-blue-400">
                Aid
              </span>
              <span className="relative text-2xl font-black tracking-tight text-green-400">
                Link
                <span className="absolute -bottom-1 left-0 w-full h-0.5 rounded-full bg-gradient-to-r from-blue-400 to-green-400 opacity-60" />
              </span>
            </span>
            <span className="text-blue-500 text-xl font-bold">Admin</span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {["dashboard", "verify", "campaigns", "impact", "analytics", "users"].map(
              (item) => {
                const path = `/admin/${item}`;
                return (
                  <Link
                    key={item}
                    href={path}
                    className={getNavLinkClass(path)}
                  >
                    <span className="capitalize">
                      {item.replace("verify", "Verify NGOs").replace("impact", "Impact Posts")}
                    </span>
                    {isActive(path) && (
                      <motion.div
                        layoutId="adminNav"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-full"
                      />
                    )}
                  </Link>
                );
              },
            )}
          </nav>

          {/* User Actions */}
          <div className="flex items-center gap-6">
            {user && (
              <div className="hidden md:flex flex-col text-right">
                <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">
                  Administrator
                </span>
                <span className="text-sm text-gray-200 font-medium">
                  {user.name}
                </span>
              </div>
            )}

            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="px-5 py-2.5 bg-gray-800 text-gray-300 rounded-xl font-bold text-sm hover:bg-red-600/10 hover:text-red-500 border border-gray-700 hover:border-red-500/50 transition-all duration-300"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* ADMIN LOGOUT CONFIRMATION MODAL */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-gray-800 border border-gray-700 rounded-[2.5rem] p-10 max-w-sm w-full text-center shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
            >
              <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-500/20">
                <svg
                  className="w-10 h-10 text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </div>

              <h2 className="text-2xl font-bold text-white mb-2">
                End Session?
              </h2>
              <p className="text-gray-400 mb-8 leading-relaxed">
                Are you sure you want to logout? You will need to
                re-authenticate to access the admin panel.
              </p>

              <div className="space-y-3">
                <button
                  onClick={handleLogout}
                  className="w-full py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-bold transition-all shadow-lg shadow-red-900/40"
                >
                  Confirm Logout
                </button>
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="w-full py-4 bg-transparent hover:bg-gray-700 text-gray-500 rounded-2xl font-bold transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
