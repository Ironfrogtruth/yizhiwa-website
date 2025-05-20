// DOM元素
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('nav');
const articlesContainer = document.getElementById('articles-container');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const tagFilter = document.getElementById('tag-filter');
const sortBy = document.getElementById('sort-by');
const prevPageBtn = document.getElementById('prev-page');
const nextPageBtn = document.getElementById('next-page');
const pageNumbers = document.getElementById('page-numbers');

// 状态变量
let articles = [];
let filteredArticles = [];
let currentPage = 1;
const articlesPerPage = 10;
let allTags = new Set();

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
        const response = await fetch('../data/articles.json');
        const data = await response.json();
        articles = data.articles;
        
        // 获取所有标签
        articles.forEach(article => {
            article.tags.forEach(tag => allTags.add(tag));
        });
        
        // 填充标签筛选下拉列表
        populateTagFilter();
        
        // 初始筛选和排序
        filterAndSortArticles();
        
    } catch (error) {
        console.error('加载文章数据失败:', error);
        articlesContainer.innerHTML = '<div class="no-results"><i class="fas fa-exclamation-circle"></i><h3>加载文章失败</h3><p>请稍后再试或联系网站管理员</p></div>';
    }
}

// 填充标签筛选下拉列表
function populateTagFilter() {
    const sortedTags = Array.from(allTags).sort();
    
    sortedTags.forEach(tag => {
        const option = document.createElement('option');
        option.value = tag;
        option.textContent = tag;
        tagFilter.appendChild(option);
    });
}

// 筛选和排序文章
function filterAndSortArticles() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedTag = tagFilter.value;
    const sortValue = sortBy.value;
    
    // 筛选
    filteredArticles = articles.filter(article => {
        const matchesSearch = searchTerm === '' || 
            article.title.toLowerCase().includes(searchTerm) ||
            article.summary.toLowerCase().includes(searchTerm) ||
            article.content.toLowerCase().includes(searchTerm);
            
        const matchesTag = selectedTag === '' || article.tags.includes(selectedTag);
        
        return matchesSearch && matchesTag;
    });
    
    // 排序
    filteredArticles.sort((a, b) => {
        switch(sortValue) {
            case 'date-desc':
                return new Date(b.publishDate) - new Date(a.publishDate);
            case 'date-asc':
                return new Date(a.publishDate) - new Date(b.publishDate);
            case 'title-asc':
                return a.title.localeCompare(b.title, 'zh-CN');
            case 'title-desc':
                return b.title.localeCompare(a.title, 'zh-CN');
            default:
                return new Date(b.publishDate) - new Date(a.publishDate);
        }
    });
    
    // 重置到第一页
    currentPage = 1;
    
    // 渲染文章和分页
    renderArticles();
    renderPagination();
}

// 渲染文章列表
function renderArticles() {
    articlesContainer.innerHTML = '';
    
    const startIndex = (currentPage - 1) * articlesPerPage;
    const endIndex = Math.min(startIndex + articlesPerPage, filteredArticles.length);
    
    if (filteredArticles.length === 0) {
        articlesContainer.innerHTML = '<div class="no-results"><i class="fas fa-search"></i><h3>未找到匹配的文章</h3><p>请尝试使用不同的搜索词或筛选条件</p></div>';
        return;
    }
    
    const currentArticles = filteredArticles.slice(startIndex, endIndex);
    
    currentArticles.forEach(article => {
        const articleItem = document.createElement('div');
        articleItem.className = 'article-item';
        
        let tagsHTML = '';
        article.tags.forEach(tag => {
            tagsHTML += `<a href="#" class="article-tag" data-tag="${tag}">${tag}</a>`;
        });
        
        articleItem.innerHTML = `
            <div class="article-thumbnail">
                <img src="../${article.coverImg}" alt="${article.title}">
            </div>
            <div class="article-details">
                <div class="article-meta">
                    <div class="article-date">
                        <i class="far fa-calendar-alt"></i>
                        <span>${formatDate(article.publishDate)}</span>
                    </div>
                    <div class="article-author">
                        <i class="far fa-user"></i>
                        <span>${article.author}</span>
                    </div>
                </div>
                <h2>${article.title}</h2>
                <p>${article.summary}</p>
                <a href="article.html?id=${article.id}" class="read-more-btn">阅读全文</a>
                <div class="article-tags">
                    ${tagsHTML}
                </div>
            </div>
        `;
        
        articlesContainer.appendChild(articleItem);
    });
    
    // 为标签添加点击事件
    document.querySelectorAll('.article-tag').forEach(tagElement => {
        tagElement.addEventListener('click', (e) => {
            e.preventDefault();
            const tag = tagElement.dataset.tag;
            tagFilter.value = tag;
            filterAndSortArticles();
        });
    });
}

// 渲染分页
function renderPagination() {
    const totalPages = Math.max(1, Math.ceil(filteredArticles.length / articlesPerPage));
    
    // 更新上一页/下一页按钮状态
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === totalPages;
    
    // 生成页码
    pageNumbers.innerHTML = '';
    
    // 最多显示5个页码
    const maxPageButtons = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPageButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxPageButtons - 1);
    
    if (endPage - startPage + 1 < maxPageButtons) {
        startPage = Math.max(1, endPage - maxPageButtons + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const pageNumber = document.createElement('div');
        pageNumber.className = `page-number ${i === currentPage ? 'active' : ''}`;
        pageNumber.textContent = i;
        pageNumber.addEventListener('click', () => {
            currentPage = i;
            renderArticles();
            renderPagination();
            scrollToTop();
        });
        
        pageNumbers.appendChild(pageNumber);
    }
}

// 日期格式化
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('zh-CN', options);
}

// 滚动到文章区域顶部
function scrollToTop() {
    window.scrollTo({
        top: document.querySelector('.articles-section').offsetTop - 80,
        behavior: 'smooth'
    });
}

// 事件监听器
searchBtn.addEventListener('click', () => {
    filterAndSortArticles();
});

searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
        filterAndSortArticles();
    }
});

tagFilter.addEventListener('change', filterAndSortArticles);
sortBy.addEventListener('change', filterAndSortArticles);

prevPageBtn.addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        renderArticles();
        renderPagination();
        scrollToTop();
    }
});

nextPageBtn.addEventListener('click', () => {
    const totalPages = Math.ceil(filteredArticles.length / articlesPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderArticles();
        renderPagination();
        scrollToTop();
    }
});

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', () => {
    loadArticles();
}); 