// pages/wabusi-translate/history/history.js
const api = require('../../../utils/api.js');
const util = require('../../../utils/util.js'); // For date formatting

Page({
  data: {
    history: [],
    isLoading: true,
    isFetchingMore: false,
    error: '',
    currentPage: 1,
    perPage: 10,
    totalPages: 1,
    allDataLoaded: false
  },

  onLoad: function (options) {
    // No initial fetch here, will be triggered by onShow
  },

  onShow: function() {
    this.setData({ 
        history: [], 
        currentPage: 1, 
        allDataLoaded: false, 
        isLoading: true 
    });
    this.checkLoginAndFetchHistory();
  },

  checkLoginAndFetchHistory: function() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.setData({ isLoading: false, error: '请先登录以查看翻译历史。' });
      wx.showModal({
        title: '请先登录',
        content: '您需要登录后才能查看翻译历史。',
        confirmText: '去登录',
        showCancel: false,
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/auth/login' }); 
          }
        }
      });
      return;
    }
    this.fetchHistory(true); // isInitialLoad = true
  },

  fetchHistory: function (isInitialLoad = false) {
    if (this.data.isFetchingMore && !isInitialLoad) return;
    if (this.data.allDataLoaded && !isInitialLoad) return;

    this.setData({ 
      isLoading: isInitialLoad, 
      isFetchingMore: !isInitialLoad,
      error: '' 
    });

    api.getWabusiHistory({ page: this.data.currentPage, per_page: this.data.perPage })
      .then(data => {
        const formattedHistory = data.history.map(item => ({
          ...item,
          created_at_formatted: util.formatTime(new Date(item.created_at)),
          child_age_group_display: this.getAgeGroupDisplay(item.child_age_group)
        }));

        this.setData({
          history: isInitialLoad ? formattedHistory : this.data.history.concat(formattedHistory),
          isLoading: false,
          isFetchingMore: false,
          totalPages: data.pages,
          allDataLoaded: this.data.currentPage >= data.pages
        });
      })
      .catch(err => {
        console.error("Failed to fetch Wabusi history:", err);
        this.setData({
          isLoading: false,
          isFetchingMore: false,
          error: '加载历史记录失败: ' + (err.error || '请稍后重试')
        });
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
  
  getAgeGroupDisplay: function(value) {
    // Matches the options on the translate page for consistency
    if (value === 'toddler') return '3-5岁';
    if (value === 'early_childhood') return '6-8岁';
    if (value === 'preadolescent') return '9-12岁';
    return '未知年龄段';
  },

  navigateToTranslate: function() {
    wx.navigateBack({ delta: 1 }); // Go back to translate page
    // Or use wx.redirectTo if you want to clear history stack to translate page
    // wx.redirectTo({ url: '../translate/translate' });
  },

  onPullDownRefresh: function () {
    this.setData({ currentPage: 1, allDataLoaded: false, history: [] });
    this.fetchHistory(true); 
    wx.stopPullDownRefresh();
  }
});
