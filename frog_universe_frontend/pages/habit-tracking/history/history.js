// pages/habit-tracking/history/history.js
const api = require('../../../utils/api.js');
const util = require('../../../utils/util.js'); // For date formatting

Page({
  data: {
    checkins: [],
    isLoading: true,
    isFetchingMore: false,
    error: '',
    currentPage: 1,
    perPage: 10, // How many items per page
    totalPages: 1,
    allDataLoaded: false // To prevent further requests when all data is loaded
  },

  onLoad: function (options) {
    this.checkLoginAndFetchHistory();
  },

  onShow: function() {
    // Refresh data if needed, e.g. if a check-in was just made
    // For simplicity, we'll re-fetch from page 1
    // A more sophisticated approach might involve checking if a refresh is truly needed
    this.setData({ 
        checkins: [], 
        currentPage: 1, 
        allDataLoaded: false, 
        isLoading: true 
    });
    this.checkLoginAndFetchHistory();
  },

  checkLoginAndFetchHistory: function() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.setData({ isLoading: false, error: '您尚未登录，无法查看打卡历史。' });
      wx.showModal({
        title: '提示',
        content: '请先登录后查看历史。',
        confirmText: '去登录',
        showCancel: false, // Or handle cancel appropriately
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/auth/login' }); // Adjust if your login page path is different
          }
        }
      });
      return;
    }
    this.fetchHistory(true); // isInitialLoad = true
  },

  fetchHistory: function (isInitialLoad = false) {
    if (this.data.isFetchingMore && !isInitialLoad) return; // Prevent multiple simultaneous fetches for loadMore
    if (this.data.allDataLoaded && !isInitialLoad) return; // All data already loaded

    this.setData({ 
      isLoading: isInitialLoad, 
      isFetchingMore: !isInitialLoad,
      error: '' 
    });

    api.getHabitCheckins({ page: this.data.currentPage, per_page: this.data.perPage })
      .then(data => {
        const formattedEntries = data.entries.map(entry => ({
          ...entry,
          created_at_formatted: util.formatTime(new Date(entry.created_at)),
          verified_at_formatted: entry.verified_at ? util.formatTime(new Date(entry.verified_at)) : '',
          status_display: this.getDisplayStatus(entry.status),
          status_class: this.getStatusClass(entry.status)
        }));

        this.setData({
          checkins: isInitialLoad ? formattedEntries : this.data.checkins.concat(formattedEntries),
          isLoading: false,
          isFetchingMore: false,
          totalPages: data.pages,
          allDataLoaded: this.data.currentPage >= data.pages
        });
      })
      .catch(err => {
        console.error("Failed to fetch checkin history:", err);
        this.setData({
          isLoading: false,
          isFetchingMore: false,
          error: '加载历史记录失败，请稍后重试。'
        });
        wx.showToast({
          title: '加载历史失败',
          icon: 'none'
        })
      });
  },

  loadMoreHistory: function() {
    if (!this.data.isFetchingMore && !this.data.allDataLoaded) {
      this.setData({
        currentPage: this.data.currentPage + 1
      });
      this.fetchHistory(false); // Not initial load
    }
  },
  
  getDisplayStatus: function(status) {
    switch(status) {
      case 'pending_verification': return '待审核';
      case 'verified': return '已通过 ✓';
      case 'rejected': return '未通过 ✗';
      default: return '未知状态';
    }
  },

  getStatusClass: function(status) {
    switch(status) {
      case 'pending_verification': return 'status-pending';
      case 'verified': return 'status-verified';
      case 'rejected': return 'status-rejected';
      default: return 'status-unknown';
    }
  },

  previewImage: function(event) {
    const src = event.currentTarget.dataset.src;
    if (src) {
      wx.previewImage({
        current: src,
        urls: [src]
      });
    }
  },

  onPullDownRefresh: function () {
    this.setData({ currentPage: 1, allDataLoaded: false, checkins: [] });
    this.fetchHistory(true); // isInitialLoad = true
    wx.stopPullDownRefresh();
  }
})
