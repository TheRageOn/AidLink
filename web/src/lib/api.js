const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// Helper function to get auth token
const getAuthToken = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("token");
  }
  return null;
};

// Helper function for API calls
const apiCall = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const headers = {
    ...options.headers,
  };

  // Only set Content-Type for non-FormData requests
  if (!options.isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      // Create a proper error object that won't trigger Next.js error boundary
      const error = new Error(data.message || "API request failed");
      error.status = response.status;
      error.data = data;
      return { success: false, error: error.message, data: data };
    }

    return data;
  } catch (error) {
    // Handle network errors and other exceptions
    console.error('API call error:', error);
    return { 
      success: false, 
      error: error.message || "Network error occurred", 
      data: { message: error.message || "Network error occurred" }
    };
  }
};

// Campaign APIs
export const campaignsAPI = {
  getAll: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/campaigns${queryString ? `?${queryString}` : ""}`);
  },
  getById: (id) => apiCall(`/campaigns/${id}`),
  create: (formData) => {
    const token = getAuthToken();
    return fetch(`${API_BASE_URL}/campaigns`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }).then((res) => res.json());
  },
  update: (id, formData) => {
    const token = getAuthToken();
    return fetch(`${API_BASE_URL}/campaigns/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }).then((res) => res.json());
  },
  delete: (id) => apiCall(`/campaigns/${id}`, { method: "DELETE" }),
  getMyStats: () => apiCall("/campaigns/my-stats"),
};

// Donation APIs
export const donationsAPI = {
  create: (data) => apiCall("/donations", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  getUserDonations: (userId) => apiCall(`/donations/user/${userId}`),
  getCampaignDonations: (campaignId) => apiCall(`/donations/campaign/${campaignId}`),
};

// Payment APIs
export const paymentsAPI = {
  khalti: (data) => apiCall("/payments/khalti", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  stripe: (data) => apiCall("/payments/stripe", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  getStatus: (id) => apiCall(`/payments/${id}`),
};

// Impact APIs
export const impactAPI = {
  getAll: (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/impact${queryString ? `?${queryString}` : ""}`);
  },
  getMyPosts: () => apiCall("/impact/my-posts"),
  getById: (id) => apiCall(`/impact/${id}`),
  create: (formData) => {
    const token = getAuthToken();
    return fetch(`${API_BASE_URL}/impact`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }).then((res) => res.json());
  },
  update: (id, content) => {
    const token = getAuthToken();
    return fetch(`${API_BASE_URL}/impact/${id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content }),
    }).then((res) => res.json());
  },
  delete: (id) => apiCall(`/impact/${id}`, { method: "DELETE" }),
  toggleLike: (id) => apiCall(`/impact/${id}/like`, { method: "POST" }),
  addComment: (id, content) => apiCall(`/impact/${id}/comments`, {
    method: "POST",
    body: JSON.stringify({ content }),
  }),
  deleteComment: (postId, commentId) => apiCall(`/impact/${postId}/comments/${commentId}`, {
    method: "DELETE",
  }),
  updateComment: (postId, commentId, content) => apiCall(`/impact/${postId}/comments/${commentId}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  }),
  addReply: (postId, commentId, content) => apiCall(`/impact/${postId}/comments/${commentId}/replies`, {
    method: "POST",
    body: JSON.stringify({ content }),
  }),
  deleteReply: (postId, commentId, replyId) => apiCall(`/impact/${postId}/comments/${commentId}/replies/${replyId}`, {
    method: "DELETE",
  }),
  updateReply: (postId, commentId, replyId, content) => apiCall(`/impact/${postId}/comments/${commentId}/replies/${replyId}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  }),
};

// Admin APIs
export const adminAPI = {
  getPendingNGOs: () => apiCall("/admin/pending-ngos"),
  verifyNGO: (id, approved) => apiCall(`/admin/verify-ngo/${id}`, {
    method: "POST",
    body: JSON.stringify({ approved }),
  }),
  getCampaigns: () => {
    return apiCall(`/admin/campaigns`);
  },
  deleteCampaign: (id) => apiCall(`/admin/campaigns/${id}`, {
    method: "DELETE",
  }),
  getUsers: (role) => {
    const query = role ? `?role=${role}` : "";
    return apiCall(`/admin/users${query}`);
  },
  suspendUser: (id) => apiCall(`/admin/users/${id}/suspend`, {
    method: "POST",
  }),
  getImpactPosts: () => apiCall("/admin/impact-posts"),
  deleteImpactPost: (id) => apiCall(`/admin/impact-posts/${id}`, {
    method: "DELETE",
  }),
  getAnalytics: () => apiCall("/admin/analytics"),
  getNotifications: () => apiCall("/notifications"),
  markNotificationRead: (id) => apiCall(`/notifications/${id}/read`, { method: "PUT" }),
  markAllNotificationsRead: () => apiCall("/notifications/read-all", { method: "PUT" }),
  getUnreadCount: () => apiCall("/notifications/unread-count"),
  deleteNotification: (id) => apiCall(`/notifications/${id}`, { method: "DELETE" }),
};

// Auth APIs
export const authAPI = {
  signup: (formData) => {
    return fetch(`${API_BASE_URL}/auth/signup`, {
      method: "POST",
      body: formData,
    }).then((res) => res.json());
  },
  login: (data) => apiCall("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  }),
  getMe: () => apiCall("/auth/me"),
  changePassword: (data) => {
    return apiCall("/auth/change-password", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  updateProfilePicture: (file) => {
    const formData = new FormData();
    formData.append('profilePicture', file);
    
    return apiCall("/auth/profile-picture", {
      method: "PUT",
      body: formData,
      isFormData: true,
    });
  },
};

// Auth utilities for client-side token management
export const authUtils = {
  // Store auth token in localStorage
  storeToken: (token) => {
    localStorage.setItem('token', token);
  },

  // Get stored token
  getToken: () => {
    return localStorage.getItem('token');
  },

  // Remove stored token (logout)
  removeToken: () => {
    localStorage.removeItem('token');
  },

  // Check if user is logged in
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },
};

