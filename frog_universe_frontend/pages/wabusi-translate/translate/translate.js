// pages/wabusi-translate/translate/translate.js
const api = require('../../../utils/api.js');
const util = require('../../../utils/util.js'); // For date formatting

Page({
  data: {
    originalText: '',
    charCount: 0,
    translatedText: '',
    
    ageGroupOptions: [
      { name: '3-5岁 (童言稚语)', value: 'toddler' },
      { name: '6-8岁 (活泼表达)', value: 'early_childhood' },
      { name: '9-12岁 (逻辑思考)', value: 'preadolescent' }
    ],
    selectedAgeGroup: 'toddler', // Default value

    usageStatus: {
      is_subscribed: false,
      free_requests_today_under_70_chars: 0,
      max_free_requests_under_70_chars_per_day: 3,
      char_limit_for_free_tier: 70,
      subscription_expires_at_formatted: ''
    },
    isLoadingStatus: true,
    isTranslating: false,
    lastTranslationWasFree: false,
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
      this.setData({ isLoadingStatus: false, error: '请先登录以使用翻译功能。' });
      wx.showModal({
        title: '请先登录',
        content: '您需要登录后才能使用智能翻译功能。',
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
    api.getWabusiUsageStatus()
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
        console.error("Failed to fetch Wabusi usage status:", err);
        this.setData({
          isLoadingStatus: false,
          error: '加载用户状态失败: ' + (err.error || '请稍后重试')
        });
      });
  },

  handleTextInput: function(event) {
    const text = event.detail.value;
    this.setData({
      originalText: text,
      charCount: text.length,
      error: '' // Clear error on input
    });
  },

  handleAgeGroupChange: function(event) {
    this.setData({
      selectedAgeGroup: event.detail.value
    });
  },

  handleTranslate: function() {
    if (!this.data.originalText.trim()) {
      this.setData({ error: '请输入您想转换的文字。' });
      wx.showToast({ title: '请输入文字', icon: 'none' });
      return;
    }

    // Explicitly check usage before API call for better UX
    const { is_subscribed, free_requests_today_under_70_chars, char_limit_for_free_tier, max_free_requests_under_70_chars_per_day } = this.data.usageStatus;
    const currentTextLength = this.data.originalText.length;

    if (!is_subscribed) {
      if (currentTextLength > char_limit_for_free_tier) {
        this.promptSubscription(`超过${char_limit_for_free_tier}字的翻译需要VIP特权哦！`);
        return;
      }
      if (free_requests_today_under_70_chars <= 0) {
        this.promptSubscription(`今日${char_limit_for_free_tier}字内免费翻译次数已用完。`);
        return;
      }
    }

    this.setData({ isTranslating: true, error: '', translatedText: '', lastTranslationWasFree: false });
    wx.showLoading({ title: '转换中...' });

    api.translateTextWabusi({
      original_text: this.data.originalText,
      child_age_group: this.data.selectedAgeGroup
    })
    .then(response => {
      wx.hideLoading();
      this.setData({
        isTranslating: false,
        translatedText: response.translated_text,
        lastTranslationWasFree: response.is_free_tier_used
      });
      this.fetchUsageStatus(); // Refresh usage status after successful translation
    })
    .catch(err => {
      wx.hideLoading();
      console.error("Translation failed:", err);
      this.setData({
        isTranslating: false,
        error: '翻译失败: ' + (err.error || '请稍后重试')
      });
      // If error is due to usage limit, prompt for subscription
      if (err.error && (err.error.includes("limit reached") || err.error.includes("需订阅"))) {
          this.promptSubscription(err.error);
      }
      this.fetchUsageStatus(); // Refresh usage status even on failure
    });
  },

  promptSubscription: function(message) {
    wx.showModal({
        title: '提示',
        content: message + '开通VIP畅享无限翻译！',
        confirmText: '去开通',
        cancelText: '知道了',
        success: (res) => {
          if (res.confirm) {
            this.navigateToSubscribe();
          }
        }
      });
  },

  navigateToHistory: function() {
    wx.navigateTo({
      url: '../history/history'
    });
  },

  navigateToSubscribe: function() {
    wx.navigateTo({
      url: '../subscribe/subscribe'
    });
  },
  
  // Called by subscribe page upon successful subscription
  onSubscriptionUpdate: function() {
    this.fetchUsageStatus();
  }
});
