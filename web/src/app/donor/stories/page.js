"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { impactAPI } from "@/lib/api";
import AidAssist from "@/components/AidAssist";
import DonorNavbar from "@/components/DonorNavbar";

/* ══════════════════════════════════════════════════
   IMAGE LIGHTBOX
══════════════════════════════════════════════════ */
function Lightbox({ images, startIndex, onClose }) {
  const [current, setCurrent] = useState(startIndex);
  const total = images.length;

  const prev = useCallback(() => setCurrent(i => (i - 1 + total) % total), [total]);
  const next = useCallback(() => setCurrent(i => (i + 1) % total), [total]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [prev, next, onClose]);

  // Prevent body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-md"
        onClick={onClose}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Counter */}
        {total > 1 && (
          <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-black/50 text-white text-sm font-bold px-4 py-1.5 rounded-full z-10">
            {current + 1} / {total}
          </div>
        )}

        {/* Prev arrow */}
        {total > 1 && (
          <button
            onClick={(e) => { e.stopPropagation(); prev(); }}
            className="absolute left-4 md:left-8 z-10 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/25 text-white transition-all hover:scale-105 active:scale-95"
            aria-label="Previous image"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}

        {/* Main image */}
        <motion.div
          key={current}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="max-w-[90vw] max-h-[85vh] flex items-center justify-center px-16"
          onClick={(e) => e.stopPropagation()}
        >
          <img
            src={`http://localhost:5000${images[current]}`}
            alt={`Image ${current + 1}`}
            className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl select-none"
            draggable={false}
          />
        </motion.div>

        {/* Next arrow */}
        {total > 1 && (
          <button
            onClick={(e) => { e.stopPropagation(); next(); }}
            className="absolute right-4 md:right-8 z-10 w-12 h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/25 text-white transition-all hover:scale-105 active:scale-95"
            aria-label="Next image"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        {/* Dot indicators */}
        {total > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={(e) => { e.stopPropagation(); setCurrent(i); }}
                className={`rounded-full transition-all duration-200 ${i === current ? "w-6 h-2.5 bg-white" : "w-2.5 h-2.5 bg-white/40 hover:bg-white/70"}`}
                aria-label={`Go to image ${i + 1}`}
              />
            ))}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

/* ══════════════════════════════════════════════════
   3-DOT COMMENT MENU  — fixed-position viewport anchor
   Uses getBoundingClientRect so it NEVER gets clipped
   by any parent overflow or scroll container.
══════════════════════════════════════════════════ */
function CommentMenu({ comment, currentUserId, onEdit, onDelete }) {
  const [menuPos, setMenuPos] = useState(null); // { top, left, openUp }
  const triggerRef = useRef(null);
  const menuRef    = useRef(null);
  const isOwner    = comment.user?._id === currentUserId;

  if (!isOwner) return null;

  const open = menuPos !== null;

  const openMenu = (e) => {
    e.stopPropagation();
    if (open) { setMenuPos(null); return; }
    const rect = triggerRef.current.getBoundingClientRect();
    const menuH = 96; // approx height of the two-item dropdown
    const openUp = window.innerHeight - rect.bottom < menuH + 8;
    setMenuPos({
      // pin right edge of menu to right edge of trigger
      left: rect.right - 164,          // 164 = min-width of menu
      top:  openUp ? rect.top - menuH - 6 : rect.bottom + 6,
    });
  };

  // Close on outside click or scroll
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (
        menuRef.current  && !menuRef.current.contains(e.target) &&
        triggerRef.current && !triggerRef.current.contains(e.target)
      ) setMenuPos(null);
    };
    const closeOnScroll = () => setMenuPos(null);
    document.addEventListener("mousedown", close);
    window.addEventListener("scroll", closeOnScroll, true);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [open]);

  return (
    <div className="flex-shrink-0">
      <button
        ref={triggerRef}
        onClick={openMenu}
        className="w-7 h-7 flex items-center justify-center rounded-full text-gray-400 dark:text-slate-500 hover:bg-blue-100 dark:hover:bg-slate-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        aria-label="Comment options"
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <circle cx="4"  cy="10" r="1.5" />
          <circle cx="10" cy="10" r="1.5" />
          <circle cx="16" cy="10" r="1.5" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.13 }}
            /* Fixed positioning — completely independent of parent overflow */
            style={{ position: "fixed", top: menuPos.top, left: menuPos.left, zIndex: 9999 }}
            className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden w-[164px]"
          >
            <button
              onClick={(e) => { e.stopPropagation(); setMenuPos(null); onEdit(); }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-900/25 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit comment
            </button>
            <div className="border-t border-gray-100 dark:border-slate-700/60 mx-2" />
            <button
              onClick={(e) => { e.stopPropagation(); setMenuPos(null); onDelete(); }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete comment
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   DELETE CONFIRMATION MODAL
══════════════════════════════════════════════════ */
function DeleteModal({ onConfirm, onCancel, loading }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onCancel]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 16 }}
        transition={{ duration: 0.2 }}
        className="bg-white dark:bg-slate-800 rounded-[24px] shadow-2xl border border-gray-200 dark:border-slate-700 p-6 w-full max-w-sm"
      >
        <div className="flex items-center justify-center w-14 h-14 rounded-[18px] bg-red-50 dark:bg-red-900/20 mx-auto mb-5">
          <svg className="w-7 h-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </div>
        <h3 className="text-lg font-black text-gray-900 dark:text-white text-center mb-1">Delete comment?</h3>
        <p className="text-sm text-gray-500 dark:text-slate-400 text-center font-medium mb-6">
          This action cannot be undone. Your comment will be permanently removed.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-slate-300 font-bold text-sm hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2 shadow-md"
          >
            {loading && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
            {loading ? "Deleting…" : "Yes, delete"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════
   REPLY ROW (Sub-component for CommentRow)
══════════════════════════════════════════════════ */
function ReplyRow({ reply, commentId, postId, currentUserId, formatDate, onDeleted, onUpdated, onReply, commentOwnerId }) {
  const [editMode, setEditMode] = useState(false);
  const [editText, setEditText] = useState(reply.content);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  const editRef = useRef(null);
  const isOwner = reply.user?._id === currentUserId;
  const canReply = reply.user?.role === 'ngo' && currentUserId === commentOwnerId;

  useEffect(() => {
    if (editMode && editRef.current) { editRef.current.focus(); editRef.current.select(); }
  }, [editMode]);

  const handleSaveEdit = async () => {
    if (!editText.trim() || editText.trim() === reply.content) { setEditMode(false); return; }
    setSaving(true);
    try {
      const res = await impactAPI.updateReply(postId, commentId, reply._id, editText.trim());
      if (res.success) onUpdated(reply._id, res.reply);
    } catch (err) { console.error("Edit reply error:", err); }
    finally { setSaving(false); setEditMode(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await impactAPI.deleteReply(postId, commentId, reply._id);
      if (res.success) onDeleted(reply._id, res.commentsCount);
    } catch (err) { console.error("Delete reply error:", err); }
    finally { setDeleting(false); setShowDeleteModal(false); }
  };

  return (
    <>
      {showDeleteModal && (
        <AnimatePresence>
          <DeleteModal loading={deleting} onConfirm={handleDelete} onCancel={() => setShowDeleteModal(false)} />
        </AnimatePresence>
      )}

      <motion.div
        layout
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 10 }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="flex items-start space-x-2 mt-2 group"
      >
      {/* Small Avatar */}
      <div className={`w-6 h-6 ${reply.user?.role === 'ngo' ? 'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400' : 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'} rounded-full flex items-center justify-center flex-shrink-0 font-bold text-[10px] mt-0.5 shadow-sm overflow-hidden`}>
        {reply.user?.profilePicture ? (
          <img src={reply.user.profilePicture} alt="" className="w-full h-full object-cover" />
        ) : (
          reply.user?.role === 'ngo' 
            ? (reply.user?.organizationName?.charAt(0).toUpperCase() || "N")
            : (reply.user?.name?.charAt(0).toUpperCase() || "D")
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="bg-gray-50 dark:bg-slate-700/40 border border-gray-100 dark:border-slate-600/30 rounded-[12px] px-3 py-1.5 inline-block max-w-full">
          <div className="font-extrabold text-[11px] text-gray-900 dark:text-slate-200 leading-tight mb-0.5">
            {reply.user?.role === 'ngo' ? reply.user?.organizationName : (reply.user?.name || "Donor")}
            {reply.user?.role === 'ngo' && <span className="ml-1.5 text-[9px] text-green-600 dark:text-green-400 font-black uppercase tracking-widest bg-green-50 dark:bg-green-900/20 px-1 py-0.5 rounded">Org</span>}
          </div>
          
          {editMode ? (
            <div className="flex flex-col gap-1.5 mt-1">
              <textarea
                ref={editRef}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); }
                  if (e.key === "Escape") { setEditMode(false); setEditText(reply.content); }
                }}
                rows={1}
                className="w-full min-w-[200px] rounded-lg border-2 border-blue-400 px-2 py-1 text-[13px] font-medium focus:outline-none bg-blue-50 dark:bg-slate-900 text-gray-900 dark:text-white resize-none transition-colors"
              />
              <div className="flex gap-2">
                <button onClick={handleSaveEdit} className="text-[10px] font-black text-blue-600 hover:text-blue-700 uppercase tracking-widest">
                  {saving ? "..." : "Save"}
                </button>
                <button onClick={() => { setEditMode(false); setEditText(reply.content); }} className="text-[10px] font-black text-gray-500 hover:text-gray-700 uppercase tracking-widest">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-gray-700 dark:text-slate-300 text-[13px] font-medium break-words leading-snug">
                {reply.content}
              </p>
              {reply.edited && <span className="text-[9px] text-gray-400 italic mt-0.5 block font-medium lowercase">(edited)</span>}
            </>
          )}
        </div>
        <div className="flex items-center gap-2 mt-1 ml-1">
          <span className="text-[9px] uppercase tracking-wider text-gray-400 dark:text-slate-500 font-bold">
            {formatDate(reply.createdAt)}
          </span>
          {canReply && (
            <button
              onClick={() => onReply()}
              className="text-[9px] font-black text-gray-500 hover:text-blue-600 transition-colors uppercase tracking-widest"
            >
              Reply
            </button>
          )}
          {isOwner && hovered && !editMode && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditMode(true)}
                className="text-[9px] font-bold text-green-500 hover:text-green-600 transition-colors uppercase tracking-widest"
              >
                Edit
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="text-[9px] font-bold text-red-400 hover:text-red-600 transition-colors uppercase tracking-widest"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
    </>
  );
}

