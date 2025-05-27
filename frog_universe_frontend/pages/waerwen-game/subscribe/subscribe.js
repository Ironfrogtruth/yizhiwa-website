// pages/waerwen-game/subscribe/subscribe.js
const api = require('../../../utils/api.js');

Page({
  data: {
    isSubscribing: false,
    error: '',
    successMessage: ''
  },

  onLoad: function (options) {
    // You can add any specific logic on load if needed, e.g., different subscription plans
  },

  handleSubscribe: function() {
    this.setData({ isSubscribing: true, error: '', successMessage: '' });
    wx.showLoading({ title: '正在开通...' });

    api.subscribeToWaerwen()
      .then(response => {
        wx.hideLoading();
        this.setData({
          isSubscribing: false,
          successMessage: response.message || '订阅成功！您现在可以无限畅玩娃尔文智慧问答了。'
        });
        wx.showToast({
          title: '订阅成功!',
          icon: 'success',
          duration: 2000
        });

        // Optionally, set a flag for previous page to refresh usage status
        const pages = getCurrentPages();
        if (pages.length > 1) {
          const prevPage = pages[pages.length - 2]; // Previous page instance
          if (prevPage && typeof prevPage.onSubscriptionUpdate === 'function') {
            prevPage.onSubscriptionUpdate(); // Call a custom method on prev page
          }
        }
        
        // Navigate back after a short delay
        setTimeout(() => {
          wx.navigateBack();
        }, 2000);
      })
      .catch(err => {
        wx.hideLoading();
        console.error("Subscription failed:", err);
        this.setData({
          isSubscribing: false,
          error: '订阅失败: ' + (err.error || '请稍后重试')
        });
      });
  }
});
