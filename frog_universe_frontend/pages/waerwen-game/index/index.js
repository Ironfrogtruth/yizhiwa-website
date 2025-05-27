// pages/waerwen-game/index/index.js
const api = require('../../../utils/api.js');
const util = require('../../../utils/util.js'); // For date formatting

Page({
  data: {
    usageStatus: {
      is_subscribed: false,
      free_plays_remaining_today: 0,
      max_free_plays_per_day: 3,
      subscription_expires_at_formatted: ''
    },
    isLoadingStatus: true,
    selectedAgeTier: null, // 'low', 'mid', 'high'
    
    numQuestionsOptions: [5, 10, 15], // User can choose 5, 10, or 15 questions
    numQuestionsIndex: 0, // Default to 5 questions (index 0)
    selectedNumQuestions: 5,

    error: ''
  },

  onLoad: function (options) {
    // No initial fetch here, will be triggered by onShow
  },

  onShow: function() {
    // This will run every time the page is shown
    this.checkLoginAndFetchStatus();
  },

  checkLoginAndFetchStatus: function() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.setData({ isLoadingStatus: false, error: '请先登录以开始游戏。' });
      wx.showModal({
        title: '请先登录',
        content: '您需要登录后才能进行智慧问答游戏。',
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
    this.fetchUsageStatus();
  },

  fetchUsageStatus: function() {
    this.setData({ isLoadingStatus: true, error: '' });
    api.getWaerwenUsageStatus()
      .then(data => {
        this.setData({
          usageStatus: {
            ...data,
            subscription_expires_at_formatted: data.subscription_expires_at ? util.formatTime(new Date(data.subscription_expires_at)) : 'N/A'
          },
          isLoadingStatus: false
        });
      })
      .catch(err => {
        console.error("Failed to fetch usage status:", err);
        this.setData({
          isLoadingStatus: false,
          error: '加载用户状态失败: ' + (err.error || '请稍后重试')
        });
      });
  },

  selectAgeTier: function(event) {
    const tier = event.currentTarget.dataset.tier;
    this.setData({
      selectedAgeTier: tier,
      error: '' // Clear error when user interacts
    });
  },

  bindNumQuestionsChange: function(e) {
    const index = e.detail.value;
    this.setData({
      numQuestionsIndex: index,
      selectedNumQuestions: this.data.numQuestionsOptions[index]
    });
  },

  startGame: function() {
    if (!this.data.selectedAgeTier) {
      this.setData({ error: '请先选择一个挑战难度！' });
      wx.showToast({ title: '请选择难度', icon: 'none' });
      return;
    }

    if (!this.data.usageStatus.is_subscribed && (this.data.usageStatus.free_plays_remaining_today || 0) <= 0) {
      wx.showModal({
        title: '提示',
        content: '今日免费次数已用完，订阅可无限畅玩哦！',
        confirmText: '去订阅',
        cancelText: '知道了',
        success: (res) => {
          if (res.confirm) {
            this.navigateToSubscribe();
          }
        }
      });
      return;
    }

    wx.navigateTo({
      url: `../game/game?age_tier=${this.data.selectedAgeTier}&num_questions=${this.data.selectedNumQuestions}`
    });
  },

  navigateToSubscribe: function() {
    wx.navigateTo({
      url: '../subscribe/subscribe'
    });
  },

  onPullDownRefresh: function () {
    this.checkLoginAndFetchStatus();
    wx.stopPullDownRefresh();
  }
});
