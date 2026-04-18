"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { impactAPI } from "@/lib/api";
import AidAssist from "@/components/AidAssist";
import NGONavbar from "@/components/NGONavbar";

function DeleteModal({ onConfirm, onCancel, loading }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onCancel]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 16 }}
        transition={{ duration: 0.2 }}
        className="bg-white dark:bg-slate-800 rounded-[24px] shadow-2xl border border-gray-200 dark:border-slate-700 p-6 w-full max-w-sm"
      >
        <div className="flex items-center justify-center w-14 h-14 rounded-[18px] bg-red-50 dark:bg-red-900/20 mx-auto mb-5">
          <svg className="w-7 h-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-2">Confirm Delete</h3>
        <p className="text-gray-500 dark:text-slate-400 text-center text-sm font-medium mb-6 leading-relaxed">
          Are you sure you want to delete this? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 px-4 py-3 text-sm font-bold text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-700/50 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-700 dark:hover:text-slate-200 rounded-xl transition-all">Cancel</button>
          <button onClick={onConfirm} disabled={loading} className="flex-1 px-4 py-3 text-sm font-bold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-all shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
            {loading ? "Deleting..." : "Delete"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ReplyRow({ reply, commentId, postId, currentUserId, formatDate, onDeleted, onUpdated, onReply }) {
  const [editMode, setEditMode] = useState(false);
  const [editText, setEditText] = useState(reply.content);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  const editRef = useRef(null);
  const isOwner = reply.user?._id === currentUserId;
  const canReply = reply.user?.role === 'donor';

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
        layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        className="flex items-start space-x-2 mt-2 group"
      >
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
                className="w-full min-w-[200px] rounded-lg border-2 border-green-400 px-2 py-1 text-[13px] font-medium focus:outline-none bg-green-50 dark:bg-slate-900 text-gray-900 dark:text-white resize-none transition-colors"
              />
              <div className="flex gap-2">
                <button onClick={handleSaveEdit} className="text-[10px] font-black text-green-600 hover:text-green-700 uppercase tracking-widest">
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
          <span className="text-[9px] uppercase tracking-wider text-gray-400 dark:text-slate-500 font-bold">{formatDate(reply.createdAt)}</span>
          {canReply && (
            <button
              onClick={() => onReply()}
              className="text-[9px] font-black text-gray-500 hover:text-green-600 transition-colors uppercase tracking-widest"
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
              <button onClick={() => setShowDeleteModal(true)} className="text-[9px] font-bold text-red-400 hover:text-red-600 transition-colors tracking-widest uppercase">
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

function CommentRow({ comment, postId, currentUserId, formatDate, onDeleted, onReplyAdded, onReplyDeleted, onReplyUpdated }) {
  const [hovered, setHovered] = useState(false);
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const isOwner = comment.user?._id === currentUserId;
  const replyRef = useRef(null);

  useEffect(() => {
    if (showReplyInput && replyRef.current) { replyRef.current.focus(); }
  }, [showReplyInput]);

  const handlePostReply = async () => {
    if (!replyText.trim()) return;
    setReplying(true);
    try {
      const res = await impactAPI.addReply(postId, comment._id, replyText.trim());
      if (res.success) {
        onReplyAdded(comment._id, res.reply, res.commentsCount);
        setReplyText(""); setShowReplyInput(false);
      }
    } catch (err) { console.error("Post reply error:", err); }
    finally { setReplying(false); }
  };

  const [deleting, setDeleting] = useState(false);
  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await impactAPI.deleteComment(postId, comment._id);
      if (res.success) onDeleted(comment._id, res.commentsCount);
    } catch (err) { console.error("Delete comment error:", err); }
    finally { setDeleting(false); }
  };

  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} className="mb-2">
      <div className={`flex items-start space-x-3 rounded-2xl px-2 py-2 -mx-2 transition-colors ${hovered || showReplyInput ? "bg-green-50/60 dark:bg-green-900/10" : ""}`}>
        <div className={`w-8 h-8 ${comment.user?.role === 'ngo' ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'} rounded-full flex items-center justify-center flex-shrink-0 font-bold text-sm mt-0.5 overflow-hidden shadow-inner`}>
          {comment.user?.profilePicture ? (
            <img src={comment.user.profilePicture} alt="" className="w-full h-full object-cover" />
          ) : (
            comment.user?.role === 'ngo' 
              ? (comment.user?.organizationName?.charAt(0).toUpperCase() || "N")
              : (comment.user?.name?.charAt(0).toUpperCase() || "D")
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2">
            <div className="bg-white dark:bg-slate-700/60 border border-gray-100 dark:border-slate-600/50 rounded-[14px] px-3.5 py-2.5 inline-block max-w-full">
              <div className="font-extrabold text-[13px] text-gray-900 dark:text-slate-200 leading-none mb-1">
                {comment.user?.role === 'ngo' ? comment.user?.organizationName : (comment.user?.name || "Donor")}
                {comment.user?.role === 'ngo' && <span className="ml-1.5 text-[9px] text-green-600 dark:text-green-400 font-black uppercase tracking-widest bg-green-50 dark:bg-green-900/20 px-1 py-0.5 rounded">Org</span>}
              </div>
              <p className="text-gray-700 dark:text-slate-300 text-sm font-medium break-words leading-relaxed">
                {comment.content}
              </p>
            </div>
            {isOwner && hovered && (
              <button onClick={() => setShowDeleteModal(true)} disabled={deleting} className="mt-2 text-gray-400 hover:text-red-500 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1.5 ml-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{formatDate(comment.createdAt)}</span>
            {comment.user?.role === 'donor' && (
              <button 
                onClick={() => setShowReplyInput(!showReplyInput)} 
                className={`text-[10px] font-black uppercase tracking-widest transition-colors ${showReplyInput ? "text-green-600" : "text-gray-500 hover:text-green-600"}`}
              >
                Reply
              </button>
            )}
          </div>
        </div>
      </div>
      {showDeleteModal && (
        <AnimatePresence>
          <DeleteModal loading={deleting} onConfirm={handleDelete} onCancel={() => setShowDeleteModal(false)} />
        </AnimatePresence>
      )}
      <div className="ml-10 border-l-2 border-gray-100 dark:border-slate-700/50 pl-4">
        {comment.replies?.map(reply => (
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
          />
        ))}
        {showReplyInput && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 overflow-hidden">
            <div className="flex items-start gap-2 bg-green-50/50 dark:bg-green-900/10 p-2 rounded-xl border border-green-100/50 dark:border-green-800/20">
              <input
                ref={replyRef}
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm font-medium text-gray-900 dark:text-white"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handlePostReply();
                  if (e.key === "Escape") setShowReplyInput(false);
                }}
              />
              <button onClick={handlePostReply} disabled={replying || !replyText.trim()} className="px-3 py-1 bg-green-600 text-white text-[10px] font-black rounded-lg uppercase tracking-widest shadow-sm">{replying ? "..." : "Reply"}</button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default function NGOImpactFeedPage() {
  const router = useRouter();
  const [impactPosts, setImpactPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/auth/login"); return; }
    const userObj = JSON.parse(userData);
    if (userObj.role === "admin") { router.push("/admin/dashboard"); return; }
    if (userObj.role !== "ngo") { router.push("/auth/login"); return; }
    setUser(userObj);
    fetchImpactPosts();
  }, [router]);

  useEffect(() => {
    const interval = setInterval(fetchImpactPosts, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchImpactPosts = async () => {
    try {
      const userData = localStorage.getItem("user");
      if (!userData || JSON.parse(userData).role !== "ngo") { router.push("/auth/login"); return; }
      const response = await impactAPI.getMyPosts();
      if (response.success) setImpactPosts(response.impactPosts);
      else setError(response.message || "Failed to load impact posts");
    } catch (err) {
      console.error("Error fetching impact posts:", err);
      setError("Failed to load impact posts");
    } finally { setLoading(false); }
  };

  const handleDeletePost = async (postId) => {
    try {
      const response = await impactAPI.delete(postId);
      if (response.success) {
        setImpactPosts(impactPosts.filter(p => p._id !== postId));
        setDeleteConfirm(null);
      } else {
        setError(response.error || response.message || "Failed to delete impact post");
        setTimeout(() => setError(""), 5000);
      }
    } catch (err) { 
      setError("Failed to delete impact post"); 
      setTimeout(() => setError(""), 5000);
    }
  };

  const handleEditPost = (post) => { setEditingPost(post._id); setEditContent(post.content); };

  const handleSaveEdit = async (postId) => {
    const words = editContent.trim().split(/\s+/).filter(w => w.length > 0).length;
    if (words < 5) {
      setError(`Caption is too short (${words} words). Please use at least 5 words.`);
      setTimeout(() => setError(""), 5000);
      return;
    }

    try {
      const response = await impactAPI.update(postId, editContent);
      if (response.success) {
        setImpactPosts(impactPosts.map(p => p._id === postId ? { ...p, content: editContent } : p));
        setEditingPost(null); setEditContent("");
      } else {
        setError(response.error || response.message || "Failed to update impact post");
        setTimeout(() => setError(""), 5000);
      }
    } catch (err) { 
      setError("Failed to update impact post"); 
      setTimeout(() => setError(""), 5000);
    }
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

  const handleLike = async (postId) => {
    try {
      const res = await impactAPI.toggleLike(postId);
      if (res.success) {
        setImpactPosts(prev => prev.map(p =>
          p._id === postId ? { ...p, likesCount: res.likesCount, isLiked: res.liked, likes: res.likes } : p
        ));
      } else {
        setError(res.error || "Action failed");
        setTimeout(() => setError(""), 3000);
      }
    } catch (err) { console.error("Like error:", err); }
  };

  const [commentInputs, setCommentInputs] = useState({});
  const [showComments, setShowComments]     = useState({});

  const toggleComments = (id) => setShowComments(prev => ({ ...prev, [id]: !prev[id] }));

  const handleComment = async (postId) => {
    const content = commentInputs[postId];
    if (!content?.trim()) return;
    try {
      const res = await impactAPI.addComment(postId, content.trim());
      if (res.success) {
        setImpactPosts(prev => prev.map(p =>
          p._id === postId
            ? { ...p, commentsCount: res.commentsCount, comments: [...(p.comments || []), res.comment] }
            : p
        ));
        setCommentInputs(prev => ({ ...prev, [postId]: "" }));
      }
    } catch (err) { console.error("Add comment error:", err); }
  };

  const handleCommentUpdated = (postId, commentId, updated) => {
    setImpactPosts(prev => prev.map(p => {
      if (p._id !== postId) return p;
      return { ...p, comments: p.comments.map(c => c._id === commentId ? { ...c, content: updated.content, edited: true } : c) };
    }));
  };

  const handleCommentDeleted = (postId, commentId, newCount) => {
    setImpactPosts(prev => prev.map(p => {
      if (p._id !== postId) return p;
      return {
        ...p,
        commentsCount: newCount ?? Math.max(0, (p.commentsCount || 1) - 1),
        comments: p.comments.filter(c => c._id !== commentId),
      };
    }));
  };

  const handleReplyAdded = (postId, commentId, reply, newCount) => {
    setImpactPosts(prev => prev.map(p => {
      if (p._id !== postId) return p;
      return {
        ...p,
        commentsCount: newCount,
        comments: p.comments.map(c => 
          c._id === commentId ? { ...c, replies: [...(c.replies || []), reply] } : c
        )
      };
    }));
  };

  const onReplyDeleted = (postId, commentId, replyId, newCount) => {
    setImpactPosts(prev => prev.map(p => {
      if (p._id !== postId) return p;
      return {
        ...p,
        commentsCount: newCount,
        comments: p.comments.map(c => 
          c._id === commentId ? { ...c, replies: c.replies.filter(r => r._id !== replyId) } : c
        )
      };
    }));
  };

  const onReplyUpdated = (postId, commentId, replyId, updatedReply) => {
    setImpactPosts(prev => prev.map(p => {
      if (p._id !== postId) return p;
      return {
        ...p,
        comments: p.comments.map(c => 
          c._id === commentId 
            ? { ...c, replies: c.replies.map(r => r._id === replyId ? updatedReply : r) } 
            : c
        )
      };
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
        <NGONavbar />
        <div className="flex items-center justify-center h-[80vh]">
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 border-4 border-slate-200 dark:border-slate-700 border-t-green-600 dark:border-t-green-500 rounded-full animate-spin mb-4"></div>
            <p className="text-gray-500 dark:text-slate-400 font-bold tracking-wide animate-pulse">Loading impact updates...</p>
          </div>
        </div>
        <AidAssist />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] font-sans transition-colors duration-300">
      <NGONavbar />

      {/* Hero Header */}
      <section className="bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/30 dark:to-[#0f172a] pt-12 pb-16 border-b border-gray-100 dark:border-slate-800/60 transition-colors duration-300">
        <div className="max-w-3xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
            <span className="text-green-600 dark:text-green-400 font-black text-[10px] uppercase tracking-widest bg-green-100 dark:bg-green-900/30 px-3 py-1.5 rounded-full shadow-sm self-start">Impact Hub</span>
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tight">Impact Stories</h1>
            <p className="text-lg font-medium text-gray-500 dark:text-slate-400 max-w-2xl mt-1">
              Document and amplify the impact of your organization's work in the field. Real stories build real trust.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Canvas & Feed */}
      <section className="bg-slate-50 dark:bg-[#0f172a] py-10 transition-colors duration-300 min-h-[50vh]">
        <div className="max-w-3xl mx-auto px-6">

          {/* Create Post Card */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_4px_20px_rgb(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-700 p-5 mb-8 transition-colors">
            <div className="flex items-center gap-4">
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt="Profile" className="w-12 h-12 rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-sm flex-shrink-0" />
              ) : (
                <div className="w-12 h-12 bg-gradient-to-br from-green-600 to-emerald-700 rounded-full flex items-center justify-center text-white font-black text-lg shadow-sm flex-shrink-0">
                  {user?.organizationName?.charAt(0) || "N"}
                </div>
              )}
              <Link href="/ngo/impact/create" className="flex-1 bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-full px-5 py-3 text-gray-500 dark:text-slate-400 font-bold text-sm transition-colors cursor-pointer">
                Share an impact update with your donors...
              </Link>
              <Link href="/ngo/impact/create" className="flex-shrink-0 px-4 py-2.5 bg-green-600 hover:bg-green-700 dark:hover:bg-green-50 text-white text-sm font-bold rounded-xl shadow-sm transition-all">
                + Post
              </Link>
            </div>
          </motion.div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-2xl">
              <p className="text-red-600 dark:text-red-400 font-bold text-sm">{error}</p>
            </div>
          )}

          {/* Impact Posts Feed */}
          <div className="space-y-6">
            <AnimatePresence>
              {impactPosts.length > 0 ? impactPosts.map((post) => (
                <motion.div
                  key={post._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-white dark:bg-slate-800 rounded-[24px] shadow-[0_4px_20px_rgb(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-slate-700 overflow-hidden transition-colors"
                >
                  {/* Delete Confirmation Modal */}
                  <AnimatePresence>
                    {deleteConfirm === post._id && (
                      <div className="fixed inset-0 bg-gray-900/60 dark:bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white dark:bg-slate-900 rounded-[24px] p-8 max-w-md w-full shadow-2xl border border-gray-100 dark:border-slate-700 text-center">
                          <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-5 text-red-500">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </div>
                          <h3 className="text-xl font-black text-gray-900 dark:text-white mb-3">Remove Impact Post?</h3>
                          <div className="flex gap-3">
                            <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 font-bold rounded-xl transition">Keep Post</button>
                            <button onClick={() => handleDeletePost(post._id)} className="flex-1 py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition shadow-lg">Confirm Delete</button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>

                  {/* Post Header */}
                  <div className="px-6 pt-6 pb-4 border-b border-gray-100 dark:border-slate-700">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {user?.profilePicture ? (
                          <img src={user.profilePicture} alt="Profile" className="w-10 h-10 rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-sm" />
                        ) : (
                          <div className="w-10 h-10 bg-gradient-to-br from-green-600 to-emerald-700 rounded-full flex items-center justify-center text-white font-black shadow-sm">
                            {user?.organizationName?.charAt(0) || "N"}
                          </div>
                        )}
                        <div>
                          <div className="font-black text-gray-900 dark:text-white text-sm leading-tight">{user?.organizationName || "Your NGO"}</div>
                          <div className="text-[11px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">{formatDate(post.createdAt)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleEditPost(post)} className="p-2 text-gray-400 dark:text-slate-500 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-xl transition">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <button onClick={() => setDeleteConfirm(post._id)} className="p-2 text-gray-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Post Content */}
                  <div className="px-6 py-5">
                    {editingPost === post._id ? (
                      <div className="space-y-5">
                        <h3 className="text-lg font-black text-gray-900 dark:text-white">Edit Impact Update</h3>
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500">Update Caption</label>
                            <div className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${editContent.trim().split(/\s+/).filter(w => w.length > 0).length < 5 ? 'text-red-500 bg-red-50' : 'text-green-600 bg-green-50'}`}>
                              {editContent.trim().split(/\s+/).filter(w => w.length > 0).length} / 5 Words Min
                            </div>
                          </div>
                          <textarea 
                            value={editContent} 
                            onChange={(e) => setEditContent(e.target.value)} 
                            placeholder="Share your impact story..." 
                            rows={5} 
                            className={`w-full px-5 py-3.5 border rounded-xl bg-gray-50 dark:bg-slate-900 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-600 font-medium outline-none focus:ring-4 transition-all resize-y shadow-inner ${
                              editContent.trim().split(/\s+/).filter(w => w.length > 0).length < 5 
                              ? 'border-red-200 focus:border-red-400 focus:ring-red-100' 
                              : 'border-gray-200 dark:border-slate-700 focus:border-green-500 focus:ring-green-100 dark:focus:ring-green-900/20'
                            }`} 
                          />
                          {editContent.trim().split(/\s+/).filter(w => w.length > 0).length < 5 && (
                            <p className="mt-2 text-[11px] font-bold text-red-500 flex items-center gap-1">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                              Please add at least {5 - editContent.trim().split(/\s+/).filter(w => w.length > 0).length} more words.
                            </p>
                          )}
                          <p className="text-xs text-gray-400 dark:text-slate-500 font-medium mt-2">Images are immutable after publishing.</p>
                        </div>
                        {post.images?.length > 0 && (
                          <div>
                            <label className="block text-[11px] font-black uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">Attached Media</label>
                            <div className={`grid gap-2 ${post.images.length === 1 ? 'grid-cols-1' : post.images.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                              {post.images.map((image, idx) => (
                                <img key={idx} src={`http://localhost:5000${image}`} alt={`Impact ${idx + 1}`} className="w-full h-40 object-cover rounded-xl opacity-70" />
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex gap-3 pt-2">
                          <button onClick={() => { setEditingPost(null); setEditContent(""); }} className="flex-1 py-3 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-slate-300 font-bold rounded-xl transition">Cancel</button>
                          <button onClick={() => handleSaveEdit(post._id)} className="flex-1 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-md transition">Save Changes</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-gray-700 dark:text-slate-300 whitespace-pre-wrap mb-5 leading-relaxed font-medium">{post.content}</p>

                        {post.images?.length > 0 && (
                          <div className={`grid gap-2 mb-5 rounded-2xl overflow-hidden ${post.images.length === 1 ? 'grid-cols-1' : post.images.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                            {post.images.map((image, idx) => (
                              <img key={idx} src={`http://localhost:5000${image}`} alt={`Impact ${idx + 1}`} className="w-full object-cover" style={{ minHeight: '200px' }} />
                            ))}
                          </div>
                        )}

                        {/* Engagement Stats Bar */}
                        <div className="flex items-center justify-between py-3 border-t border-gray-100 dark:border-slate-700 text-xs font-bold text-gray-400 dark:text-slate-500">
                          <div className="flex items-center gap-2">
                            {post.likesCount > 0 && (
                              <span className="flex items-center gap-1.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-2.5 py-1 rounded-full">
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
                                {post.likesCount} {post.likesCount === 1 ? 'like' : 'likes'}
                              </span>
                            )}
                          </div>
                          {post.commentsCount > 0 && (
                            <button onClick={() => toggleComments(post._id)} className="hover:text-green-600 transition-colors">
                              {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
                            </button>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-around pt-3 border-t border-gray-100 dark:border-slate-700">
                          <button 
                            disabled 
                            title="You cannot like your own impact post"
                            className="flex items-center gap-2 px-5 py-2.5 text-gray-300 dark:text-slate-600 font-bold text-sm cursor-not-allowed"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                            Like
                          </button>
                          <button onClick={() => toggleComments(post._id)} className={`flex items-center gap-2 px-5 py-2.5 font-bold text-sm rounded-xl transition ${showComments[post._id] ? 'text-green-600 bg-green-50 dark:bg-green-900/20' : 'text-gray-500 dark:text-slate-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'}`}>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                            Comment
                          </button>
                          <button className="flex items-center gap-2 px-5 py-2.5 text-gray-500 dark:text-slate-400 font-bold text-sm rounded-xl transition hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m9.032 4.026a9.001 9.001 0 01-7.432 0m9.032-4.026A9.001 9.001 0 0112 3c-4.474 0-8.268 3.12-9.032 7.326m0 0A9.001 9.001 0 0012 21c4.474 0 8.268-3.12 9.032-7.326" /></svg>
                            Share
                          </button>
                        </div>

                        {/* NGO Comments Section */}
                        <AnimatePresence>
                          {showComments[post._id] && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700/50">
                              <div className="space-y-1 mb-4">
                                {post.comments?.map(comment => (
                                  <CommentRow 
                                    key={comment._id} 
                                    comment={comment} 
                                    postId={post._id} 
                                    currentUserId={user._id} 
                                    formatDate={formatDate} 
                                    onDeleted={(cid, n) => handleCommentDeleted(post._id, cid, n)} 
                                    onReplyAdded={(cid, r, n) => handleReplyAdded(post._id, cid, r, n)} 
                                    onReplyDeleted={(cid, rid, n) => onReplyDeleted(post._id, cid, rid, n)}
                                    onReplyUpdated={(cid, rid, updated) => onReplyUpdated(post._id, cid, rid, updated)}
                                  />
                                ))}
                              </div>
                              <div className="flex space-x-3 pt-2">
                                <div className="w-10 h-10 bg-green-600 rounded-[14px] flex items-center justify-center flex-shrink-0 text-white font-black text-sm">
                                  {user?.organizationName?.charAt(0) || "N"}
                                </div>
                                <div className="flex-1 flex gap-2">
                                  <input 
                                    type="text" value={commentInputs[post._id] || ""} 
                                    onChange={(e) => setCommentInputs(prev => ({ ...prev, [post._id]: e.target.value }))} 
                                    onKeyDown={(e) => { if (e.key === "Enter") handleComment(post._id); }}
                                    placeholder="Write a public comment..." 
                                    className="flex-1 bg-gray-50 dark:bg-slate-900 border border-gray-100 dark:border-slate-700 rounded-xl px-4 py-2 text-sm font-medium focus:ring-2 focus:ring-green-500 outline-none" 
                                  />
                                  <button onClick={() => handleComment(post._id)} className="bg-green-600 hover:bg-green-700 text-white rounded-xl px-5 py-2 text-sm font-bold transition shadow-sm">Post</button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </>
                    )}
                  </div>
                </motion.div>
              )) : (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-slate-800 rounded-[24px] shadow-sm border border-gray-100 dark:border-slate-700 p-16 text-center transition-colors">
                  <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mx-auto mb-5">
                    <svg className="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-3">No impact posts yet</h3>
                  <p className="text-gray-500 dark:text-slate-400 font-medium mb-8 max-w-sm mx-auto">Share your first impact update to show donors the real difference their contributions are making.</p>
                  <Link href="/ngo/impact/create" className="inline-flex items-center gap-2 px-8 py-3.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg transition">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Share First Story
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      <AidAssist />
    </div>
  );
}
