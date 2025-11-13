# 音乐链接解析工具

一个可以将网易云和QQ音乐手机端分享链接转换为网页端链接的小工具，支持EdgeOne Pages部署。采用纯HTML/CSS/JavaScript实现，轻量高效。

## 功能特性

- 支持网易云音乐短链接解析（如 `https://163cn.tv/UNqo3OE`），并确保生成标准格式的网页链接
- 支持QQ音乐短链接解析（如 `https://c6.y.qq.com/base/fcgi-bin/u?__=p0JVvSrHJnpW`）
- 支持直接粘贴包含中文的分享文本，自动提取并解析链接
- 提供友好的用户界面，支持复制和打开解析结果
- 响应式设计，支持移动端和桌面端
- 内置缓存机制，提高解析性能
- 支持EdgeOne Pages一键部署
- 纯前端实现，无需构建工具，直接运行
- 本地降级方案，确保解析功能稳定可靠

## 项目结构

```
├── index.html                # 主页面入口
├── css/                      # CSS样式文件
│   └── style.css             # 全局样式
├── js/                       # JavaScript文件
│   └── main.js               # 核心功能实现
├── edge-functions/           # Edge Functions 函数
│   └── parse.js              # 链接解析函数
├── routes.json               # API路由配置
├── edgeone.json              # EdgeOne Pages配置
└── README.md                 # 项目说明（当前文件）
```

## 开发指南

### 环境要求

- 任何现代浏览器
- 文本编辑器（如VS Code）

### 开始使用

1. 克隆或下载项目代码
2. 使用浏览器直接打开 `index.html` 文件即可运行
3. 修改 `css/style.css` 调整样式
4. 修改 `js/main.js` 调整功能逻辑

### 本地测试

- 可以通过任何静态HTTP服务器提供项目文件
  ```bash
  # 使用Python 3
  python -m http.server 8000
  
  # 或使用PowerShell
  Start-Service W3SVC
  ```

## EdgeOne Pages 部署指南

1. 登录 [腾讯云 EdgeOne 控制台](https://console.cloud.tencent.com/edgeone)
2. 创建一个 EdgeOne 站点
3. 在「边缘函数」中配置函数（对应 `edge-functions` 目录）
4. 在「路由规则」中配置 API 路由（对应 `routes.json`）
5. 在「EdgeOne Pages」中导入代码仓库
6. 由于是纯静态项目，无需特殊构建命令
7. 部署项目

## 支持的链接格式

### 网易云音乐
- 短链接：`https://163cn.tv/XXXXXX`
- 歌曲链接：`https://music.163.com/#/song?id=XXXXXXXX` (标准格式)
- 歌曲链接：`https://music.163.com/song?id=XXXXXXXX` (兼容格式)
- 歌单链接：`https://music.163.com/playlist?id=XXXXXXXX`
- 专辑链接：`https://music.163.com/album?id=XXXXXXXX`
- 艺术家链接：`https://music.163.com/artist?id=XXXXXXXX`
- 包含中文的分享文本：例如 `分享小梁的（梁思琪）的单曲《毒草花》 https://163cn.tv/UNqo3OE (@网易云音乐)`

### QQ音乐
- 短链接：`https://c6.y.qq.com/base/fcgi-bin/u?__=XXXXX`
- 歌曲链接：`https://y.qq.com/n/ryqq/songDetail/XXXXXXXX`
- 歌单链接：`https://y.qq.com/n/ryqq/playlistDetail/XXXXXXXX`
- 专辑链接：`https://y.qq.com/n/ryqq/albumDetail/XXXXXXXX`
- 包含中文的分享文本：例如 `张妙格《毒草花》 https://c6.y.qq.com/base/fcgi-bin/u?__=p0JVvSrHJnpW @QQ音乐`

## 性能优化

1. 使用 Edge Functions 边缘计算，减少延迟
2. 实现内存缓存，避免重复解析
3. 静态资源启用长期缓存和压缩
4. 优化构建配置，减少包体积

## 安全考虑

1. 实现内容安全策略（CSP）
2. 配置 XSS 保护头
3. 实施跨域资源共享（CORS）限制
4. 输入验证和错误处理

## 许可证

MIT License

## 注意事项

- 本工具仅用于学习和研究目的
- 请遵守相关平台的使用条款和版权规定
- 工具的稳定性依赖于第三方平台的链接格式稳定性
- 网易云音乐链接解析已优化，确保返回标准格式 `https://music.163.com/#/song?id=歌曲ID`
- 支持各种短链接重定向场景，能准确提取歌曲ID