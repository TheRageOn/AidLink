// Temporary in-memory store for verification codes
// In production, use Redis or database for persistence
class VerificationStore {
  constructor() {
    this.store = new Map();
    
    // Clean up expired codes every 5 minutes
    setInterval(() => {
      this.cleanupExpired();
    }, 5 * 60 * 1000);
  }

  /**
   * Store verification data
   * @param {string} token - Unique token
   * @param {Object} data - Verification data
   */
  set(token, data) {
    this.store.set(token, {
      ...data,
      timestamp: new Date()
    });
  }

  /**
   * Get verification data
   * @param {string} token - Unique token
   * @returns {Object|null} - Verification data or null
   */
  get(token) {
    return this.store.get(token) || null;
  }

  /**
   * Delete verification data
   * @param {string} token - Unique token
   */
  delete(token) {
    this.store.delete(token);
  }

  /**
   * Clean up expired verification codes
   * @param {number} expiryMinutes - Expiry time in minutes (default: 10)
   */
  cleanupExpired(expiryMinutes = 10) {
    const now = new Date();
    const expiredTokens = [];

    for (const [token, data] of this.store.entries()) {
      const age = (now - new Date(data.timestamp)) / (1000 * 60);
      if (age > expiryMinutes) {
        expiredTokens.push(token);
      }
    }

    expiredTokens.forEach(token => {
      this.store.delete(token);
    });

    if (expiredTokens.length > 0) {
      console.log(`Cleaned up ${expiredTokens.length} expired verification codes`);
    }
  }

  /**
   * Get store size (for debugging)
   * @returns {number} - Number of stored items
   */
  size() {
    return this.store.size;
  }
}

// Create singleton instance
const verificationStore = new VerificationStore();

module.exports = verificationStore;