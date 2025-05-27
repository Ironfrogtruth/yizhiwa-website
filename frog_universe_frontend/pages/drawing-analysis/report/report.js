// pages/drawing-analysis/report/report.js
const api = require('../../../utils/api.js');
const util = require('../../../utils/util.js'); // For date formatting

Page({
  data: {
    submissionId: null,
    reportData: null,
    originalImageUrl: '', // To store the submission's original image_url
    isLoading: true,
    error: ''
  },

  onLoad: function (options) {
    if (options.submission_id) {
      this.setData({
        submissionId: options.submission_id
      });
      this.checkLoginAndFetchReport();
    } else {
      this.setData({
        isLoading: false,
        error: '未找到报告ID，无法加载报告。'
      });
      wx.showToast({
        title: '参数错误',
        icon: 'error'
      });
    }
  },

  checkLoginAndFetchReport: function() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.setData({ isLoading: false, error: '请先登录以查看报告。' });
      wx.showModal({
        title: '请先登录',
        content: '您需要登录后才能查看分析报告。',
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
    this.fetchReport();
  },

  fetchReport: function () {
    if (!this.data.submissionId) {
      this.setData({ error: '报告ID丢失，无法加载。', isLoading: false });
      return;
    }
    this.setData({ isLoading: true, error: '' });

    api.getDrawingReport(this.data.submissionId)
      .then(data => {
        // Assuming the report data includes the original submission's image_url
        // If not, we might need another API call or to pass it from the history page
        // For now, let's assume it's part of a sub-object or we fetch it separately if needed.
        // Let's simulate it being part of the report data or fetched separately for now
        // For simplicity, we'll try to get it from reportData.submission.image_url if backend includes it
        // Or, more robustly, call another API for submission details if needed.
        // For this example, we will assume originalImageUrl should be fetched or passed.
        // Let's try to get the submission details to get the image_url if not in report.
        
        this.getSubmissionDetails(this.data.submissionId); // Fetch original image URL

        this.setData({
          reportData: {
            ...data,
            generated_at_formatted: util.formatTime(new Date(data.generated_at))
          },
          isLoading: false
        });
      })
      .catch(err => {
        console.error("Failed to fetch drawing report:", err);
        this.setData({
          isLoading: false,
          error: '加载报告失败: ' + (err.error || '请稍后重试')
        });
      });
  },
  
  // Helper to get original image URL (if not directly in report response)
  getSubmissionDetails: function(submissionId) {
    // This is a simplified approach. Ideally, the report endpoint might include the original image URL.
    // If not, you would call an endpoint like `api.getDrawingSubmissionDetails(submissionId)`
    // For now, let's assume we need to get it from the list of submissions (less ideal for direct linking)
    // or that the report endpoint should actually provide it.
    // For this example, let's assume the 'reportData' from backend might already have it,
    // or we make a call to a generic submission endpoint if we had one for a single submission.
    // Since we don't have such specific endpoint in api.js, we'll simulate it.
    // A better way: The report API should return submission.image_url.
    // For now, we'll try to find it if user came from history, or just use a placeholder.
    // Placeholder:
    // this.setData({ originalImageUrl: 'https://via.placeholder.com/300x400.png?text=Original+Drawing' });
    // This is a known limitation of the current report endpoint if it doesn't return the original image_url.
    // The backend `DrawingAnalysisReport.to_dict` should ideally include `submission.image_url`.
    // Let's modify the frontend to assume it *might* be there, or handle if not.
    // For the purpose of this task, we will assume `reportData.submission.image_url` is available
    // from the backend. If not, this part needs adjustment.
    // The backend currently does not directly nest submission in report.to_dict.
    // So we must fetch it.
    
    // Call the generic /drawings endpoint and filter. This is inefficient.
    // A GET /api/drawings/{submission_id} would be better.
    // For now, we'll just show a placeholder if not directly available.
    // The backend /api/drawings/{submission_id}/report should ideally return it.
    // Let's assume it's `reportData.submission_image_url` for now from backend.
    // The current backend does not provide this directly in the report.
    // The `analyzeDrawing` endpoint stores `submission.image_url` in `ReportProductRecommendation.customized_image_url`
    // but that's not the original.
    // The best way is to modify the backend to include it.
    // For now, if it's not in reportData, we'll leave originalImageUrl empty or show placeholder.
    // If the backend is updated to provide `submission: {image_url: '...'}` in the report response:
    // if (this.data.reportData && this.data.reportData.submission && this.data.reportData.submission.image_url) {
    //   this.setData({ originalImageUrl: this.data.reportData.submission.image_url });
    // } else {
    //  this.setData({ originalImageUrl: 'https://via.placeholder.com/300/eee/ccc?text=Original+Not+Found' });
    // }
    // Given current backend, originalImageUrl needs to be passed or fetched independently.
    // We will assume for now that the history page passes it, or it's added to report API.
    // Let's assume it's passed via options if available:
    if (this.options && this.options.image_url) {
        this.setData({ originalImageUrl: decodeURIComponent(this.options.image_url) });
    } else {
        // Fallback or if it's included in the report by the backend (ideal)
        // If reportData.image_url is provided by backend (modify backend if not)
        if (this.data.reportData && this.data.reportData.submission_image_url) {
             this.setData({ originalImageUrl: this.data.reportData.submission_image_url });
        } else {
            // Last resort placeholder if not passed and not in report
            this.setData({ originalImageUrl: 'https://via.placeholder.com/300x400.png?text=Original+Drawing' });
            console.warn("Original image URL not available directly in report, using placeholder.");
        }
    }

  },

  previewOriginalImage: function() {
    if (this.data.originalImageUrl) {
      wx.previewImage({
        current: this.data.originalImageUrl,
        urls: [this.data.originalImageUrl]
      });
    }
  },

  previewProductImage: function(event) {
    const imageUrl = event.currentTarget.dataset.imageurl;
    if (imageUrl) {
      wx.previewImage({
        current: imageUrl,
        urls: [imageUrl]
      });
    }
  },

  handleBuyProduct: function(event) {
    const productId = event.currentTarget.dataset.productId;
    wx.showToast({
      title: `跳转到商品 ${productId} (模拟)`,
      icon: 'none'
    });
    // In a real app, navigate to a product detail page or e-commerce mini-program
    // wx.navigateTo({ url: `/pages/product/detail?id=${productId}` });
  },

  onPullDownRefresh: function () {
    this.fetchReport();
    wx.stopPullDownRefresh();
  }
});
