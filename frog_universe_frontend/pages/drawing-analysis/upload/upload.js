// pages/drawing-analysis/upload/upload.js
const api = require('../../../utils/api.js');

Page({
  data: {
    tempPhotoPath: '',      // Local temp path from wx.chooseMedia
    simulatedPhotoUrl: '',  // URL after "simulated upload"
    
    children: [],
    selectedChildIndex: 0, // Default to first child or "no specific child"
    selectedChildId: null, // Actual child_id to submit

    isUploadingLocal: false, // For chooseMedia and simulateUpload loading state
    isSubmitting: false,    // For API submission loading state
    
    error: '',
    successMessage: '',
    isLoadingChildren: true,
  },

  onLoad: function (options) {
    this.checkLoginAndFetchChildren();
  },

  checkLoginAndFetchChildren: function() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.setData({ isLoadingChildren: false }); // Stop loading if not logged in
      wx.showModal({
        title: '请先登录',
        content: '您需要登录后才能上传作品并关联孩子。',
        confirmText: '去登录',
        showCancel: false,
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/auth/login' }); // Adjust if login page path is different
          }
        }
      });
      return;
    }
    this.fetchChildren();
  },

  fetchChildren: function() {
    this.setData({ isLoadingChildren: true });
    api.getChildren()
      .then(data => {
        const childrenWithNone = [{ id: null, nickname: '不关联特定孩子' }, ...data];
        this.setData({ 
          children: childrenWithNone,
          selectedChildId: childrenWithNone[0].id, // Default to null (no specific child)
          isLoadingChildren: false 
        });
      })
      .catch(err => {
        console.error("Failed to fetch children:", err);
        this.setData({ 
            isLoadingChildren: false,
            // Optionally show a non-blocking error for children loading
            // error: '加载孩子列表失败，您仍可上传作品。' 
        }); 
      });
  },

  bindChildChange: function(e) {
    const index = e.detail.value;
    this.setData({
      selectedChildIndex: index,
      selectedChildId: this.data.children[index].id
    });
  },

  chooseImage: function () {
    this.setData({ successMessage: '', error: '' });
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.setData({
          tempPhotoPath: tempFilePath,
          simulatedPhotoUrl: '', // Reset previous URL
        });
        this.simulateLocalUpload(tempFilePath);
      },
      fail: (err) => {
        if (err.errMsg !== "chooseMedia:fail cancel") {
            this.setData({ error: '选择图片失败' });
        }
      }
    });
  },

  simulateLocalUpload: function (filePath) {
    this.setData({ isUploadingLocal: true });
    wx.showLoading({ title: '处理中...' });

    setTimeout(() => {
      // SIMULATION: Use a placeholder URL. In a real app, use wx.uploadFile
      const placeholderUrl = `https://via.placeholder.com/600x800.png/007bff/ffffff?text=Drawing-${Date.now()}`;
      console.log(`Simulated upload: Using placeholder URL: ${placeholderUrl} for local file: ${filePath}`);
      this.setData({
        simulatedPhotoUrl: placeholderUrl,
        isUploadingLocal: false
      });
      wx.hideLoading();
      wx.showToast({ title: '图片准备就绪!', icon: 'none', duration: 1000 });
    }, 1000); // Simulate 1 second processing
  },

  submitDrawing: function () {
    if (!this.data.simulatedPhotoUrl) {
      this.setData({ error: '请先选择并“上传”画作图片。' });
      wx.showToast({ title: '请选择图片', icon: 'none' });
      return;
    }
    
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.setData({ error: '请先登录再提交作品。' });
       wx.showModal({
        title: '请先登录',
        content: '您需要登录后才能提交作品。',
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

    this.setData({ isSubmitting: true, error: '', successMessage: '' });
    wx.showLoading({ title: '提交中...' });

    api.uploadDrawing({
      image_url: this.data.simulatedPhotoUrl,
      child_id: this.data.selectedChildId
    })
    .then(uploadResponse => {
      // console.log('Upload response:', uploadResponse);
      const submissionId = uploadResponse.submission?.id;
      if (!submissionId) {
        throw new Error("Submission ID not found in upload response.");
      }
      this.setData({ successMessage: '作品提交成功，正在请求分析...' });
      
      // Automatically trigger analysis
      return api.analyzeDrawing(submissionId);
    })
    .then(analysisResponse => {
      // console.log('Analysis trigger response:', analysisResponse);
      wx.hideLoading();
      this.setData({ 
        isSubmitting: false,
        successMessage: `作品分析已请求！状态: ${analysisResponse.submission_status || '未知'}. 您可以稍后在历史记录中查看报告。`,
        tempPhotoPath: '', // Clear preview after successful submission
        simulatedPhotoUrl: ''
      });
      
      wx.showToast({
        title: '分析已请求!',
        icon: 'success',
        duration: 2500
      });

      // Navigate to history page after a delay
      setTimeout(() => {
        wx.navigateTo({ // Changed from redirectTo to allow going back to upload more
          url: '../history/history'
        });
      }, 2500);
    })
    .catch(err => {
      wx.hideLoading();
      console.error("Drawing submission or analysis trigger failed:", err);
      const errorMessage = err.error || (err.data ? err.data.error : null) || err.errMsg || '操作失败，请重试。';
      this.setData({
        isSubmitting: false,
        error: `操作失败: ${errorMessage}`
      });
    });
  }
});
