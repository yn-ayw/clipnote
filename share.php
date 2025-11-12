<?php
session_start();

// 设置响应头
header('Content-Type: application/json');

// Base URL of the website
$base_url = 'https://txt.yn68.cn';

// Path to save shares
$shares_path = '_shares';

// Create shares directory if it doesn't exist
if (!is_dir($shares_path)) {
    mkdir($shares_path, 0755, true);
}

// 获取note名称
$note = $_GET['note'] ?? '';

// 验证note名称
if (!preg_match('/^[a-zA-Z0-9_-]+$/', $note) || strlen($note) > 64) {
    echo json_encode(['success' => false, 'error' => '无效的note名称']);
    exit;
}

$shares_file = $shares_path . '/' . $note . '.json';

// 创建新分享
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'create') {
    $permission = $_POST['permission'] ?? 'read';
    $expiry = intval($_POST['expiry'] ?? 0);

    // 验证权限
    if (!in_array($permission, ['read', 'edit'])) {
        echo json_encode(['success' => false, 'error' => '无效的权限设置']);
        exit;
    }

    // 生成唯一的分享ID
    $share_id = substr(md5(uniqid($note, true)), 0, 12);

    // 计算过期时间
    $expires_at = 0;
    if ($expiry > 0) {
        $expires_at = time() + ($expiry * 86400); // 转换为秒
    }

    // 读取现有分享
    $shares = [];
    if (file_exists($shares_file)) {
        $shares = json_decode(file_get_contents($shares_file), true) ?? [];
    }

    // 添加新分享
    $new_share = [
        'id' => $share_id,
        'permission' => $permission,
        'expiry' => $expiry,
        'expires_at' => $expires_at,
        'created_at' => time(),
        'created_by' => $_SERVER['REMOTE_ADDR']
    ];

    $shares[$share_id] = $new_share;

    // 保存分享信息
    file_put_contents($shares_file, json_encode($shares, JSON_PRETTY_PRINT));

    // 生成分享链接（使用查询参数方式）
    $share_link = $base_url . '?share=' . $share_id;

    echo json_encode([
        'success' => true,
        'share_id' => $share_id,
        'share_link' => $share_link,
        'share' => $new_share
    ]);
    exit;
}

// 获取分享列表
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'list') {
    $shares = [];
    if (file_exists($shares_file)) {
        $shares = json_decode(file_get_contents($shares_file), true) ?? [];
    }

    // 过滤过期的分享
    $current_time = time();
    $active_shares = [];

    foreach ($shares as $id => $share) {
        if ($share['expires_at'] == 0 || $share['expires_at'] > $current_time) {
            $active_shares[] = array_merge($share, [
                'share_link' => $base_url . '?share=' . $id
            ]);
        }
    }

    echo json_encode([
        'success' => true,
        'shares' => array_reverse($active_shares) // 最新的在前面
    ]);
    exit;
}

// 删除分享
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'delete') {
    $share_id = $_POST['share_id'] ?? '';

    if (!$share_id) {
        echo json_encode(['success' => false, 'error' => '缺少分享ID']);
        exit;
    }

    $shares = [];
    if (file_exists($shares_file)) {
        $shares = json_decode(file_get_contents($shares_file), true) ?? [];
    }

    if (isset($shares[$share_id])) {
        unset($shares[$share_id]);
        file_put_contents($shares_file, json_encode($shares, JSON_PRETTY_PRINT));

        echo json_encode(['success' => true]);
    } else {
        echo json_encode(['success' => false, 'error' => '分享不存在']);
    }
    exit;
}

// 获取分享信息（用于访问分享链接）
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['share_id'])) {
    $share_id = $_GET['share_id'];

    // 查找所有分享文件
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
        echo json_encode(['success' => false, 'error' => '分享不存在']);
        exit;
    }

    // 检查是否过期
    if ($share_info['expires_at'] > 0 && $share_info['expires_at'] < time()) {
        echo json_encode(['success' => false, 'error' => '分享已过期']);
        exit;
    }

    echo json_encode([
        'success' => true,
        'note' => $note_name,
        'permission' => $share_info['permission']
    ]);
    exit;
}

// 验证当前 session 中的分享访问是否仍然有效
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'validate_session') {
    // 检查是否有分享访问 session
    if (!isset($_SESSION['share_access_' . $note])) {
        echo json_encode(['valid' => false, 'reason' => '未找到分享访问记录']);
        exit;
    }

    $share_info = $_SESSION['share_access_' . $note];
    $share_id = $share_info['share_id'];

    // 读取分享文件
    if (!file_exists($shares_file)) {
        unset($_SESSION['share_access_' . $note]);
        echo json_encode(['valid' => false, 'reason' => '分享链接已被删除']);
        exit;
    }

    $shares = json_decode(file_get_contents($shares_file), true) ?? [];

    // 检查分享ID是否存在
    if (!isset($shares[$share_id])) {
        unset($_SESSION['share_access_' . $note]);
        echo json_encode(['valid' => false, 'reason' => '分享链接已被删除']);
        exit;
    }

    $share = $shares[$share_id];

    // 检查是否过期
    if ($share['expires_at'] > 0 && $share['expires_at'] < time()) {
        unset($_SESSION['share_access_' . $note]);
        echo json_encode(['valid' => false, 'reason' => '分享链接已过期']);
        exit;
    }

    // 更新 session 中的权限（以防权限被修改）
    $_SESSION['share_access_' . $note]['permission'] = $share['permission'];

    echo json_encode([
        'valid' => true,
        'permission' => $share['permission']
    ]);
    exit;
}

echo json_encode(['success' => false, 'error' => '无效的请求']);
