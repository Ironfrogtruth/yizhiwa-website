#!/usr/bin/env node

/**
 * 从微信公众号获取文章并转换为网站所需格式的脚本
 * 
 * 该脚本需要以下环境变量:
 * - WX_APP_ID: 微信公众号的AppID
 * - WX_APP_SECRET: 微信公众号的AppSecret
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const TurndownService = require('turndown');
const { JSDOM } = require('jsdom');

// 配置
const CONFIG = {
    // 保存文章的路径
    outputPath: path.resolve(__dirname, '../data/articles.json'),
    // 保存文章封面图片的路径
    imagesPath: path.resolve(__dirname, '../images'),
    // 每次获取文章的数量
    count: 10
};

// 创建TurndownService实例，用于转换HTML到Markdown
const turndownService = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced'
});

/**
 * 获取微信公众号访问令牌
 */
async function getAccessToken() {
    const appId = process.env.WX_APP_ID;
    const appSecret = process.env.WX_APP_SECRET;
    
    if (!appId || !appSecret) {
        throw new Error('缺少微信公众号凭据。请设置WX_APP_ID和WX_APP_SECRET环境变量。');
    }
    
    const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`;
    
    try {
        const response = await axios.get(url);
        if (response.data.access_token) {
            return response.data.access_token;
        } else {
            throw new Error(`获取访问令牌失败: ${JSON.stringify(response.data)}`);
        }
    } catch (error) {
        throw new Error(`获取访问令牌出错: ${error.message}`);
    }
}

/**
 * 获取微信公众号文章列表
 */
async function getArticlesList(accessToken) {
    const url = `https://api.weixin.qq.com/cgi-bin/material/batchget_material?access_token=${accessToken}`;
    
    const params = {
        type: 'news',
        offset: 0,
        count: CONFIG.count
    };
    
    try {
        const response = await axios.post(url, params);
        if (response.data.item) {
            return response.data.item;
        } else {
            throw new Error(`获取文章列表失败: ${JSON.stringify(response.data)}`);
        }
    } catch (error) {
        throw new Error(`获取文章列表出错: ${error.message}`);
    }
}

/**
 * 下载图片到本地
 */
async function downloadImage(imageUrl, filename) {
    try {
        const response = await axios({
            url: imageUrl,
            method: 'GET',
            responseType: 'stream'
        });
        
        const writer = fs.createWriteStream(path.join(CONFIG.imagesPath, filename));
        
        response.data.pipe(writer);
        
        return new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });
    } catch (error) {
        console.error(`下载图片出错 ${imageUrl}:`, error.message);
        return null;
    }
}

/**
 * 提取HTML中的标签作为文章标签
 */
function extractTags(content) {
    // 简单的标签提取逻辑，实际项目中可能需要更复杂的算法
    const tagRegexes = [
        /#([^#\s]+)#/g,  // 微博式标签 #标签#
        /【([^】]+)】/g,  // 中文方括号标签 【标签】
        /<strong>([^<]+)<\/strong>/g  // 加粗文本作为标签
    ];
    
    const tags = new Set();
    
    // 预定义的标签列表
    const predefinedTags = [
        '教育', '数学', '益智游戏', '认知发展', '儿童教育',
        '数字化教育', '教育科技', '创新', '专注力', '注意力训练',
        '亲子教育', '编程教育', 'STEM', '儿童启蒙', '亲子游戏',
        '家庭活动', '数学教育', '思维培养', '课程介绍', '特殊教育',
        '学习障碍', '个性化教学'
    ];
    
    // 从内容中提取标签
    tagRegexes.forEach(regex => {
        let match;
        while ((match = regex.exec(content)) !== null) {
            if (match[1] && match[1].length < 10) { // 限制标签长度
                tags.add(match[1].trim());
            }
        }
    });
    
    // 如果提取的标签少于3个，添加一些预定义标签
    if (tags.size < 3) {
        // 随机选择几个预定义标签
        const additionalTagsCount = 3 - tags.size;
        const shuffledTags = predefinedTags.sort(() => 0.5 - Math.random());
        
        for (let i = 0; i < additionalTagsCount && i < shuffledTags.length; i++) {
            tags.add(shuffledTags[i]);
        }
    }
    
    return Array.from(tags).slice(0, 5); // 最多返回5个标签
}

