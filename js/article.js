// DOM元素
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('nav');
const articleContent = document.getElementById('article-content');
const articleNavigation = document.getElementById('article-navigation');
const authorProfile = document.getElementById('author-profile');
const popularArticles = document.getElementById('popular-articles');
const tagCloud = document.getElementById('tag-cloud');
const commentForm = document.getElementById('comment-form');
const commentsList = document.getElementById('comments-list');

// 状态变量
let articles = [];
let currentArticle = null;
let articleId = null;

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

// 获取URL参数
function getUrlParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

// 加载文章数据
async function loadArticleData() {
    try {
        // 获取文章ID
        articleId = getUrlParam('id');
        if (!articleId) {
            showError('文章ID不存在');
            return;
        }
        
        // 获取所有文章数据
        const response = await fetch('../data/articles.json');
        const data = await response.json();
        articles = data.articles;
        
        // 查找当前文章
        currentArticle = articles.find(article => article.id === parseInt(articleId));
        
        if (!currentArticle) {
            showError('文章不存在');
            return;
        }
        
        // 渲染文章内容
        renderArticle();
        
        // 渲染文章导航（上一篇/下一篇）
        renderNavigation();
        
        // 渲染侧边栏
        renderSidebar();
        
        // 设置页面标题
        document.title = `${currentArticle.title} - 益智蛙`;
        
    } catch (error) {
        console.error('加载文章数据失败:', error);
        showError('加载文章失败，请稍后再试');
    }
}

// 显示错误信息
function showError(message) {
    articleContent.innerHTML = `
        <div class="article-error">
            <i class="fas fa-exclamation-circle"></i>
            <h2>出错了</h2>
            <p>${message}</p>
            <a href="articles.html" class="back-btn">返回文章列表</a>
        </div>
    `;
}

// 渲染文章内容
function renderArticle() {
    let tagsHTML = '';
    currentArticle.tags.forEach(tag => {
        tagsHTML += `<a href="articles.html?tag=${tag}" class="article-tag">${tag}</a>`;
    });
    
    articleContent.innerHTML = `
        <div class="article-header">
            <h1>${currentArticle.title}</h1>
            <div class="article-meta">
                <div class="meta-item">
                    <i class="far fa-calendar-alt"></i>
                    <span>${formatDate(currentArticle.publishDate)}</span>
                </div>
                <div class="meta-item">
                    <i class="far fa-user"></i>
                    <span>${currentArticle.author}</span>
                </div>
            </div>
        </div>
        <div class="article-cover">
            <img src="../${currentArticle.coverImg}" alt="${currentArticle.title}">
        </div>
        <div class="article-body">
            ${formatContent(currentArticle.content)}
            <div class="article-tags">
                ${tagsHTML}
            </div>
        </div>
    `;
}

// 格式化文章内容，将纯文本转换为HTML格式
function formatContent(content) {
    // 这里是简单处理，实际项目中可能需要更复杂的Markdown或富文本解析
    
    // 将换行符转换为段落
    const paragraphs = content.split('\n\n');
    let formattedContent = '';
    
    paragraphs.forEach(paragraph => {
        if (paragraph.trim()) {
            // 检查是否是标题
            if (paragraph.startsWith('# ')) {
                const heading = paragraph.substring(2);
                formattedContent += `<h2>${heading}</h2>`;
            } else if (paragraph.startsWith('## ')) {
                const heading = paragraph.substring(3);
                formattedContent += `<h3>${heading}</h3>`;
            } else {
                formattedContent += `<p>${paragraph}</p>`;
            }
        }
    });
    
    return formattedContent;
}

// 渲染文章导航（上一篇/下一篇）
function renderNavigation() {
    const sortedArticles = [...articles].sort((a, b) => {
        return new Date(b.publishDate) - new Date(a.publishDate);
    });
    
    const currentIndex = sortedArticles.findIndex(article => article.id === currentArticle.id);
    
    let navigationHTML = '';
    
    // 上一篇文章
    if (currentIndex < sortedArticles.length - 1) {
        const prevArticle = sortedArticles[currentIndex + 1];
        navigationHTML += `
            <a href="article.html?id=${prevArticle.id}" class="nav-link prev">
                <i class="fas fa-arrow-left"></i>
                <span class="nav-label">上一篇</span>
                <span class="nav-title">${prevArticle.title}</span>
            </a>
        `;
    } else {
        navigationHTML += '<div></div>'; // 占位，保持布局
    }
    
    // 下一篇文章
    if (currentIndex > 0) {
        const nextArticle = sortedArticles[currentIndex - 1];
        navigationHTML += `
            <a href="article.html?id=${nextArticle.id}" class="nav-link next">
                <i class="fas fa-arrow-right"></i>
                <span class="nav-label">下一篇</span>
                <span class="nav-title">${nextArticle.title}</span>
            </a>
        `;
    } else {
        navigationHTML += '<div></div>'; // 占位，保持布局
    }
    
    articleNavigation.innerHTML = navigationHTML;
}

