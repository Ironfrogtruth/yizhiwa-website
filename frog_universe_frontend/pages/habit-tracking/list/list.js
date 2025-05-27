// pages/habit-tracking/list/list.js
const api = require('../../../utils/api.js');

Page({
  data: {
    habits: [],
    isLoading: true,
    error: ''
  },

  onLoad: function (options) {
    this.fetchHabits();
  },

  onShow: function () {
    // Consider re-fetching if data might change frequently
    // this.fetchHabits();
  },

  fetchHabits: function () {
    this.setData({ isLoading: true, error: '' });
    api.getHabits()
      .then(data => {
        this.setData({
          habits: data,
          isLoading: false
        });
      })
      .catch(err => {
        console.error("Failed to fetch habits:", err);
        this.setData({
          isLoading: false,
          error: '加载习惯列表失败，请稍后重试。'
        });
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      });
  },

  navigateToChPkin: function (event) { // Corrected function name to match WXML
    const habitId = event.currentTarget.dataset.habitId;
    const habitName = event.currentTarget.dataset.habitName;
    if (!habitId) {
        console.error("No habitId found on tap event", event.currentTarget.dataset);
        wx.showToast({ title: '无法选择此习惯', icon: 'none' });
        return;
    }
    wx.navigateTo({
      url: `../checkin/checkin?habit_id=${habitId}&habit_name=${encodeURIComponent(habitName)}`
    });
  },

  onPullDownRefresh: function () {
    this.fetchHabits();
    wx.stopPullDownRefresh();
  }
})