/**
 * 格式化文章，处理图片和转换为Markdown
 */
async function formatArticle(article, index) {
    const item = article.content.news_item[0];
    const publishDate = new Date(article.content.create_time * 1000).toISOString().split('T')[0];
    
    // 处理HTML内容
    const dom = new JSDOM(item.content);
    const document = dom.window.document;
    
    // 处理图片
    const images = document.querySelectorAll('img');
    for (let i = 0; i < images.length; i++) {
        const img = images[i];
        const src = img.getAttribute('data-src') || img.getAttribute('src');
        
        if (src) {
            const filename = `article-content-${index}-${i}.jpg`;
            await downloadImage(src, filename);
            img.setAttribute('src', `images/${filename}`);
        }
    }
    
    // 保存封面图
    let coverImg = '';
    if (item.thumb_url) {
        const filename = `article-${index}-cover.jpg`;
        await downloadImage(item.thumb_url, filename);
        coverImg = `images/${filename}`;
    }
    
    // 提取标签
    const tags = extractTags(item.content);
    
    // 转换为Markdown
    const content = turndownService.turndown(document.body.innerHTML);
    
    // 创建摘要（取前100个字符）
    let summary = item.digest || '';
    if (!summary) {
        // 如果没有摘要，从内容中提取
        const contentText = content.replace(/[#*[\]()]/g, '').trim();
        summary = contentText.substring(0, 100) + (contentText.length > 100 ? '...' : '');
    }
    
    return {
        id: index + 1,
        title: item.title,
        coverImg: coverImg,
        summary: summary,
        content: content,
        author: item.author || '益智蛙团队',
        publishDate: publishDate,
        tags: tags
    };
}

/**
 * 主函数
 */
async function main() {
    try {
        console.log('开始从微信公众号拉取文章...');
        
        // 获取访问令牌
        const accessToken = await getAccessToken();
        console.log('成功获取访问令牌');
        
        // 获取文章列表
        const articlesList = await getArticlesList(accessToken);
        console.log(`获取到 ${articlesList.length} 篇文章`);
        
        // 确保目录存在
        if (!fs.existsSync(CONFIG.imagesPath)) {
            fs.mkdirSync(CONFIG.imagesPath, { recursive: true });
        }
        
        // 读取现有文章数据（如果存在）
        let existingArticles = [];
        if (fs.existsSync(CONFIG.outputPath)) {
            const existingData = JSON.parse(fs.readFileSync(CONFIG.outputPath, 'utf8'));
            existingArticles = existingData.articles || [];
        }
        
        // 处理每篇文章
        const formattedArticles = [];
        for (let i = 0; i < articlesList.length; i++) {
            console.log(`处理文章 ${i + 1}/${articlesList.length}: ${articlesList[i].content.news_item[0].title}`);
            const article = await formatArticle(articlesList[i], i);
            formattedArticles.push(article);
        }
        
        // 合并新旧文章数据，确保没有重复
        const mergedArticles = [...formattedArticles];
        
        // 使用Map来确保ID唯一
        const articleMap = new Map();
        formattedArticles.forEach(article => articleMap.set(article.id, article));
        
        // 添加现有文章，如果ID冲突则保留新文章
        existingArticles.forEach(article => {
            if (!articleMap.has(article.id)) {
                mergedArticles.push(article);
                articleMap.set(article.id, article);
            }
        });
        
        // 按发布日期排序
        mergedArticles.sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate));
        
        // 写入文件
        fs.writeFileSync(
            CONFIG.outputPath,
            JSON.stringify({ articles: mergedArticles }, null, 2),
            'utf8'
        );
        
        console.log(`成功保存 ${mergedArticles.length} 篇文章到 ${CONFIG.outputPath}`);
    } catch (error) {
        console.error('出错了:', error.message);
        process.exit(1);
    }
}

// 执行主函数
main(); 