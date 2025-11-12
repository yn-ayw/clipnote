<?php
session_start();

// Base URL of the website, without trailing slash.
$base_url = 'https://txt.yn68.cn';

// Path to the directory to save the notes in, without trailing slash.
// Should be outside of the document root, if possible.
$save_path = '_tmp';

// Path to save password files
$password_path = '_passwords';

// Create directories if they don't exist
if (!is_dir($save_path)) {
    mkdir($save_path, 0755, true);
}
if (!is_dir($password_path)) {
    mkdir($password_path, 0755, true);
}

// Disable caching.
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

// Handle share link access
if (isset($_GET['share'])) {
    $share_id = $_GET['share'];

    // 查找分享信息
    $shares_path = '_shares';
    $found = false;
    $share_info = null;
    $note_name = null;

    if (is_dir($shares_path)) {
        $files = scandir($shares_path);
        foreach ($files as $file) {
            if (substr($file, -5) === '.json') {
                $content = file_get_contents($shares_path . '/' . $file);
                $shares = json_decode($content, true) ?? [];

                if (isset($shares[$share_id])) {
                    $share_info = $shares[$share_id];
                    $note_name = substr($file, 0, -5);
                    $found = true;
                    break;
                }
            }
        }
    }

    if (!$found) {
        die('分享链接无效或不存在');
    }

    // 检查是否过期
    if ($share_info['expires_at'] > 0 && $share_info['expires_at'] < time()) {
        die('分享链接已过期');
    }

    // 设置分享访问 session
    $_SESSION['share_access_' . $note_name] = [
        'share_id' => $share_id,
        'permission' => $share_info['permission']
    ];

    // 重定向到笔记页面
    header('Location: ' . $base_url . '?note=' . $note_name);
    exit;
}

// If no name is provided or it contains invalid characters or it is too long.
if (!isset($_GET['note']) || !preg_match('/^[a-zA-Z0-9_-]+$/', $_GET['note']) || strlen($_GET['note']) > 64) {

    // Generate a name with 5 random unambiguous characters. Redirect to it.
    header("Location: $base_url/" . substr(str_shuffle('234579abcdefghjkmnpqrstwxyz'), -5));
    die;
}

$path = $save_path . '/' . $_GET['note'];
$password_file = $password_path . '/' . $_GET['note'] . '.pwd';

// Function to check if user is authenticated
function isAuthenticated($note) {
    return isset($_SESSION['auth_' . $note]) && $_SESSION['auth_' . $note] > time();
}

// Function to authenticate user
function authenticate($note, $hours = 24) {
    $_SESSION['auth_' . $note] = time() + ($hours * 3600);
}

// Function to validate share access
function validateShareAccess($note) {
    if (!isset($_SESSION['share_access_' . $note])) {
        return false;
    }

    $share_info = $_SESSION['share_access_' . $note];
    $share_id = $share_info['share_id'];
    $shares_path = '_shares';
    $shares_file = $shares_path . '/' . $note . '.json';

    // Check if share file exists
    if (!file_exists($shares_file)) {
        unset($_SESSION['share_access_' . $note]);
        return false;
    }

    // Load shares
    $shares = json_decode(file_get_contents($shares_file), true) ?? [];

    // Check if share ID still exists
    if (!isset($shares[$share_id])) {
        unset($_SESSION['share_access_' . $note]);
        return false;
    }

    $share = $shares[$share_id];

    // Check if expired
    if ($share['expires_at'] > 0 && $share['expires_at'] < time()) {
        unset($_SESSION['share_access_' . $note]);
        return false;
    }

    // Update session with latest permission
    $_SESSION['share_access_' . $note]['permission'] = $share['permission'];

    return true;
}

// Handle password setting
if (isset($_POST['set_password'])) {
    $password = $_POST['password'] ?? '';
    if (strlen($password) >= 4) {
        file_put_contents($password_file, password_hash($password, PASSWORD_DEFAULT));
        authenticate($_GET['note']);
        header("Location: " . $_SERVER['REQUEST_URI']);
        die;
    } else {
        $error = "密码至少需要4个字符";
    }
}

// Handle login
if (isset($_POST['login'])) {
    $password = $_POST['password'] ?? '';
    if (file_exists($password_file)) {
        $stored_hash = file_get_contents($password_file);
        if (password_verify($password, $stored_hash)) {
            authenticate($_GET['note']);
            header("Location: " . $_SERVER['REQUEST_URI']);
            die;
        } else {
            $error = "密码错误";
        }
    }
}

// Handle logout
if (isset($_GET['logout'])) {
    unset($_SESSION['auth_' . $_GET['note']]);
    header("Location: " . $_SERVER['REQUEST_URI']);
    die;
}

