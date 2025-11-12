<?php
session_start();

// 设置响应头
header('Content-Type: application/json');

// 上传文件保存路径
$upload_path = '_uploads';

// 获取要删除的文件名
if (!isset($_POST['file']) || empty($_POST['file'])) {
    echo json_encode(['success' => false, 'error' => '没有指定文件']);
    exit;
}

$filename = $_POST['file'];

// 安全检查：防止目录遍历攻击
if (strpos($filename, '..') !== false || strpos($filename, '/') !== false || strpos($filename, '\\') !== false) {
    echo json_encode(['success' => false, 'error' => '非法文件名']);
    exit;
}

$filepath = $upload_path . '/' . $filename;

// 检查文件是否存在
if (!file_exists($filepath)) {
    echo json_encode(['success' => false, 'error' => '文件不存在']);
    exit;
}

// 删除文件
if (unlink($filepath)) {
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false, 'error' => '删除文件失败']);
}
