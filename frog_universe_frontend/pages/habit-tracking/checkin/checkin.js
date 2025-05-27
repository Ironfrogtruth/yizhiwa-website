// pages/habit-tracking/checkin/checkin.js
const api = require('../../../utils/api.js');

Page({
  data: {
    habitId: null,
    habitName: '未知习惯',
    tempPhotoPath: '', // Local temp path from wx.chooseMedia
    photoUrl: '',      // URL after "upload" (can be placeholder)
    isUploading: false,
    isSubmitting: false,
    error: ''
  },

  onLoad: function (options) {
    if (options.habit_id && options.habit_name) {
      this.setData({
        habitId: options.habit_id,
        habitName: decodeURIComponent(options.habit_name)
      });
    } else {
      wx.showToast({
        title: '未指定习惯',
        icon: 'error',
        duration: 2000
      });
      // Optionally navigate back if habitId is essential
      // wx.navigateBack(); 
    }
  },

  chooseImage: function () {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.setData({
          tempPhotoPath: tempFilePath,
          photoUrl: '', // Reset previous photoUrl if any
          error: ''
        });
        // Simulate upload
        this.simulateUpload(tempFilePath);
      },
      fail: (err) => {
        console.log('chooseImage fail', err);
        if (err.errMsg !== "chooseMedia:fail cancel") {
            this.setData({ error: '选择图片失败' });
        }
      }
    });
  },

  simulateUpload: function (filePath) {
    this.setData({ isUploading: true });
    wx.showLoading({ title: '上传中...' });

    // Simulate network delay for upload
    setTimeout(() => {
      // In a real scenario, you would use wx.uploadFile here
      // For example:
      // wx.uploadFile({
      //   url: 'YOUR_IMAGE_UPLOAD_ENDPOINT', // Your actual image upload server
      //   filePath: filePath,
      //   name: 'file', // Key for the file data
      //   formData: { 'user': 'test' }, // Additional form data
      //   success: (uploadRes) => {
      //     const data = JSON.parse(uploadRes.data); // Assuming server returns JSON
      //     this.setData({
      //       photoUrl: data.url, // The actual URL from your image server
      //       isUploading: false
      //     });
      //     wx.hideLoading();
      //   },
      //   fail: (uploadErr) => {
      //     this.setData({
      //       isUploading: false,
      //       error: '图片上传失败'
      //     });
      //     wx.hideLoading();
      //   }
      // });

      // ---- SIMULATION START ----
      const placeholderUrl = `https://via.placeholder.com/300x400.png?text=HabitCheckin-${this.data.habitId}-${Date.now()}`;
      console.log(`Simulated upload: Using placeholder URL: ${placeholderUrl} for local file: ${filePath}`);
      this.setData({
        photoUrl: placeholderUrl, // Use placeholder URL
        isUploading: false
      });
      wx.hideLoading();
      wx.showToast({ title: '图片"上传"成功!', icon: 'success', duration: 1000 });
      // ---- SIMULATION END ----
    }, 1500); // Simulate 1.5 seconds upload time
  },

  submitCheckin: function () {
    if (!this.data.habitId) {
      this.setData({ error: '习惯ID丢失，无法提交' });
      return;
    }
    if (!this.data.photoUrl) {
      this.setData({ error: '请先上传打卡照片' });
      wx.showToast({title: '请先上传照片', icon: 'none'});
      return;
    }

    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      wx.showModal({
        title: '提示',
        content: '您尚未登录，请先登录后再打卡。',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            // Assuming you have a login page at '/pages/login/login' or similar
            // You might need to adjust this path or how login is triggered
            wx.navigateTo({ url: '/pages/auth/login' }); // Adjust if your login page path is different
          }
        }
      });
      return;
    }
    
    this.setData({ isSubmitting: true, error: '' });

    api.submitHabitCheckin({
      habit_id: this.data.habitId,
      photo_url: this.data.photoUrl
    })
    .then(res => {
      this.setData({ isSubmitting: false });
      wx.showToast({
        title: '打卡成功!',
        icon: 'success',
        duration: 2000
      });
      // Navigate to history page or back after successful check-in
      setTimeout(() => {
        wx.redirectTo({ // Use redirectTo to prevent going back to checkin page
          url: '../history/history'
        });
      }, 2000);
    })
    .catch(err => {
      this.setData({
        isSubmitting: false,
        error: '提交失败，请重试: ' + (err.data?.error || err.errMsg || '未知错误')
      });
      console.error("Submit checkin failed:", err);
    });
  }
});
