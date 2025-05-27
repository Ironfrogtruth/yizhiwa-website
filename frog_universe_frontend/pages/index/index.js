// index.js
// 获取应用实例
const app = getApp()

Page({
  data: {
    motto: 'Hello Frog Universe!',
    userInfo: {},
    hasUserInfo: false,
    canIUse: wx.canIUse('button.open-type.getUserInfo'),
    canIUseGetUserProfile: false,
    canIUseOpenData: wx.canIUse('open-data.type.userAvatarUrl') && wx.canIUse('open-data.type.userNickName') // 如需尝试获取用户信息可改为false
  },
  
  onLoad() {
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true
      })
    }
  },

  // 原bindViewTap功能现在由navigateToLogs明确处理
  navigateToLogs() {
    wx.navigateTo({
      url: '../logs/logs'
    })
  },
  
  getUserProfile(e) {
    // 推荐使用wx.getUserProfile获取用户信息
    wx.getUserProfile({
      desc: '展示用户信息', 
      success: (res) => {
        console.log(res)
        this.setData({
          userInfo: res.userInfo,
          hasUserInfo: true
        })
        // Optionally, store user info in globalData or storage
        // app.globalData.userInfo = res.userInfo;
        // wx.setStorageSync('userInfo', res.userInfo);
      }
    })
  },

  getUserInfo(e) {
    // 不推荐使用getUserInfo获取用户信息
    console.log(e)
    this.setData({
      userInfo: e.detail.userInfo,
      hasUserInfo: true
    })
    // app.globalData.userInfo = e.detail.userInfo;
    // wx.setStorageSync('userInfo', e.detail.userInfo);
  },

  navigateToHabitTracking() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.promptLogin('/pages/habit-tracking/list/list');
    } else {
      wx.navigateTo({
        url: '/pages/habit-tracking/list/list'
      });
    }
  },

  navigateToDrawingAnalysis() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.promptLogin('/pages/drawing-analysis/upload/upload'); 
    } else {
      wx.navigateTo({
        url: '/pages/drawing-analysis/upload/upload' 
      });
    }
  },

  navigateToWaerwenGame() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.promptLogin('/pages/waerwen-game/index/index');
    } else {
      wx.navigateTo({
        url: '/pages/waerwen-game/index/index'
      });
    }
  },
  
  navigateToWabusiTranslate() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.promptLogin('/pages/wabusi-translate/translate/translate');
    } else {
      wx.navigateTo({
        url: '/pages/wabusi-translate/translate/translate'
      });
    }
  },

  promptLogin(redirectUrl) {
    wx.showModal({
      title: '请先登录',
      content: '您需要登录后才能访问此功能。',
      confirmText: '去登录',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // Navigate to your login page.
          // This path '/pages/auth/login' is an assumption.
          // You might need to create this page or use a different path.
          // Pass redirectUrl if your login page supports it
          wx.navigateTo({
            url: `/pages/auth/login?redirect=${encodeURIComponent(redirectUrl)}` // Ensure this path is correct
          });
        }
      }
    });
  }
})
