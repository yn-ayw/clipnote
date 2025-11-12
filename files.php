<?php
// 文件访问端点
$upload_path = '_uploads';

// 扩展名到MIME类型的映射（备用方案）
$extension_mime_map = [
    // 图片
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'gif' => 'image/gif',
    'webp' => 'image/webp',
    'svg' => 'image/svg+xml',
    // 文档
    'pdf' => 'application/pdf',
    'doc' => 'application/msword',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls' => 'application/vnd.ms-excel',
    'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'ppt' => 'application/vnd.ms-powerpoint',
    'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    // 压缩文件
    'zip' => 'application/zip',
    'rar' => 'application/x-rar-compressed',
    // 文本
    'txt' => 'text/plain',
    'csv' => 'text/csv',
];

// 获取MIME类型的函数（支持无fileinfo扩展的情况）
function getMimeType($filepath, $filename) {
    global $extension_mime_map;

    // 优先使用fileinfo扩展
    if (function_exists('finfo_open')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo) {
            $mime = finfo_file($finfo, $filepath);
            finfo_close($finfo);
            if ($mime) {
                return $mime;
            }
        }
    }

    // 备用方案：通过扩展名判断
    $path_info = pathinfo($filename);
    $extension = isset($path_info['extension']) ? strtolower($path_info['extension']) : '';

    if (isset($extension_mime_map[$extension])) {
        return $extension_mime_map[$extension];
    }

    // 默认返回
    return 'application/octet-stream';
}

// 获取文件名
if (!isset($_GET['file']) || empty($_GET['file'])) {
    header('HTTP/1.0 404 Not Found');
    die('文件不存在');
}

$filename = $_GET['file'];

// 安全检查：防止目录遍历攻击
if (strpos($filename, '..') !== false || strpos($filename, '/') !== false || strpos($filename, '\\') !== false) {
    header('HTTP/1.0 403 Forbidden');
    die('非法访问');
}

$filepath = $upload_path . '/' . $filename;

// 检查文件是否存在
if (!file_exists($filepath)) {
    header('HTTP/1.0 404 Not Found');
    die('文件不存在');
}

// 获取文件MIME类型
$mime_type = getMimeType($filepath, $filename);

// 设置响应头
header('Content-Type: ' . $mime_type);
header('Content-Length: ' . filesize($filepath));

// 如果是图片，直接显示；否则提供下载
if (strpos($mime_type, 'image/') === 0) {
    header('Content-Disposition: inline; filename="' . basename($filename) . '"');
} else {
    header('Content-Disposition: attachment; filename="' . basename($filename) . '"');
}

// 输出文件内容
readfile($filepath);