/* ══════════════════════════════════════════════════
   SINGLE COMMENT ROW (With Threaded Replies)
══════════════════════════════════════════════════ */
function CommentRow({ comment, postId, currentUserId, formatDate, onUpdated, onDeleted, onReplyAdded, onReplyDeleted, onReplyUpdated }) {
  const [editMode, setEditMode]         = useState(false);
  const [editText, setEditText]         = useState(comment.content);
  const [saving, setSaving]             = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting]         = useState(false);
  const [hovered, setHovered]           = useState(false);
  
  // Reply State
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText]           = useState("");
  const [replying, setReplying]             = useState(false);

  const editRef = useRef(null);
  const replyRef = useRef(null);
  const isOwner = comment.user?._id === currentUserId;

  const handleSaveEdit = async () => {
    if (!editText.trim() || editText.trim() === comment.content) { setEditMode(false); return; }
    setSaving(true);
    try {
      const res = await impactAPI.updateComment(postId, comment._id, editText.trim());
      if (res.success) onUpdated(comment._id, res.comment);
    } catch (err) { console.error("Edit comment error:", err); }
    finally { setSaving(false); setEditMode(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await impactAPI.deleteComment(postId, comment._id);
      if (res.success) onDeleted(comment._id, res.commentsCount);
    } catch (err) { console.error("Delete comment error:", err); }
    finally { setDeleting(false); setShowDeleteModal(false); }
  };

  const handlePostReply = async () => {
    if (!replyText.trim()) return;
    setReplying(true);
    try {
      const res = await impactAPI.addReply(postId, comment._id, replyText.trim());
      if (res.success) {
        onReplyAdded(comment._id, res.reply, res.commentsCount);
        setReplyText("");
        setShowReplyInput(false);
      }
    } catch (err) { console.error("Post reply error:", err); }
    finally { setReplying(false); }
  };

  useEffect(() => {
    if (editMode && editRef.current) { editRef.current.focus(); editRef.current.select(); }
  }, [editMode]);

  useEffect(() => {
    if (showReplyInput && replyRef.current) { replyRef.current.focus(); }
  }, [showReplyInput]);

  return (
    <>
      {showDeleteModal && (
        <AnimatePresence>
          <DeleteModal loading={deleting} onConfirm={handleDelete} onCancel={() => setShowDeleteModal(false)} />
        </AnimatePresence>
      )}

      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="mb-1"
      >
        <motion.div
          layout
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4, scale: 0.97 }}
          className={`flex items-start space-x-3 rounded-[16px] px-2 py-2 -mx-2 transition-colors duration-150 ${
            hovered || showReplyInput
              ? "bg-blue-50/60 dark:bg-blue-900/10"
              : "bg-transparent"
          }`}
        >
          {/* Avatar */}
          <div className={`w-8 h-8 ${comment.user?.role === 'ngo' ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'} rounded-full flex items-center justify-center flex-shrink-0 font-bold shadow-inner text-sm mt-0.5 overflow-hidden`}>
            {comment.user?.profilePicture ? (
              <img src={comment.user.profilePicture} alt="" className="w-full h-full object-cover" />
            ) : (
              comment.user?.role === 'ngo' 
                ? (comment.user?.organizationName?.charAt(0).toUpperCase() || "N")
                : (comment.user?.name?.charAt(0).toUpperCase() || "D")
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {editMode ? (
              <div className="flex flex-col gap-2">
                <textarea
                  ref={editRef}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); }
                    if (e.key === "Escape") { setEditMode(false); setEditText(comment.content); }
                  }}
                  rows={2}
                  className="w-full rounded-xl border-2 border-blue-400 dark:border-blue-500 px-3.5 py-2.5 text-sm font-medium focus:outline-none bg-blue-50 dark:bg-slate-900 text-gray-900 dark:text-white resize-none transition-colors"
                />
                <div className="flex gap-2 items-center flex-wrap">
                  <button
                    onClick={handleSaveEdit}
                    disabled={saving || !editText.trim()}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 shadow"
                  >
                    {saving && <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                    {saving ? "Saving…" : "Save"}
                  </button>
                  <button
                    onClick={() => { setEditMode(false); setEditText(comment.content); }}
                    className="px-3 py-1.5 text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-1.5">
                <div className="flex-1 min-w-0">
                  <div className="bg-white dark:bg-slate-700/60 border border-gray-100 dark:border-slate-600/50 rounded-[14px] px-3.5 py-2.5 inline-block max-w-full group/box text-wrap">
                    <div className="font-extrabold text-[13px] text-gray-900 dark:text-slate-200 tracking-tight leading-none mb-1">
                      {comment.user?.role === 'ngo' ? comment.user?.organizationName : (comment.user?.name || "Donor")}
                      {comment.user?.role === 'ngo' && <span className="ml-1.5 text-[9px] text-green-600 dark:text-green-400 font-black uppercase tracking-widest bg-green-50 dark:bg-green-900/20 px-1 py-0.5 rounded">Org</span>}
                    </div>
                    <p className="text-gray-700 dark:text-slate-300 text-sm font-medium break-words leading-relaxed text-wrap">
                      {comment.content}
                    </p>
                  </div>
                  
                  {/* Actions Bar */}
                    <div className="flex items-center gap-3 mt-1.5 ml-1">
                      <span className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-slate-500 font-bold">
                        {formatDate(comment.createdAt)}
                      </span>
                      {comment.user?.role === 'donor' && isOwner && (
                        <button
                          onClick={() => setShowReplyInput(!showReplyInput)}
                          className={`text-[10px] font-black uppercase tracking-widest transition-colors ${showReplyInput ? "text-blue-600" : "text-gray-500 hover:text-blue-600"}`}
                        >
                          Reply
                        </button>
                      )}
                    {comment.edited && (
                      <span className="text-[10px] text-gray-400 dark:text-slate-500 font-medium italic lowercase">(edited)</span>
                    )}
                  </div>
                </div>

                {/* 3-dot menu — only for owner, visible on hover */}
                <div className={`transition-opacity duration-150 mt-0.5 ${hovered && isOwner ? "opacity-100" : "opacity-0"}`}>
                  <CommentMenu
                    comment={comment}
                    currentUserId={currentUserId}
                    onEdit={() => setEditMode(true)}
                    onDelete={() => setShowDeleteModal(true)}
                  />
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* REPLIES THREAD */}
        <div className="ml-10 border-l-2 border-gray-100 dark:border-slate-700/50 pl-4">
          {/* Existing Replies */}
          {comment.replies?.length > 0 && (
            <div className="space-y-1">
              {comment.replies.map(reply => (
                <ReplyRow
                  key={reply._id}
                  reply={reply}
                  commentId={comment._id}
                  postId={postId}
                  currentUserId={currentUserId}
                  formatDate={formatDate}
                  onDeleted={(rid, n) => onReplyDeleted(comment._id, rid, n)}
                  onUpdated={(rid, updatedReply) => onReplyUpdated(comment._id, rid, updatedReply)}
                  onReply={() => setShowReplyInput(true)}
                  commentOwnerId={comment.user?._id}
                />
              ))}
            </div>
          )}
          

          {/* Inline Reply Input */}
          <AnimatePresence>
            {showReplyInput && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 overflow-hidden"
              >
                <div className="flex items-start gap-2 bg-blue-100/50 dark:bg-blue-900/20 p-2 rounded-xl">
                  <div className="w-6 h-6 bg-blue-600 dark:bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-black text-white">
                    {comment.user?.name?.charAt(0).toUpperCase() || "D"}
                  </div>
                  <div className="flex-1 flex flex-col gap-2">
                    <input
                      ref={replyRef}
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to ${comment.user?.name?.split(' ')[0]}...`}
                      className="w-full bg-transparent border-none focus:ring-0 text-[13px] font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 py-0.5"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handlePostReply();
                        if (e.key === "Escape") setShowReplyInput(false);
                      }}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setShowReplyInput(false)}
                        className="px-2 py-1 text-[10px] font-bold text-gray-500 hover:text-gray-700 dark:hover:text-slate-300 transition-colors uppercase tracking-widest"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handlePostReply}
                        disabled={replying || !replyText.trim()}
                        className="px-3 py-1 bg-blue-600 text-white text-[10px] font-black rounded-lg transition-all disabled:opacity-50 uppercase tracking-widest shadow-sm"
                      >
                        {replying ? "..." : "Reply"}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════
   STORY IMAGE GRID  (click to open lightbox)
══════════════════════════════════════════════════ */
function StoryImages({ images }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  if (!images || images.length === 0) return null;

  const gridClass =
    images.length === 1 ? "grid-cols-1" :
    images.length === 2 ? "grid-cols-2" :
    "grid-cols-3";

  const cellClass = (idx) =>
    images.length === 1 ? "col-span-1 h-[400px]" :
    (images.length === 2 || images.length === 3) && idx === 0 ? "col-span-2 h-[300px]" :
    "h-[140px]";

  return (
    <>
      {lightboxIndex !== null && (
        <Lightbox
          images={images}
          startIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
      <div className={`grid gap-2 mb-6 ${gridClass}`}>
        {images.map((image, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setLightboxIndex(idx)}
            className={`relative rounded-[16px] overflow-hidden shadow-sm group cursor-zoom-in ${cellClass(idx)}`}
            aria-label={`View image ${idx + 1}`}
          >
            <img
              src={`http://localhost:5000${image}`}
              alt={`Impact ${idx + 1}`}
              className="w-full h-full object-cover border border-gray-100 dark:border-slate-700 rounded-[16px] transition-transform duration-300 group-hover:scale-[1.03]"
            />
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors duration-200 rounded-[16px] flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/50 rounded-full p-2">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                </svg>
              </div>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════ */
export default function StoriesPage() {
  const router = useRouter();
  const [user, setUser]                   = useState(null);
  const [stories, setStories]             = useState([]);
  const [loading, setLoading]             = useState(true);
  const [search, setSearch]               = useState("");
  const [selectedNgo, setSelectedNgo]     = useState("");
  const [commentInputs, setCommentInputs] = useState({});
  const [showComments, setShowComments]   = useState({});

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    const u = JSON.parse(userData);
    if (u.role === "admin") { router.push("/admin/dashboard"); return; }
    if (u.role !== "donor") { router.push("/auth/login"); return; }
    setUser(u);
    fetchStories();
  }, [router]);

  const fetchStories = useCallback(async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (selectedNgo) params.ngoId = selectedNgo;
      const response = await impactAPI.getAll(params);
      if (response.success) {
        const uid = JSON.parse(localStorage.getItem("user"))?._id;
        setStories(response.impactPosts.map(s => ({
          ...s,
          isLiked: s.likes?.some(l => l.user._id === uid) || false,
        })));
      }
    } catch (err) { console.error("Fetch stories error:", err); }
    finally { setLoading(false); }
  }, [search, selectedNgo]);

  useEffect(() => { fetchStories(); }, [fetchStories]);

  useEffect(() => {
    const id = setInterval(() => { if (!search && !selectedNgo) fetchStories(); }, 30000);
    return () => clearInterval(id);
  }, [search, selectedNgo, fetchStories]);

  const handleLike = async (postId) => {
    try {
      const res = await impactAPI.toggleLike(postId);
      if (res.success) {
        setStories(prev => prev.map(s =>
          s._id === postId ? { ...s, likesCount: res.likesCount, isLiked: res.liked, likes: res.likes } : s
        ));
      }
    } catch (err) { console.error("Like error:", err); }
  };

  const handleComment = async (postId) => {
    const content = commentInputs[postId];
    if (!content?.trim()) return;
    try {
      const res = await impactAPI.addComment(postId, content.trim());
      if (res.success) {
        setStories(prev => prev.map(s =>
          s._id === postId
            ? { ...s, commentsCount: res.commentsCount, comments: [...(s.comments || []), res.comment] }
            : s
        ));
        setCommentInputs(prev => ({ ...prev, [postId]: "" }));
      }
    } catch (err) { console.error("Add comment error:", err); }
  };

  const handleCommentUpdated = (postId, commentId, updated) => {
    setStories(prev => prev.map(s => {
      if (s._id !== postId) return s;
      return { ...s, comments: s.comments.map(c => c._id === commentId ? { ...c, content: updated.content, edited: true } : c) };
    }));
  };

  const handleCommentDeleted = (postId, commentId, newCount) => {
    setStories(prev => prev.map(s => {
      if (s._id !== postId) return s;
      return {
        ...s,
        commentsCount: newCount ?? Math.max(0, (s.commentsCount || 1) - 1),
        comments: s.comments.filter(c => c._id !== commentId),
      };
    }));
  };

  const handleReplyAdded = (postId, commentId, reply, newCount) => {
    setStories(prev => prev.map(s => {
      if (s._id !== postId) return s;
      return {
        ...s,
        commentsCount: newCount,
        comments: s.comments.map(c => 
          c._id === commentId ? { ...c, replies: [...(c.replies || []), reply] } : c
        )
      };
    }));
  };

  const onReplyDeleted = (commentId, replyId, newCount) => {
    setStories(prev => prev.map(p => ({
      ...p,
      comments: p.comments.map(c => 
        c._id === commentId 
          ? { ...c, replies: c.replies.filter(r => r._id !== replyId) } 
          : c
      ),
      commentsCount: newCount
    })));
  };

  const onReplyUpdated = (commentId, replyId, updatedReply) => {
    setStories(prev => prev.map(p => ({
      ...p,
      comments: p.comments.map(c => 
        c._id === commentId 
          ? { ...c, replies: c.replies.map(r => r._id === replyId ? updatedReply : r) } 
          : c
      )
    })));
  };

  const formatDate = (dateString) => {
    const diffMs = Math.abs(Date.now() - new Date(dateString));
    const m = Math.floor(diffMs / 60000);
    const h = Math.floor(diffMs / 3600000);
    const d = Math.floor(diffMs / 86400000);
    if (m < 1) return "Just now";
    if (m < 60) return `${m}m ago`;
    if (h < 24) return `${h}h ago`;
    if (d === 1) return "Yesterday";
    if (d < 7) return `${d}d ago`;
    if (d < 30) return `${Math.floor(d / 7)}w ago`;
    if (d < 365) return `${Math.floor(d / 30)}mo ago`;
    return `${Math.floor(d / 365)}y ago`;
  };

  const getUniqueNgos = () => [...new Map(stories.filter(s => s?.ngo).map(s => [s.ngo._id, s.ngo])).values()];
  const toggleComments = (id) => setShowComments(prev => ({ ...prev, [id]: !prev[id] }));

  /* ─── Loading ─── */
  if (loading) return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans">
      <DonorNavbar />
      <div className="flex items-center justify-center h-[80vh]">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-slate-200 dark:border-slate-700 border-t-blue-600 rounded-full animate-spin mb-4" />
          <p className="text-gray-500 dark:text-slate-400 font-semibold animate-pulse">Loading updates…</p>
        </div>
      </div>
    </div>
  );

  if (!user) return null;

  /* ─── Render ─── */
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <DonorNavbar />

      {/* ── HEADER ── */}
      <section className="bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/30 dark:to-[#0f172a] pt-12 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <span className="text-blue-600 dark:text-blue-400 font-black text-xs uppercase tracking-widest bg-blue-100 dark:bg-blue-900/30 px-3 py-1 rounded-full mb-3 inline-block shadow-sm">Impact Updates</span>
            <h1 className="text-3xl md:text-5xl font-black text-blue-950 dark:text-white tracking-tight mt-2">Stories of Impact</h1>
            <p className="text-gray-500 dark:text-slate-400 font-medium text-lg mt-3 max-w-2xl">
              See the raw, real-world difference your contributions are making, directly from the field.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── FEED ── */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-12 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-6">

          {/* Filters */}
          <div className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm p-6 mb-10 border border-gray-100 dark:border-slate-700/80 flex flex-col md:flex-row gap-5 transition-colors duration-300">
            <div className="flex-1">
              <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-2">Search Stories</label>
              <div className="relative">
                <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search…"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-600 pl-12 pr-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white font-medium placeholder-gray-400 dark:placeholder-slate-500 transition-colors"
                />
              </div>
            </div>
            <div className="md:w-64">
              <label className="block text-[11px] font-black tracking-widest uppercase text-gray-400 dark:text-slate-500 mb-2">Filter by NGO</label>
              <select
                value={selectedNgo} onChange={(e) => setSelectedNgo(e.target.value)}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-600 px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white font-medium transition-colors cursor-pointer"
              >
                <option value="">All NGOs</option>
                {getUniqueNgos().map(n => <option key={n._id} value={n._id}>{n.organizationName}</option>)}
              </select>
            </div>
          </div>

          {/* Story cards */}
          <AnimatePresence>
            {stories.length > 0 ? (
              stories.filter(s => s?.ngo).map((story, index) => (
                <motion.div
                  key={story._id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm border border-gray-200 dark:border-slate-700/80 mb-8 overflow-hidden transition-colors duration-300"
                >
                  {/* Post header */}
                  <div className="p-6 border-b border-gray-100 dark:border-slate-700/50">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-[14px] flex items-center justify-center border border-blue-100 dark:border-blue-800/30 shadow-sm text-blue-600 dark:text-blue-400 font-black text-xl">
                        {story.ngo?.organizationName?.charAt(0) || "🌍"}
                      </div>
                      <div className="flex-1">
                        <div className="font-extrabold text-lg text-gray-900 dark:text-slate-100 line-clamp-1 leading-tight">{story.ngo?.organizationName || "Unknown NGO"}</div>
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mt-1">{formatDate(story.createdAt)}</div>
                      </div>
                    </div>
                  </div>

                  {/* Post body */}
                  <div className="p-6 pb-4">
                    <p className="text-gray-700 dark:text-slate-300 whitespace-pre-wrap mb-6 font-medium leading-relaxed">{story.content}</p>

                    {/* Images with lightbox */}
                    <StoryImages images={story.images} />

                    {/* Counts bar */}
                    <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-slate-700/50 mb-2">
                      <div>
                        {story.likesCount > 0
                          ? <span className="text-xs font-bold text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-700/50 px-2.5 py-1 rounded-md">{story.likesCount} {story.likesCount === 1 ? "like" : "likes"}</span>
                          : <span className="text-xs font-medium text-gray-400 dark:text-slate-500">Be the first to like</span>
                        }
                      </div>
                      {story.commentsCount > 0 && (
                        <button onClick={() => toggleComments(story._id)} className="text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors bg-gray-50 dark:bg-slate-700/50 px-2.5 py-1 rounded-md">
                          {story.commentsCount} {story.commentsCount === 1 ? "comment" : "comments"}
                        </button>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={() => handleLike(story._id)}
                        className={`flex-1 flex justify-center items-center space-x-2 py-2 px-4 rounded-xl transition-all ${story.isLiked ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 font-bold" : "text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50 font-semibold"} border border-transparent`}
                      >
                        <svg className="w-5 h-5" fill={story.isLiked ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                        <span>Like</span>
                      </button>
                      <button
                        onClick={() => toggleComments(story._id)}
                        className={`flex-1 flex justify-center items-center space-x-2 py-2 px-4 rounded-xl transition-all font-semibold ${showComments[story._id] ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50"} border border-transparent`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        <span>Comment</span>
                      </button>
                    </div>

                    {/* Comments section — opacity-only animation, no height clip, no scroll flash */}
                    {showComments[story._id] && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700/50"
                      >
                        {story.comments?.length > 0 && (
                          <div className="space-y-1 mb-4">
                            <AnimatePresence>
                              {story.comments.map(comment => (
                                <CommentRow
                                  key={comment._id}
                                  comment={comment}
                                  postId={story._id}
                                  currentUserId={user._id}
                                  formatDate={formatDate}
                                  onUpdated={(cid, u) => handleCommentUpdated(story._id, cid, u)}
                                  onDeleted={(cid, n) => handleCommentDeleted(story._id, cid, n)}
                                  onReplyAdded={(cid, r, n) => handleReplyAdded(story._id, cid, r, n)}
                                  onReplyDeleted={(cid, rid, n) => onReplyDeleted(cid, rid, n)}
                                  onReplyUpdated={(cid, rid, updated) => onReplyUpdated(cid, rid, updated)}
                                />
                              ))}
                            </AnimatePresence>
                          </div>
                        )}

                        {/* New comment input */}
                        <div className="flex space-x-3 pt-1">
                          <div className="w-10 h-10 bg-blue-600 dark:bg-blue-500 rounded-[14px] flex items-center justify-center flex-shrink-0 shadow-md">
                            <span className="text-white font-black text-sm">{user?.name?.charAt(0).toUpperCase() || "D"}</span>
                          </div>
                          <div className="flex-1 flex space-x-2">
                            <input
                              type="text"
                              value={commentInputs[story._id] || ""}
                              onChange={(e) => setCommentInputs(prev => ({ ...prev, [story._id]: e.target.value }))}
                              placeholder="Write a comment…"
                              className="flex-1 rounded-xl border border-gray-200 dark:border-slate-600 px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white transition-colors"
                              onKeyDown={(e) => { if (e.key === "Enter") handleComment(story._id); }}
                            />
                            <button
                              onClick={() => handleComment(story._id)}
                              className="bg-gray-900 dark:bg-blue-600 text-white rounded-xl px-5 py-2 text-sm font-bold hover:bg-gray-800 dark:hover:bg-blue-500 transition-colors shadow-md"
                            >
                              Post
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm border border-gray-100 dark:border-slate-700/80 p-16 text-center transition-colors">
                <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 rounded-[18px] flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner">🌍</div>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2">No updates available</h3>
                <p className="text-gray-500 dark:text-slate-400 font-medium">NGOs haven't shared any impact updates yet. Check back soon!</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
