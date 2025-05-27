// utils/api.js
const BASE_URL = 'http://localhost:5000/api'; // Replace with your actual backend URL if different

const request = (options) => {
  return new Promise((resolve, reject) => {
    const token = wx.getStorageSync('jwt_token'); // Assuming token is stored with this key
    const header = {
      ...options.header,
      'Content-Type': 'application/json',
    };

    if (token) {
      header['Authorization'] = `Bearer ${token}`;
    }

    wx.request({
      url: `${BASE_URL}${options.url}`,
      method: options.method || 'GET',
      data: options.data || {},
      header: header,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          console.error('API Error:', res.statusCode, res.data);
          wx.showToast({
            title: `请求错误: ${res.data.error || res.statusCode}`,
            icon: 'none',
            duration: 2500
          });
          reject(res.data); // Reject with res.data for more error info
        }
      },
      fail: (err) => {
        console.error('API Request Failed:', err);
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
};

module.exports = {
  // Auth
  login: (code, nickname, avatarUrl) => request({ url: '/auth/login', method: 'POST', data: { code, nickname, avatarUrl } }),
  
  // User
  getUserMe: () => request({ url: '/users/me', method: 'GET' }),
  updateUserMe: (data) => request({ url: '/users/me', method: 'PUT', data }),

  // Children
  getChildren: () => request({ url: '/children', method: 'GET' }),
  addChild: (data) => request({ url: '/children', method: 'POST', data }),
  updateChild: (childId, data) => request({ url: `/children/${childId}`, method: 'PUT', data }),
  deleteChild: (childId) => request({ url: `/children/${childId}`, method: 'DELETE' }),

  // Habits
  getHabits: () => request({ url: '/habits', method: 'GET' }),
  submitHabitCheckin: (data) => request({ url: '/habits/checkin', method: 'POST', data }),
  getHabitCheckins: (params = {}) => request({ url: '/habits/checkins', method: 'GET', data: params }),

  // Drawings ("娃芬奇 - 绘画解析")
  uploadDrawing: (data) => request({ url: '/drawings/upload', method: 'POST', data }),
  analyzeDrawing: (submissionId) => request({ url: `/drawings/${submissionId}/analyze`, method: 'POST' }),
  getDrawingReport: (submissionId) => request({ url: `/drawings/${submissionId}/report`, method: 'GET' }),
  getUserDrawingSubmissions: (params = {}) => request({ url: '/drawings', method: 'GET', data: params }),

  // Waerwen - Q&A Game ("娃尔文 - 问答游戏")
  getWaerwenQuestions: (params) => request({ url: '/waerwen/questions', method: 'GET', data: params }),
  startWaerwenSession: (data) => request({ url: '/waerwen/session/start', method: 'POST', data }),
  submitWaerwenSession: (sessionId, data) => request({ url: `/waerwen/session/${sessionId}/submit`, method: 'POST', data }),
  getWaerwenUsageStatus: () => request({ url: '/waerwen/usage_status', method: 'GET' }),
  subscribeToWaerwen: () => request({ url: '/waerwen/subscribe', method: 'POST' }),

  // Wabusi - Smart Translation ("娃布斯 - 智能翻译")
  translateTextWabusi: (data) => request({ url: '/wabusi/translate', method: 'POST', data }),
  getWabusiUsageStatus: () => request({ url: '/wabusi/usage_status', method: 'GET' }),
  subscribeToWabusi: () => request({ url: '/wabusi/subscribe', method: 'POST' }),
  getWabusiHistory: (params = {}) => request({ url: '/wabusi/history', method: 'GET', data: params }),
};
