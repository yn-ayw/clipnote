<?php
session_start();

// 设置响应头
header('Content-Type: application/json');

// 设置保存路径
$settings_path = '_settings';

// 创建设置目录
if (!is_dir($settings_path)) {
    mkdir($settings_path, 0755, true);
}

// 获取note名称
$note = $_GET['note'] ?? '';

// 验证note名称
if (!preg_match('/^[a-zA-Z0-9_-]+$/', $note) || strlen($note) > 64) {
    echo json_encode(['success' => false, 'error' => '无效的note名称']);
    exit;
}

$settings_file = $settings_path . '/' . $note . '.json';

// 保存设置
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);

    if ($data === null) {
        echo json_encode(['success' => false, 'error' => '无效的JSON数据']);
        exit;
    }

    // 保存设置
    if (file_put_contents($settings_file, json_encode($data, JSON_PRETTY_PRINT))) {
        echo json_encode(['success' => true]);
    } else {
        echo json_encode(['success' => false, 'error' => '保存设置失败']);
    }
    exit;
}

// 读取设置
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (file_exists($settings_file)) {
        $settings = json_decode(file_get_contents($settings_file), true);
        echo json_encode(['success' => true, 'settings' => $settings]);
    } else {
        // 返回默认设置
        echo json_encode([
            'success' => true,
            'settings' => [
                'fontSize' => 16,
                'lineHeight' => 1.8
            ]
        ]);
    }
    exit;
}

echo json_encode(['success' => false, 'error' => '不支持的请求方法']);
