// pages/waerwen-game/results/results.js
const api = require('../../../utils/api.js'); // For checking usage status if "Play Again"

Page({
  data: {
    score: 0,
    totalQuestions: 0,
    feedback: '祝贺你完成挑战！',
    ageTier: null,
    ageTierDisplay: '',
    scorePercentage: 0,
    isLoadingStatus: false, // For "Play Again" status check
  },

  onLoad: function (options) {
    const score = parseInt(options.score, 10) || 0;
    const totalQuestions = parseInt(options.total_questions, 10) || 0;
    const scorePercentage = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0;

    this.setData({
      score: score,
      totalQuestions: totalQuestions,
      feedback: decodeURIComponent(options.feedback || this.data.feedback),
      ageTier: options.age_tier || null,
      ageTierDisplay: this.getAgeTierDisplay(options.age_tier),
      scorePercentage: scorePercentage
    });
  },

  getAgeTierDisplay: function(tier) {
    if (tier === 'low') return '3-6岁启蒙';
    if (tier === 'mid') return '7-9岁历史';
    if (tier === 'high') return '10-12岁诗词';
    return '未知年龄段';
  },

  playAgain: function() {
    if (!this.data.ageTier) {
      wx.showToast({ title: '无法确定年龄段', icon: 'error' });
      // Fallback to game index if ageTier is missing for some reason
      wx.redirectTo({ url: '../index/index' });
      return;
    }
    
    this.setData({ isLoadingStatus: true });
    api.getWaerwenUsageStatus()
      .then(status => {
        this.setData({ isLoadingStatus: false });
        if (!status.is_subscribed && (status.free_plays_remaining_today || 0) <= 0) {
          wx.showModal({
            title: '提示',
            content: '今日免费次数已用完，订阅可无限畅玩哦！',
            confirmText: '去订阅',
            cancelText: '知道了',
            success: (res) => {
              if (res.confirm) {
                wx.navigateTo({ url: '../subscribe/subscribe' });
              }
            }
          });
        } else {
          // Navigate back to the game index, which will then navigate to game page
          // Or directly to game page if preferred, but index handles parameter passing well
          wx.redirectTo({ 
            url: `../index/index?auto_start_tier=${this.data.ageTier}` // Custom param to auto-select tier
            // Alternatively, directly to game page, but would need to pass num_questions again
            // url: `../game/game?age_tier=${this.data.ageTier}&num_questions=5` // Assuming default 5
          });
        }
      })
      .catch(err => {
        this.setData({ isLoadingStatus: false });
        wx.showToast({ title: '检查状态失败: ' + (err.error || '请重试'), icon: 'none' });
      });
  },

  navigateToHome: function() {
    wx.redirectTo({ // Use redirectTo to clear game pages from stack
      url: '../index/index'
    });
  }
});