// 渲染侧边栏
function renderSidebar() {
    renderAuthorProfile();
    renderPopularArticles();
    renderTagCloud();
}

// 渲染作者信息
function renderAuthorProfile() {
    // 假设这里使用一个简单的作者数据，实际项目中可能需要从后端获取
    const authors = {
        '张明': {
            avatar: '../images/author-zhang.jpg',
            bio: '益智蛙创始人，教育专家，专注于儿童数学和思维教育。',
            social: {
                weixin: '#',
                weibo: '#',
                github: '#'
            }
        },
        '李小华': {
            avatar: '../images/author-li.jpg',
            bio: '资深儿童教育专家，儿童游戏设计师，益智蛙教育顾问。',
            social: {
                weixin: '#',
                weibo: '#',
                github: '#'
            }
        },
        '王强': {
            avatar: '../images/author-wang.jpg',
            bio: '技术总监，教育科技专家，关注AI在教育领域的应用。',
            social: {
                weixin: '#',
                weibo: '#',
                github: '#'
            }
        },
        '刘芳': {
            avatar: '../images/author-liu.jpg',
            bio: '儿童心理学专家，专注儿童认知发展和学习方式研究。',
            social: {
                weixin: '#',
                weibo: '#',
                github: '#'
            }
        }
    };
    
    const author = authors[currentArticle.author] || {
        avatar: '../images/default-author.jpg',
        bio: '益智蛙团队成员',
        social: {
            weixin: '#',
            weibo: '#',
            github: '#'
        }
    };
    
    authorProfile.innerHTML = `
        <div class="author-avatar">
            <img src="${author.avatar}" alt="${currentArticle.author}">
        </div>
        <div class="author-name">${currentArticle.author}</div>
        <div class="author-bio">${author.bio}</div>
        <div class="author-social">
            <a href="${author.social.weixin}" title="微信"><i class="fab fa-weixin"></i></a>
            <a href="${author.social.weibo}" title="微博"><i class="fab fa-weibo"></i></a>
            <a href="${author.social.github}" title="GitHub"><i class="fab fa-github"></i></a>
        </div>
    `;
}

// 渲染热门文章
function renderPopularArticles() {
    // 使用最新的5篇文章作为热门文章
    const hotArticles = [...articles]
        .sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate))
        .filter(article => article.id !== currentArticle.id)
        .slice(0, 5);
    
    let popularArticlesHTML = '';
    
    hotArticles.forEach(article => {
        popularArticlesHTML += `
            <li>
                <a href="article.html?id=${article.id}">
                    <div class="popular-article-thumb">
                        <img src="../${article.coverImg}" alt="${article.title}">
                    </div>
                    <div class="popular-article-info">
                        <div class="popular-article-title">${article.title}</div>
                        <div class="popular-article-date">${formatDate(article.publishDate)}</div>
                    </div>
                </a>
            </li>
        `;
    });
    
    popularArticles.innerHTML = popularArticlesHTML;
}

// 渲染标签云
function renderTagCloud() {
    // 收集所有标签并计算频率
    const tagFrequency = {};
    
    articles.forEach(article => {
        article.tags.forEach(tag => {
            tagFrequency[tag] = (tagFrequency[tag] || 0) + 1;
        });
    });
    
    // 转换为数组并按频率排序
    const sortedTags = Object.keys(tagFrequency).sort((a, b) => {
        return tagFrequency[b] - tagFrequency[a];
    });
    
    let tagCloudHTML = '';
    
    sortedTags.forEach(tag => {
        tagCloudHTML += `<a href="articles.html?tag=${tag}" class="tag-cloud-tag">${tag}</a>`;
    });
    
    tagCloud.innerHTML = tagCloudHTML;
}

// 处理评论表单提交
commentForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('commenter-name').value;
    const email = document.getElementById('commenter-email').value;
    const content = document.getElementById('comment-content').value;
    
    // 这里应该有一个向后端API提交评论的请求
    // 由于这是前端示例，我们只模拟一个成功提交的情况
    
    // 显示新评论
    const newComment = document.createElement('div');
    newComment.className = 'comment-item';
    newComment.innerHTML = `
        <div class="comment-header">
            <div class="commenter-name">${name}</div>
            <div class="comment-date">${formatDate(new Date())}</div>
        </div>
        <div class="comment-content">${content}</div>
    `;
    
    // 移除"暂无评论"提示
    const noComments = commentsList.querySelector('.no-comments');
    if (noComments) {
        noComments.remove();
    }
    
    // 添加新评论到列表顶部
    commentsList.insertBefore(newComment, commentsList.firstChild);
    
    // 重置表单
    commentForm.reset();
    
    // 显示成功提示（可选）
    alert('评论提交成功！');
});

// 日期格式化
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('zh-CN', options);
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', () => {
    loadArticleData();
}); 