// Check if password is required and user is not authenticated
$password_required = file_exists($password_file);
$is_authenticated = isAuthenticated($_GET['note']);

// Check if accessing via share link
$is_share_access = isset($_SESSION['share_access_' . $_GET['note']]);
$share_permission = 'read';

if ($is_share_access) {
    // Validate share access is still valid
    if (!validateShareAccess($_GET['note'])) {
        // Share is no longer valid, treat as unauthenticated
        $is_share_access = false;
    } else {
        $share_permission = $_SESSION['share_access_' . $_GET['note']]['permission'];
    }
}

if ($password_required && !$is_authenticated && !$is_share_access) {
    // Show login form
    ?><!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>密码验证 - <?php print $_GET['note']; ?></title>
    <link rel="shortcut icon" href="https://oss.yn68.cn/txt/favicon.ico">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+SC:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="styles.css?v=<?php echo time(); ?>">
    <style>
        .auth-container {
            max-width: 400px;
            margin: 50px auto;
            padding: 30px;
            background: #f9f9f9;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .auth-form {
            text-align: center;
        }
        .auth-form h2 {
            margin-bottom: 20px;
            color: #333;
        }
        .auth-form input[type="password"] {
            width: 100%;
            padding: 12px;
            margin: 10px 0;
            border: 1px solid #ddd;
            border-radius: 5px;
            font-size: 16px;
            box-sizing: border-box;
        }
        .auth-form button {
            width: 100%;
            padding: 12px;
            background: #007cba;
            color: white;
            border: none;
            border-radius: 5px;
            font-size: 16px;
            cursor: pointer;
        }
        .auth-form button:hover {
            background: #005a87;
        }
        .error {
            color: #d00;
            margin: 10px 0;
        }
    </style>
</head>
<body>
    <div class="auth-container">
        <form class="auth-form" method="post">
            <h2>🔒 请输入密码</h2>
            <?php if (isset($error)): ?>
                <div class="error"><?php echo htmlspecialchars($error); ?></div>
            <?php endif; ?>
            <input type="password" name="password" placeholder="请输入密码" required autofocus>
            <button type="submit" name="login">登录</button>
        </form>
    </div>
</body>
</html>
    <?php
    die;
}

if (isset($_POST['text'])) {
    // Check if user has permission to save
    $can_save = false;

    // Check if user is authenticated (owner)
    if (isAuthenticated($_GET['note'])) {
        $can_save = true;
    }
    // Check if accessing via valid share link with edit permission
    elseif (isset($_SESSION['share_access_' . $_GET['note']])) {
        if (validateShareAccess($_GET['note'])) {
            $share_permission = $_SESSION['share_access_' . $_GET['note']]['permission'];
            if ($share_permission === 'edit') {
                $can_save = true;
            }
        }
    }
    // Check if no password is set (public note)
    elseif (!file_exists($password_file)) {
        $can_save = true;
    }

    if (!$can_save) {
        header('HTTP/1.0 403 Forbidden');
        die('没有权限保存内容');
    }

    // Update file.
    file_put_contents($path, $_POST['text']);

    // If provided input is empty, delete file.
    if (!strlen($_POST['text'])) {
        unlink($path);
    }
    die;
}

