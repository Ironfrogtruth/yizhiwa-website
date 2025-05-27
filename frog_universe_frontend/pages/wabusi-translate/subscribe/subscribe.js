// pages/wabusi-translate/subscribe/subscribe.js
const api = require('../../../utils/api.js');

Page({
  data: {
    isSubscribing: false,
    error: '',
    successMessage: ''
  },

  onLoad: function (options) {
    // Any specific logic on load, e.g. different subscription plans
  },

  handleSubscribe: function() {
    this.setData({ isSubscribing: true, error: '', successMessage: '' });
    wx.showLoading({ title: '正在开通...' });

    api.subscribeToWabusi() // Use the correct API for Wabusi
      .then(response => {
        wx.hideLoading();
        this.setData({
          isSubscribing: false,
          successMessage: response.message || '订阅成功！您现在可以畅享娃布斯智能翻译服务了。'
        });
        wx.showToast({
          title: '订阅成功!',
          icon: 'success',
          duration: 2000
        });

        // Set a flag for previous page (translate page) to refresh usage status
        const pages = getCurrentPages();
        if (pages.length > 1) {
          const prevPage = pages[pages.length - 2];
          // Check if the previous page is the translate page and has the update function
          if (prevPage && prevPage.route === 'pages/wabusi-translate/translate/translate' && typeof prevPage.onSubscriptionUpdate === 'function') {
            prevPage.onSubscriptionUpdate();
          }
        }
        
        setTimeout(() => {
          wx.navigateBack();
        }, 2000);
      })
      .catch(err => {
        wx.hideLoading();
        console.error("Wabusi Subscription failed:", err);
        this.setData({
          isSubscribing: false,
          error: '订阅失败: ' + (err.error || '请稍后重试')
        });
      });
  }
});
