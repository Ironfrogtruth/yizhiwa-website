# 益智蛙官网

这是益智蛙官网（www.yizhiwa.cn）的源代码仓库。网站使用HTML、CSS和JavaScript构建，采用静态网站生成的方式，通过GitHub Actions自动从微信公众号获取文章并部署到Netlify。

## 目录结构

```
├── css/                  # 样式文件
│   ├── style.css         # 全局样式
│   ├── articles.css      # 文章列表页样式
│   └── article.css       # 文章详情页样式
├── js/                   # JavaScript文件
│   ├── main.js           # 首页脚本
│   ├── articles.js       # 文章列表页脚本
│   └── article.js        # 文章详情页脚本
├── images/               # 图片资源（由构建脚本自动管理）
├── data/                 # 数据文件
│   └── articles.json     # 文章数据（由构建脚本自动管理）
├── pages/                # 页面文件
│   ├── articles.html     # 文章列表页
│   ├── article.html      # 文章详情页
│   ├── about.html        # 关于我页面
│   └── contact.html      # 联系页面
├── scripts/              # 构建和部署脚本
│   └── fetch_articles.js # 从微信公众号获取文章的脚本
├── .github/              # GitHub配置
│   └── workflows/        # GitHub Actions工作流
│       └── deploy.yml    # 自动部署工作流配置
├── package.json          # 项目配置和依赖
└── index.html            # 首页
```

## 技术栈

- 前端：HTML5、CSS3、JavaScript（ES6+）
- 构建工具：Node.js
- 部署：GitHub Actions、Netlify

## 本地开发

### 前提条件

- Node.js 14+
- npm 6+

### 安装依赖

```bash
npm install
```

### 运行开发服务器

```bash
npm run dev
```

此命令将启动一个本地开发服务器，通常在 http://localhost:3000 上访问。

## 获取微信公众号文章

要从微信公众号获取文章，你需要设置以下环境变量：

- `WX_APP_ID`: 微信公众号的AppID
- `WX_APP_SECRET`: 微信公众号的AppSecret

然后运行：

```bash
npm run fetch-articles
```

这将从微信公众号获取最新文章，并更新 `data/articles.json` 文件。

## 部署

### 手动部署

网站使用Netlify进行部署。要手动部署，请运行：

```bash
npm run deploy
```

这将首先获取最新文章，然后部署到Netlify。

### 自动部署

该项目配置了GitHub Actions，可以：

1. 在推送到main分支时自动部署
2. 每天凌晨1点（UTC）自动获取最新文章并部署
3. 可以通过GitHub Actions界面手动触发部署

要启用自动部署，你需要在GitHub仓库设置以下Secrets：

- `WX_APP_ID`: 微信公众号的AppID
- `WX_APP_SECRET`: 微信公众号的AppSecret
- `NETLIFY_AUTH_TOKEN`: Netlify认证令牌
- `NETLIFY_SITE_ID`: Netlify站点ID

## 自定义

### 修改主题色

网站的主题色在 `css/style.css` 文件中定义，通过修改CSS变量可以轻松更改：

```css
:root {
    --primary-color: #1A73E8; /* 修改这里的颜色值 */
    /* 其他变量... */
}
```

### 添加/修改页面

要添加新页面，请在 `pages/` 目录下创建新的HTML文件，并确保它包含适当的头部和页脚部分，以保持一致的网站风格。

## 许可证

MIT 