// Output raw file if client is curl or explicitly requested.
if (isset($_GET['raw']) || strpos($_SERVER['HTTP_USER_AGENT'], 'curl') === 0) {
    if (is_file($path)) {
        header('Content-type: text/plain');
        print file_get_contents($path);
    } else {
        header('HTTP/1.0 404 Not Found');
    }
    die;
}
?><!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php print $_GET['note']; ?></title>
    <link rel="shortcut icon" href="https://oss.yn68.cn/txt/favicon.ico">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Noto+Sans+SC:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="styles.css?v=<?php echo time(); ?>">
    <style>
        .password-modal {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            z-index: 2000;
        }
        .password-modal.show {
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .modal-content {
            background: white;
            padding: 30px;
            border-radius: 10px;
            max-width: 400px;
            width: 90%;
        }
        .modal-content h3 {
            margin-top: 0;
            color: #333;
        }
        .modal-content input[type="password"] {
            width: 100%;
            padding: 12px;
            margin: 10px 0;
            border: 1px solid #ddd;
            border-radius: 5px;
            font-size: 16px;
            box-sizing: border-box;
        }
        .modal-buttons {
            text-align: right;
            margin-top: 20px;
        }
        .modal-buttons button {
            margin-left: 10px;
        }
        .error {
            color: #d00;
            margin: 10px 0;
        }
    </style>
</head>
<body>
    <?php if (!$password_required && !$is_share_access): ?>
    <!-- Password Setting Modal -->
    <div id="passwordModal" class="password-modal">
        <div class="modal-content">
            <h3>🔒 设置密码保护</h3>
            <?php if (isset($error)): ?>
                <div class="error"><?php echo htmlspecialchars($error); ?></div>
            <?php endif; ?>
            <form method="post">
                <input type="password" name="password" placeholder="请输入密码（至少4个字符）" required minlength="4">
                <div class="modal-buttons">
                    <button type="button" class="btn btn-secondary" onclick="hidePasswordModal()">取消</button>
                    <button type="submit" name="set_password" class="btn">设置密码</button>
                </div>
            </form>
        </div>
    </div>
    <?php endif; ?>

    <?php if (!$is_share_access): ?>
    <!-- 分享弹窗（仅原作者可见） -->
    <div id="shareModal" class="share-modal">
        <div class="share-modal-content">
            <span class="share-close" onclick="hideShareModal()">&times;</span>
            <h3>📤 分享文档</h3>

            <div class="share-form">
                <div class="form-group">
                    <label>权限设置</label>
                    <select id="sharePermission" class="form-control">
                        <option value="read">只读</option>
                        <option value="edit">可编辑</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>有效期</label>
                    <select id="shareExpiry" class="form-control">
                        <option value="0">永久有效</option>
                        <option value="1">1天</option>
                        <option value="7">7天</option>
                        <option value="30">30天</option>
                    </select>
                </div>

                <button onclick="createShare()" class="btn btn-primary">生成分享链接</button>
            </div>

            <div id="shareResult" class="share-result" style="display:none;">
                <div class="form-group">
                    <label>分享链接</label>
                    <div class="share-link-box">
                        <input type="text" id="shareLink" class="form-control" readonly>
                        <button onclick="copyShareLink()" class="btn btn-secondary">复制</button>
                    </div>
                </div>
            </div>

            <div class="share-history">
                <h4>历史分享 <button onclick="loadShareHistory()" class="btn-refresh">🔄</button></h4>
                <div id="shareHistoryList" class="share-history-list">
                    <div class="loading">加载中...</div>
                </div>
            </div>
        </div>
    </div>
    <?php endif; ?>

    <div class="container">
        <div id="editor" contenteditable="<?php echo ($is_share_access && $share_permission === 'read') ? 'false' : 'true'; ?>" data-placeholder="在线笔记本，支持文字、图片、附件；内容实时保存，记住后缀随时查看编辑 - YuNi Blog ayw.ink"><?php
            if (is_file($path)) {
                print file_get_contents($path);
            }
        ?></div>

        <!-- 编辑器内部控制按钮 -->
        <div class="editor-controls">
            <?php if (!$is_share_access || $share_permission === 'edit'): ?>
            <button id="font-decrease" class="control-btn" title="减小字体">A-</button>
            <button id="font-increase" class="control-btn" title="增大字体">A+</button>
            <button id="lineheight-decrease" class="control-btn" title="减小行距">行-</button>
            <button id="lineheight-increase" class="control-btn" title="增大行距">行+</button>
            <button id="upload-btn" class="control-btn" title="上传文件">📎</button>
            <?php endif; ?>

            <?php if ($is_share_access): ?>
                <!-- 分享访问者只显示权限标识 -->
                <span class="control-text">🔗 分享访问 (<?php echo $share_permission === 'read' ? '只读' : '可编辑'; ?>)</span>
            <?php else: ?>
                <!-- 原作者显示分享和密码按钮 -->
                <button id="share-btn" class="control-btn" title="分享">🔗</button>
                <?php if (!$password_required): ?>
                    <button class="control-btn" onclick="showPasswordModal()" title="设置密码">🔒</button>
                <?php else: ?>
                    <span class="control-text">🔒</span>
                    <a href="?note=<?php echo $_GET['note']; ?>&logout=1" class="control-btn" title="注销">退出</a>
                <?php endif; ?>
            <?php endif; ?>
        </div>
    </div>
    <pre id="printable"></pre>
    <script>
        // 传递分享权限到JavaScript
        window.isShareAccess = <?php echo $is_share_access ? 'true' : 'false'; ?>;
        window.sharePermission = '<?php echo $share_permission; ?>';
    </script>
    <script src="script.js?v=<?php echo time(); ?>"></script>
    <script>
        function showPasswordModal() {
            document.getElementById('passwordModal').classList.add('show');
        }

        function hidePasswordModal() {
            document.getElementById('passwordModal').classList.remove('show');
        }

        // Close modal when clicking outside
        const passwordModal = document.getElementById('passwordModal');
        if (passwordModal) {
            passwordModal.addEventListener('click', function(e) {
                if (e.target === this) {
                    hidePasswordModal();
                }
            });
        }

        // Show modal if there's an error
        <?php if (isset($error) && !$password_required): ?>
        showPasswordModal();
        <?php endif; ?>
    </script>
</body>
</html>
