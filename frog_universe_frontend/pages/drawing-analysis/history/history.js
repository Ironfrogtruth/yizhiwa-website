// pages/drawing-analysis/history/history.js
const api = require('../../../utils/api.js');
const util = require('../../../utils/util.js'); // For date formatting

Page({
  data: {
    submissions: [],
    isLoading: true,
    isFetchingMore: false,
    error: '',
    currentPage: 1,
    perPage: 10,
    totalPages: 1,
    allDataLoaded: false,
    childrenMap: {} // To store child nicknames by id
  },

  onLoad: function (options) {
    // No initial fetch here, will be triggered by onShow
  },

  onShow: function() {
    // This will run every time the page is shown
    // Useful for refreshing data after coming back from other pages (e.g., report or upload)
    this.setData({ 
        submissions: [], 
        currentPage: 1, 
        allDataLoaded: false, 
        isLoading: true 
    });
    this.checkLoginAndFetchData();
  },

  checkLoginAndFetchData: function() {
    const token = wx.getStorageSync('jwt_token');
    if (!token) {
      this.setData({ isLoading: false, error: '您尚未登录，无法查看提交历史。' });
      wx.showModal({
        title: '请先登录',
        content: '请先登录后查看历史。',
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
    // Fetch children first to map child_id to nickname, then fetch submissions
    this.fetchChildrenAndThenSubmissions(true);
  },
  
  fetchChildrenAndThenSubmissions: function(isInitialLoad = false) {
    api.getChildren()
      .then(childrenData => {
        const childrenMap = {};
        childrenData.forEach(child => {
          childrenMap[child.id] = child.nickname;
        });
        this.setData({ childrenMap });
        this.fetchSubmissions(isInitialLoad);
      })
      .catch(err => {
        console.warn("Failed to fetch children for history, child names might not display:", err);
        // Proceed to fetch submissions even if children fetching fails
        this.fetchSubmissions(isInitialLoad);
      });
  },

  fetchSubmissions: function (isInitialLoad = false) {
    if (this.data.isFetchingMore && !isInitialLoad) return;
    if (this.data.allDataLoaded && !isInitialLoad) return;

    this.setData({ 
      isLoading: isInitialLoad, 
      isFetchingMore: !isInitialLoad,
      error: '' 
    });

    api.getUserDrawingSubmissions({ page: this.data.currentPage, per_page: this.data.perPage })
      .then(data => {
        const formattedSubmissions = data.submissions.map(sub => ({
          ...sub,
          created_at_formatted: util.formatTime(new Date(sub.created_at)),
          status_display: this.getDisplayStatus(sub.ai_analysis_status),
          status_class: this.getStatusClass(sub.ai_analysis_status),
          child_nickname: sub.child_id ? this.data.childrenMap[sub.child_id] || '未知孩子' : null,
          isAnalyzing: false // For button loading state
        }));

        this.setData({
          submissions: isInitialLoad ? formattedSubmissions : this.data.submissions.concat(formattedSubmissions),
          isLoading: false,
          isFetchingMore: false,
          totalPages: data.pages,
          allDataLoaded: this.data.currentPage >= data.pages
        });
      })
      .catch(err => {
        console.error("Failed to fetch drawing submissions:", err);
        this.setData({
          isLoading: false,
          isFetchingMore: false,
          error: '加载提交历史失败，请稍后重试。'
        });
      });
  },

  loadMoreSubmissions: function() {
    if (!this.data.isFetchingMore && !this.data.allDataLoaded) {
      this.setData({
        currentPage: this.data.currentPage + 1
      });
      this.fetchSubmissions(false);
    }
  },
  
  getDisplayStatus: function(status) {
    switch(status) {
      case 'pending': return '待处理';
      case 'processing': return '分析中...';
      case 'completed': return '已完成 ✓';
      case 'failed': return '分析失败 ✗';
      default: return '未知状态';
    }
  },

  getStatusClass: function(status) {
    switch(status) {
      case 'pending': return 'status-pending';
      case 'processing': return 'status-processing';
      case 'completed': return 'status-completed';
      case 'failed': return 'status-failed';
      default: return 'status-unknown';
    }
  },

  handleItemTap: function(event) {
    const submissionId = event.currentTarget.dataset.submissionId;
    const status = event.currentTarget.dataset.status;

    if (status === 'completed') {
      this.navigateToReport(event); // Call existing navigation if it's a button, or create new one
    } else if (status === 'pending' || status === 'failed') {
      // Optionally, you could prompt to analyze here, or rely on the button
      // console.log("Tapped on pending/failed item, use button to analyze.");
    }
  },

  triggerAnalysis: function(event) {
    const submissionId = event.currentTarget.dataset.submissionId;
    if (!submissionId) return;

    const submissionIndex = this.data.submissions.findIndex(s => s.id === submissionId);
    if (submissionIndex === -1) return;

    this.setData({
      [`submissions[${submissionIndex}].isAnalyzing`]: true,
      error: '', // Clear previous errors
    });
    wx.showLoading({ title: '请求分析中...' });

    api.analyzeDrawing(submissionId)
      .then(response => {
        wx.hideLoading();
        wx.showToast({ title: '分析已开始!', icon: 'success', duration: 1500 });
        // Update status of the specific item
        this.setData({
          [`submissions[${submissionIndex}].ai_analysis_status`]: response.submission_status || 'processing',
          [`submissions[${submissionIndex}].status_display`]: this.getDisplayStatus(response.submission_status || 'processing'),
          [`submissions[${submissionIndex}].status_class`]: this.getStatusClass(response.submission_status || 'processing'),
          [`submissions[${submissionIndex}].isAnalyzing`]: false,
        });
        // No full refresh needed, just update the item. 
        // If it becomes "completed" instantly (which it might in simulation), user can tap to view.
        // If it's "processing", they'll need to pull-refresh or re-enter later.
      })
      .catch(err => {
        wx.hideLoading();
        this.setData({
          [`submissions[${submissionIndex}].isAnalyzing`]: false,
          error: '请求分析失败: ' + (err.error || '请重试')
        });
      });
  },

  navigateToReport: function(event) {
    const submissionId = event.currentTarget.dataset.submissionId;
    wx.navigateTo({
      url: `../report/report?submission_id=${submissionId}`
    });
  },

  navigateToUpload: function() {
    wx.navigateTo({
      url: '../upload/upload'
    });
  },

  onPullDownRefresh: function () {
    this.setData({ currentPage: 1, allDataLoaded: false, submissions: [] });
    this.fetchChildrenAndThenSubmissions(true); // Re-fetch children map as well
    wx.stopPullDownRefresh();
  }
});
