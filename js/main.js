// DOM元素
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('nav');
const articlesContainer = document.getElementById('articles-container');
const prevPageBtn = document.getElementById('prev-page');
const nextPageBtn = document.getElementById('next-page');
const currentPageDisplay = document.getElementById('current-page');

// 状态变量
let currentPage = 1;
const articlesPerPage = 6;
let totalArticles = 0;
let articles = [];

// 移动端菜单切换
menuToggle.addEventListener('click', () => {
    nav.classList.toggle('active');
});

// 点击页面其他区域关闭菜单
document.addEventListener('click', (e) => {
    if (nav.classList.contains('active') && 
        !nav.contains(e.target) && 
        !menuToggle.contains(e.target)) {
        nav.classList.remove('active');
    }
});

// 加载文章数据
async function loadArticles() {
    try {
        const response = await fetch('data/articles.json');
        const data = await response.json();
        articles = data.articles;
        totalArticles = articles.length;
        renderArticles();
    } catch (error) {
        console.error('加载文章数据失败:', error);
        articlesContainer.innerHTML = '<p class="error">加载文章失败，请稍后再试</p>';
    }
}

// 渲染文章
function renderArticles() {
    articlesContainer.innerHTML = '';
    
    const startIndex = (currentPage - 1) * articlesPerPage;
    const endIndex = Math.min(startIndex + articlesPerPage, totalArticles);
    
    const currentArticles = articles.slice(startIndex, endIndex);
    
    currentArticles.forEach(article => {
        const articleCard = document.createElement('div');
        articleCard.className = 'article-card';
        
        articleCard.innerHTML = `
            <div class="article-image">
                <img src="${article.coverImg}" alt="${article.title}">
            </div>
            <div class="article-content">
                <h3>${article.title}</h3>
                <p>${article.summary}</p>
                <div class="date">${formatDate(article.publishDate)}</div>
                <a href="pages/article.html?id=${article.id}" class="read-more">阅读全文</a>
            </div>
        `;
        
        articlesContainer.appendChild(articleCard);
    });
    
    updatePagination();
}

// 日期格式化
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('zh-CN', options);
}

// 更新分页控件
function updatePagination() {
    currentPageDisplay.textContent = currentPage;
    
    const totalPages = Math.ceil(totalArticles / articlesPerPage);
    
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
}

// 分页事件处理
prevPageBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        renderArticles();
        window.scrollTo({
            top: document.querySelector('.articles').offsetTop - 80,
            behavior: 'smooth'
        });
    }
});

nextPageBtn.addEventListener('click', () => {
    const totalPages = Math.ceil(totalArticles / articlesPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderArticles();
        window.scrollTo({
            top: document.querySelector('.articles').offsetTop - 80,
            behavior: 'smooth'
        });
    }
});

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', () => {
    loadArticles();
}); 