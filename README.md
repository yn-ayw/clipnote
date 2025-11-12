# 📋 ClipNote

<div align="center">

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![PHP](https://img.shields.io/badge/PHP-%3E%3D7.4-blue.svg)
![Status](https://img.shields.io/badge/status-active-success.svg)

一个功能强大、界面美观的在线笔记系统，支持富文本编辑、多媒体粘贴、密码保护和安全分享。

**Clip Anything, Share Everywhere** - 粘贴一切，随处分享

[功能特性](#-功能特性) • [在线演示](#-在线演示) • [快速开始](#-快速开始) • [安装部署](#-安装部署) • [使用文档](#-使用文档)

</div>

---

## ✨ 功能特性

### 📄 富文本编辑
- **文本格式化**
  - 选中文字加粗
  - 14 色调色板自由调色
  - 实时预览，所见即所得

- **自动保存**
  - 500ms 防抖自动保存
  - 实时保存状态提示
  - 内容永不丢失

### 🎨 多媒体支持

#### 图片功能
- ✅ 粘贴上传（Ctrl+V / Cmd+V）
- ✅ 拖拽上传
- ✅ 点击上传
- ✅ 图片缩放调整大小
- ✅ 悬停显示删除按钮
- 📏 最大 10MB

#### 视频功能
- ✅ 粘贴上传视频文件
- ✅ 拖拽上传视频
- ✅ 在线播放（HTML5 播放器）
- ✅ 调整视频窗口大小
- ✅ 可编辑文件名
- ✅ 一键删除
- 📏 最大 100MB

#### 附件功能
- ✅ 支持各类文档（PDF、Word、Excel、PPT）
- ✅ 支持压缩包（ZIP、RAR）
- ✅ 可编辑文件名
- ✅ 下载链接
- ✅ 一键删除
- 📏 最大 100MB

### 🔐 安全功能

#### 密码保护
- 设置独立密码保护笔记
- 24小时会话保持
- 密码加密存储（bcrypt）
- 注销登录功能

#### 智能分享系统
- **权限控制**
  - 只读权限
  - 可编辑权限

- **有效期设置**
  - 永久有效
  - 1天、7天、30天

- **高级功能**
  - 分享无需输入密码
  - 查看分享历史
  - 一键删除分享
  - 复制分享链接

- **实时验证**
  - 每1秒验证分享有效性
  - 过期/删除自动跳转
  - 美观的过期提示页面
  - 防止未授权访问

### ⚙️ 个性化设置

每个文档独立保存以下设置：
- 字体大小（可调节）
- 行间距（可调节）
- 文字颜色（14色可选）
- 设置存储在服务器，多设备同步

### 🎯 界面特性
- 现代化 UI 设计
- 优质字体（Inter + 思源黑体）
- 响应式布局，完美适配移动端
- 流畅的动画效果
- 悬浮工具栏
- 右上角通知系统

---

## 🖼️ 在线演示

- **演示地址**: https://txt.yn68.cn
- **示例分享**: https://txt.yn68.cn?share=9bb76485f9e7

---

## 🚀 快速开始

### 环境要求

| 环境 | 版本要求 |
|------|----------|
| PHP  | ≥ 7.4    |
| Web服务器 | Apache / Nginx |
| 扩展 | fileinfo, session |

### 快速安装

```bash
# 1. 克隆项目
git clone https://github.com/yn-ayw/clipnote.git
cd clipnote

# 2. 设置目录权限
chmod 755 .
chmod -R 777 _tmp _passwords _uploads _shares _settings

# 3. 配置域名（编辑 index.php）
# 修改第5行：$base_url = 'https://your-domain.com';

# 4. 配置 Web 服务器（见下方详细说明）

# 5. 访问你的域名
```

---

## 📦 安装部署

### 1. 文件结构

```
clipnote/
├── index.php           # 主程序文件
├── share.php           # 分享功能接口
├── upload.php          # 文件上传处理
├── delete.php          # 文件删除处理
├── files.php           # 文件访问接口
├── settings.php        # 设置保存接口
├── expired.php         # 分享过期页面
├── script.js           # 前端 JavaScript
├── styles.css          # 样式文件
├── .htaccess          # Apache 配置
├── nginx.conf.example  # Nginx 配置示例
├── NGINX_README.md     # Nginx 详细说明
├── _tmp/              # 笔记内容存储（需可写）
├── _passwords/        # 密码哈希存储（需可写）
├── _uploads/          # 上传文件存储（需可写）
├── _shares/           # 分享信息存储（需可写）
└── _settings/         # 用户设置存储（需可写）
```

### 2. 基础配置

#### 修改配置文件 (index.php)

```php
// 第5行：修改为你的域名
$base_url = 'https://txt.yourdomain.com';

// 第8行：修改笔记存储路径（建议放在网站根目录外）
$save_path = '_tmp';

// 第11行：修改密码存储路径
$password_path = '_passwords';
```

#### 修改分享配置 (share.php)

```php
// 第8行：修改为你的域名
$base_url = 'https://txt.yourdomain.com';
```

### 3. Web 服务器配置

#### Apache 配置

项目已包含 `.htaccess` 文件，确保 Apache 已启用 `mod_rewrite` 模块：

```bash
# 启用 mod_rewrite
sudo a2enmod rewrite

# 重启 Apache
sudo systemctl restart apache2
```

**重要安全规则（已在 .htaccess 中配置）：**
- 禁止访问 `_tmp/` 目录（笔记内容）
- 禁止访问 `_passwords/` 目录（密码哈希）
- 禁止访问 `_shares/` 目录（分享信息）
- 禁止访问 `_settings/` 目录（用户设置）
- 禁止访问 `_uploads/` 目录（上传文件）

#### Nginx 配置

参考 `nginx.conf.example` 文件，详细说明请查看 `NGINX_README.md`。

**快速配置：**

```nginx
server {
    listen 80;
    server_name txt.yourdomain.com;
    root /path/to/clipnote;
    index index.php;

    # 禁止访问敏感目录
    location ~ ^/_tmp/ { return 403; }
    location ~ ^/_passwords/ { return 403; }
    location ~ ^/_shares/ { return 403; }
    location ~ ^/_settings/ { return 403; }
    location ~ ^/_uploads/ { return 403; }

    # PHP 处理
    location ~ \.php$ {
        try_files $uri =404;
        fastcgi_pass unix:/var/run/php/php7.4-fpm.sock;
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }

    # 笔记 URL 重写
    location ~ ^/([a-zA-Z0-9_-]+)$ {
        try_files $uri $uri/ /index.php?note=$1;
    }

    # 默认处理
    location / {
        try_files $uri $uri/ /index.php$is_args$args;
    }
}
```

### 4. PHP 配置

编辑 `php.ini` 文件：

```ini
# 上传文件大小限制
upload_max_filesize = 100M
post_max_size = 100M

# 执行时间
max_execution_time = 300

# 内存限制
memory_limit = 256M

# 会话设置
session.gc_maxlifetime = 86400
session.cookie_lifetime = 86400
```

重启 PHP-FPM：
```bash
sudo systemctl restart php7.4-fpm
```

### 5. 文件权限设置

```bash
# 设置所有者
sudo chown -R www-data:www-data /path/to/clipnote

# 设置目录权限
sudo chmod 755 /path/to/clipnote
sudo chmod -R 755 _tmp _passwords _uploads _shares _settings

# 如果需要，可以设置为 777（不推荐生产环境）
sudo chmod -R 777 _tmp _passwords _uploads _shares _settings
```

### 6. HTTPS 配置（推荐）

使用 Let's Encrypt 免费证书：

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书（Nginx）
sudo certbot --nginx -d txt.yourdomain.com

# 获取证书（Apache）
sudo certbot --apache -d txt.yourdomain.com

# 自动续期
sudo certbot renew --dry-run
```

---

## 📖 使用文档

### 创建笔记

1. 访问网站首页
2. 自动生成随机笔记链接（如：`https://txt.yourdomain.com/abc12`）
3. 记住链接，随时访问和编辑

### 文本编辑

#### 加粗文字
1. 选中要加粗的文字
2. 点击工具栏中的 **B** 按钮

#### 文字调色
1. 选中要修改颜色的文字
2. 点击工具栏中的 **A** 按钮
3. 选择 14 种颜色中的任意一种

### 上传内容

#### 上传图片（最大 10MB）

**方式1：粘贴上传**
```
1. 截图或复制图片
2. 在编辑器中按 Ctrl+V (Mac: Cmd+V)
3. 自动上传并插入
```

**方式2：拖拽上传**
```
1. 从文件管理器拖拽图片到编辑器
2. 松开鼠标自动上传
```

**方式3：点击上传**
```
1. 点击右上角 📎 按钮
2. 选择图片文件
3. 自动上传并插入
```

#### 上传视频（最大 100MB）

- 支持格式：MP4, WebM, OGG, AVI, MOV, WMV
- 上传方式同图片
- 自动显示播放器，可在线播放
- 可调整视频窗口大小
- 可编辑视频文件名

#### 上传附件（最大 100MB）

- 支持格式：PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, ZIP, RAR, TXT, CSV
- 上传后显示为下载链接
- 可编辑文件名
- 点击文件名编辑，失去焦点自动保存

### 删除文件

- **图片**：鼠标悬停在图片上，点击右上角红色 ❌ 按钮
- **视频**：点击文件名后的红色删除按钮
- **附件**：点击文件名后的红色删除按钮
- 删除会同时删除服务器上的文件

### 调整大小

- **图片**：拖拽图片右下角调整大小
- **视频**：拖拽视频容器右下角调整大小

### 个性化设置

#### 字体大小
- 点击 **A+** 增大字体
- 点击 **A-** 减小字体

#### 行间距
- 点击 **行+** 增大行距
- 点击 **行-** 减小行距

**注意**：所有设置自动保存到服务器，换设备访问同样生效。

### 密码保护

#### 设置密码
```
1. 点击右上角 🔒 按钮
2. 输入密码（至少4个字符）
3. 点击"设置密码"
4. 自动登录，24小时内无需再次输入
```

#### 注销登录
```
1. 点击右上角"退出"按钮
2. 下次访问需要重新输入密码
```

#### 忘记密码
```
删除服务器上的密码文件：
_passwords/[笔记名].pwd
```

### 分享功能

#### 创建分享

```
1. 点击右上角 🔗 按钮
2. 选择权限：
   - 只读：访客只能查看
   - 可编辑：访客可以修改内容
3. 选择有效期：
   - 永久有效
   - 1天、7天、30天
4. 点击"生成分享链接"
5. 复制链接发送给他人
```

#### 分享特点

✅ **无需密码**：即使笔记设置了密码，分享访客无需输入密码
✅ **权限隔离**：访客无法看到密码设置和分享按钮
✅ **实时验证**：每1秒验证一次分享有效性
✅ **自动失效**：过期或删除后，访客自动跳转到过期页面
✅ **历史记录**：可查看所有分享，一键删除

#### 管理分享

- **查看历史**：点击"🔄"按钮刷新分享列表
- **复制链接**：点击"复制"按钮
- **删除分享**：点击"删除"按钮（访客立即失去访问权限）

---

## 🔧 高级配置

### 文件大小限制

编辑 `upload.php`：

```php
// 第14行：图片最大大小（字节）
$max_image_size = 10 * 1024 * 1024; // 10MB

// 第15行：视频和附件最大大小（字节）
$max_video_size = 100 * 1024 * 1024; // 100MB
$max_file_size = 100 * 1024 * 1024;  // 100MB
```

同时修改 PHP 配置。

### 允许的文件类型

编辑 `upload.php`：

```php
// 第18-22行：允许的图片类型
$allowed_images = ['image/jpeg', 'image/png', ...];

// 第25-37行：允许的视频类型
$allowed_videos = ['video/mp4', 'video/webm', ...];

// 第40-51行：允许的附件类型
$allowed_files = ['application/pdf', 'application/zip', ...];
```

### 会话保持时间

编辑 `index.php`：

```php
// 第92行：会话保持时间（小时）
function authenticate($note, $hours = 24) {
    $_SESSION['auth_' . $note] = time() + ($hours * 3600);
}
```

### 分享验证频率

编辑 `script.js`：

```javascript
// 第1552行：验证间隔（毫秒）
setInterval(validateShareStatus, 1000); // 1秒
```

### 自动保存延迟

编辑 `script.js`：

```javascript
// 第429行：自动保存延迟（毫秒）
saveTimeout = setTimeout(autoSave, 500); // 500ms
```

---

## 🔒 安全建议

### 1. 目录保护

确保以下目录无法直接访问：
- `_tmp/` - 笔记内容
- `_passwords/` - 密码哈希
- `_uploads/` - 上传文件
- `_shares/` - 分享信息
- `_settings/` - 用户设置

已在 `.htaccess` 和 `nginx.conf.example` 中配置。

### 2. 文件权限

```bash
# 推荐权限设置
chmod 755 index.php share.php upload.php delete.php files.php settings.php
chmod 644 script.js styles.css .htaccess
chmod 755 _tmp _passwords _uploads _shares _settings
chmod 644 _tmp/* _passwords/* _uploads/* _shares/* _settings/*
```

### 3. 使用 HTTPS

强烈建议使用 HTTPS，保护：
- 密码传输安全
- 上传文件安全
- 会话 Cookie 安全

### 4. 定期备份

```bash
# 备份重要目录
tar -czf backup_$(date +%Y%m%d).tar.gz _tmp _passwords _uploads _shares _settings

# 定时备份（添加到 crontab）
0 2 * * * cd /path/to/clipnote && tar -czf /backup/clipnote_$(date +\%Y\%m\%d).tar.gz _tmp _passwords _uploads _shares _settings
```

### 5. 限制请求速率

#### Nginx 配置

```nginx
# 在 http 块中
limit_req_zone $binary_remote_addr zone=one:10m rate=10r/s;

# 在 server 块中
limit_req zone=one burst=20 nodelay;
```

#### Apache 配置

安装 `mod_evasive`：

```bash
sudo apt install libapache2-mod-evasive
sudo a2enmod evasive
sudo systemctl restart apache2
```

### 6. 隐藏服务器版本

#### Nginx

```nginx
# 在 http 块中
server_tokens off;
```

#### Apache

```apache
# 在 httpd.conf 或 apache2.conf 中
ServerTokens Prod
ServerSignature Off
```

---

## 🛠️ 故障排除

### 上传失败

**问题**：文件上传失败

**解决方案**：
1. 检查文件大小是否超限
2. 检查文件格式是否支持
3. 检查 `_uploads` 目录权限（需要可写）
4. 检查 PHP 配置：
   ```bash
   php -i | grep upload_max_filesize
   php -i | grep post_max_size
   ```
5. 查看 PHP 错误日志：
   ```bash
   tail -f /var/log/php7.4-fpm.log
   ```

### 502 Bad Gateway

**问题**：Nginx 返回 502 错误

**解决方案**：
1. 检查 PHP-FPM 是否运行：
   ```bash
   sudo systemctl status php7.4-fpm
   ```
2. 检查 socket 路径是否正确：
   ```bash
   sudo find /var/run -name "php*.sock"
   ```
3. 修改 Nginx 配置中的 `fastcgi_pass`
4. 重启服务：
   ```bash
   sudo systemctl restart php7.4-fpm nginx
   ```

### 404 Not Found

**问题**：访问笔记返回 404

**解决方案**：
1. 检查 URL 重写规则是否生效
2. Apache 检查 `mod_rewrite` 是否启用
3. 检查配置文件语法：
   ```bash
   # Nginx
   sudo nginx -t

   # Apache
   sudo apachectl configtest
   ```
4. 查看错误日志：
   ```bash
   # Nginx
   sudo tail -f /var/log/nginx/error.log

   # Apache
   sudo tail -f /var/log/apache2/error.log
   ```

### 403 Forbidden

**问题**：无法访问文件

**解决方案**：
1. 检查文件权限：
   ```bash
   ls -la /path/to/clipnote
   ```
2. 设置正确的所有者：
   ```bash
   # Nginx
   sudo chown -R www-data:www-data /path/to/clipnote

   # Apache（某些系统）
   sudo chown -R apache:apache /path/to/clipnote
   ```
3. 设置正确的权限：
   ```bash
   sudo chmod -R 755 /path/to/clipnote
   sudo chmod -R 777 _tmp _passwords _uploads _shares _settings
   ```

### 分享验证不工作

**问题**：删除分享后访客仍可访问

**解决方案**：
1. 清除浏览器缓存（Ctrl+Shift+R）
2. 检查控制台是否有 JavaScript 错误
3. 检查 `share.php` 权限
4. 检查 PHP session 是否正常工作

---

## 🎯 性能优化

### 1. 启用 Gzip 压缩

#### Nginx

```nginx
# 在 http 块中
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_comp_level 6;
gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss;
```

#### Apache

```apache
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json
</IfModule>
```

### 2. 浏览器缓存

已在配置文件中设置静态资源缓存 30 天。

### 3. PHP OPcache

编辑 `php.ini`：

```ini
opcache.enable=1
opcache.memory_consumption=128
opcache.max_accelerated_files=10000
opcache.revalidate_freq=2
```

### 4. 数据库优化

本项目无需数据库，已使用文件系统存储，性能优异。

---

## 🌐 技术栈

### 后端
- **PHP** - 服务器端脚本语言
- **Session** - 用户认证和会话管理
- **File System** - 文件存储（无需数据库）

### 前端
- **HTML5** - 语义化标签
- **CSS3** - 现代化样式
- **JavaScript (ES6+)** - 交互逻辑
- **Fetch API** - 异步请求

### 字体
- **Inter** - 现代英文字体
- **Noto Sans SC（思源黑体）** - 优雅中文字体

### 安全
- **bcrypt** - 密码哈希
- **MIME 类型检测** - 文件类型验证
- **XSS 防护** - 输出转义
- **CSRF 防护** - Session 验证

---

## 📊 浏览器支持

| 浏览器 | 版本 |
|--------|------|
| Chrome | ≥ 90 |
| Firefox | ≥ 88 |
| Safari | ≥ 14 |
| Edge | ≥ 90 |
| Opera | ≥ 76 |

**移动端**：
- iOS Safari ≥ 14
- Android Chrome ≥ 90
- Android Firefox ≥ 88

---

## 📝 更新日志

### v3.0.0 (2025-01-12) - 当前版本

**🎉 新增功能**
- ✨ 富文本编辑（加粗、14色调色板）
- ✨ 视频上传和在线播放（最大100MB）
- ✨ 视频窗口大小调整
- ✨ 文件名可编辑（点击文件名直接编辑）
- ✨ 所有媒体文件删除按钮
- ✨ 智能分享系统（权限、有效期、历史）
- ✨ 分享实时验证（每1秒）
- ✨ 美观的分享过期页面
- ✨ 每个文档独立设置（字体、行高、颜色）
- ✨ 现代化字体（Inter + 思源黑体）

**🎨 UI 改进**
- 优化编辑器界面
- 文本选择工具栏
- 分享管理面板
- 过期提示页面
- 字体渲染优化

**🔒 安全增强**
- 分享访客权限隔离
- 实时分享状态验证
- 防止过期访问
- 敏感目录保护

**🐛 Bug 修复**
- 修复多个 JavaScript 错误
- 修复浏览器缓存问题
- 修复文件上传失败问题

### v2.0.0 (2025-01-11)
- ✨ 新增图片粘贴上传功能
- ✨ 新增拖拽文件上传功能
- ✨ 新增附件上传和管理
- ✨ 改用富文本编辑器
- 🎨 优化界面样式

### v1.0.0
- 基础文本记事本功能
- 密码保护功能

---

## 👨‍💻 开发者

- **作者**: YuNi
- **博客**: https://ayw.ink
- **项目**: https://txt.yn68.cn

---

## 📄 开源协议

MIT License

Copyright (c) 2025 YuNi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

## 🤝 贡献指南

欢迎贡献代码！请遵循以下步骤：

1. Fork 本仓库
2. 创建新分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 代码规范

- PHP 代码遵循 PSR-12 规范
- JavaScript 代码遵循 ES6+ 标准
- 注释使用中文
- 提交信息使用语义化提交规范

---

## 💬 反馈与支持

### 问题反馈

如果你发现 bug 或有功能建议，请：

1. 查看 [Issues](https://github.com/yn-ayw/clipnote/issues) 是否已有相关问题
2. 如果没有，创建新 Issue，详细描述问题
3. 或通过邮件联系：26680060@qq.com

### 获取帮助

- 📖 查看本文档
- 💬 在 Issues 中提问
- 🌐 访问博客：https://ayw.ink

---

## 🙏 致谢

感谢所有为本项目做出贡献的开发者！

特别感谢：
- [Google Fonts](https://fonts.google.com/) - 提供优质字体
- [PHP](https://www.php.net/) - 强大的服务器端脚本语言

---

## ⭐ Star History

如果这个项目对你有帮助，请给个 Star ⭐️

[![Star History Chart](https://api.star-history.com/svg?repos=yn-ayw/clipnote&type=Date)](https://star-history.com/#yn-ayw/clipnote&Date)

---

<div align="center">

**[⬆ 回到顶部](#-clipnote)**

Made with ❤️ by [YuNi](https://ayw.ink)

</div>
