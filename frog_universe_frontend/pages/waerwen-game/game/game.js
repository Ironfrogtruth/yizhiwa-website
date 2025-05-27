// pages/waerwen-game/game/game.js
const api = require('../../../utils/api.js');

Page({
  data: {
    ageTier: null,
    numQuestions: 5,
    questions: [],
    currentQuestionIndex: 0,
    currentQuestion: null,
    userAnswers: [], // Stores { question_id: null, answer: '', time_taken: 0 }
    
    isLoadingQuestions: true,
    loadingText: "加载题目中...",
    error: '',

    // For MEMORY_PHRASE type
    memoryPhaseEnded: false,
    memoryTimer: 5, // seconds
    memoryIntervalId: null,

    // For overall session timing
    sessionStartTime: 0,
    questionStartTime: 0,

    sessionId: null,
    questionTypeDisplay: ''
  },

  onLoad: function (options) {
    if (options.age_tier && options.num_questions) {
      this.setData({
        ageTier: options.age_tier,
        numQuestions: parseInt(options.num_questions, 10) || 5,
        loadingText: `正在为${this.getAgeTierDisplay(options.age_tier)}宝宝准备${options.num_questions}道题目...`
      });
      this.loadGameData();
    } else {
      this.setData({ isLoadingQuestions: false, error: '参数错误，无法开始游戏。' });
      wx.showToast({ title: '启动参数错误', icon: 'error' });
    }
  },

  getAgeTierDisplay: function(tier) {
    if (tier === 'low') return '3-6岁';
    if (tier === 'mid') return '7-9岁';
    if (tier === 'high') return '10-12岁';
    return '';
  },

  loadGameData: async function() {
    this.setData({ isLoadingQuestions: true, error: '' });
    try {
      const fetchedQuestions = await api.getWaerwenQuestions({ 
        age_tier: this.data.ageTier, 
        num_questions: this.data.numQuestions 
      });

      if (!fetchedQuestions || fetchedQuestions.length === 0) {
        this.setData({ isLoadingQuestions: false, error: '未能获取到题目，请稍后再试。' });
        return;
      }
      
      const questionIds = fetchedQuestions.map(q => q.id);
      const sessionResponse = await api.startWaerwenSession({
        age_tier: this.data.ageTier,
        question_ids: questionIds
      });

      this.setData({
        questions: fetchedQuestions,
        sessionId: sessionResponse.session_id,
        userAnswers: fetchedQuestions.map(q => ({ question_id: q.id, answer: '', time_taken: 0 })),
        sessionStartTime: Date.now(),
      });
      this.displayCurrentQuestion();

    } catch (err) {
      console.error("Failed to load game data:", err);
      this.setData({
        isLoadingQuestions: false,
        error: '游戏加载失败: ' + (err.error || '请检查网络并重试')
      });
    }
  },

  displayCurrentQuestion: function() {
    const question = this.data.questions[this.data.currentQuestionIndex];
    if (question) {
      this.setData({
        currentQuestion: question,
        questionTypeDisplay: this.getQuestionTypeDisplay(question.question_type),
        isLoadingQuestions: false, // Questions are loaded, game can start
        memoryPhaseEnded: question.question_type !== 'memory_phrase', // Start memory phase if applicable
        questionStartTime: Date.now() // For timing this question
      });

      if (question.question_type === 'memory_phrase') {
        this.startMemoryTimer();
      }
    } else {
      // Should not happen if questions array is populated
      this.setData({ isLoadingQuestions: false, error: "题目数据显示错误。" });
    }
  },

  getQuestionTypeDisplay: function(type) {
    switch(type) {
      case 'memory_phrase': return '记忆挑战';
      case 'fill_blank': return '补充句子';
      case 'history_fact': return '历史知识';
      case 'poem_riddle': return '诗词谜语';
      case 'idiom_explanation': return '成语天地';
      default: return '智慧问答';
    }
  },

  startMemoryTimer: function() {
    let timer = 5; // Duration for memory phase
    this.setData({ memoryTimer: timer });
    
    if (this.data.memoryIntervalId) clearInterval(this.data.memoryIntervalId);

    const intervalId = setInterval(() => {
      timer--;
      this.setData({ memoryTimer: timer });
      if (timer <= 0) {
        clearInterval(intervalId);
        this.setData({ memoryPhaseEnded: true, memoryIntervalId: null });
      }
    }, 1000);
    this.setData({ memoryIntervalId: intervalId });
  },

  handleTextInput: function(event) {
    const newAnswers = [...this.data.userAnswers];
    newAnswers[this.data.currentQuestionIndex].answer = event.detail.value;
    this.setData({ userAnswers: newAnswers });
  },

  handleRadioChange: function(event) {
    const newAnswers = [...this.data.userAnswers];
    newAnswers[this.data.currentQuestionIndex].answer = event.detail.value;
    this.setData({ userAnswers: newAnswers });
  },

  recordQuestionTime: function() {
    const timeTaken = Math.round((Date.now() - this.data.questionStartTime) / 1000); // in seconds
    const newAnswers = [...this.data.userAnswers];
    newAnswers[this.data.currentQuestionIndex].time_taken = timeTaken;
    this.setData({ userAnswers: newAnswers });
  },

  handleNextOrSubmit: async function() {
    this.recordQuestionTime();

    if (this.data.currentQuestionIndex < this.data.questions.length - 1) {
      this.setData({
        currentQuestionIndex: this.data.currentQuestionIndex + 1
      });
      this.displayCurrentQuestion();
    } else {
      // All questions answered, submit session
      this.setData({ isLoadingQuestions: true, loadingText: "正在提交答案..." }); // Show loading for submission
      try {
        const totalSessionTime = Math.round((Date.now() - this.data.sessionStartTime) / 1000);
        const submissionData = {
          answers: this.data.userAnswers,
          total_time_taken_seconds: totalSessionTime
        };
        
        const results = await api.submitWaerwenSession(this.data.sessionId, submissionData);
        
        wx.redirectTo({
          url: `../results/results?score=${results.score}&total_questions=${results.total_questions}&feedback=${encodeURIComponent(results.feedback)}&age_tier=${this.data.ageTier}`
        });

      } catch (err) {
        console.error("Failed to submit session:", err);
        this.setData({
          isLoadingQuestions: false, // Hide loading
          error: '提交答案失败: ' + (err.error || '请重试')
        });
      }
    }
  },

  onUnload: function() {
    // Clear any timers if the page is unloaded unexpectedly
    if (this.data.memoryIntervalId) {
      clearInterval(this.data.memoryIntervalId);
    }
  }
});
