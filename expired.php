<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>分享链接已失效</title>
    <link rel="shortcut icon" href="https://oss.yn68.cn/txt/favicon.ico">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+SC:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }

        .expired-container {
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
            padding: 60px 40px;
            max-width: 500px;
            width: 100%;
            text-align: center;
            animation: slideUp 0.5s ease-out;
        }

        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateY(30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .icon {
            font-size: 80px;
            margin-bottom: 20px;
            animation: bounce 1s ease-in-out infinite;
        }

        @keyframes bounce {
            0%, 100% {
                transform: translateY(0);
            }
            50% {
                transform: translateY(-10px);
            }
        }

        h1 {
            color: #2c3e50;
            font-size: 28px;
            margin-bottom: 15px;
            font-weight: 600;
        }

        .message {
            color: #7f8c8d;
            font-size: 16px;
            line-height: 1.6;
            margin-bottom: 30px;
        }

        .reason {
            background: #f8f9fa;
            border-left: 4px solid #e74c3c;
            padding: 15px 20px;
            margin-bottom: 30px;
            text-align: left;
            border-radius: 5px;
        }

        .reason-title {
            color: #e74c3c;
            font-weight: 600;
            margin-bottom: 5px;
            font-size: 14px;
        }

        .reason-text {
            color: #555;
            font-size: 15px;
        }

        .btn-home {
            display: inline-block;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 15px 40px;
            border-radius: 50px;
            text-decoration: none;
            font-size: 16px;
            font-weight: 500;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }

        .btn-home:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
        }

        .info {
            margin-top: 30px;
            padding-top: 30px;
            border-top: 1px solid #ecf0f1;
            color: #95a5a6;
            font-size: 14px;
        }

        @media (max-width: 600px) {
            .expired-container {
                padding: 40px 30px;
            }

            h1 {
                font-size: 24px;
            }

            .icon {
                font-size: 60px;
            }
        }
    </style>
</head>
<body>
    <div class="expired-container">
        <div class="icon">🔒</div>
        <h1>分享链接已失效</h1>
        <p class="message">您访问的分享链接已经失效，无法继续访问此文档。</p>

        <?php
        $reason = isset($_GET['reason']) ? htmlspecialchars($_GET['reason']) : '';
        if ($reason):
        ?>
        <div class="reason">
            <div class="reason-title">失效原因</div>
            <div class="reason-text"><?php echo $reason; ?></div>
        </div>
        <?php endif; ?>

        <a href="/" class="btn-home">返回首页</a>

        <div class="info">
            <p>💡 如需访问此文档，请联系文档所有者重新分享</p>
        </div>
    </div>
</body>
</html>
