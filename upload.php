<?php
session_start();

// 设置响应头
header('Content-Type: application/json');

// 上传文件保存路径
$upload_path = '_uploads';

// 创建上传目录
if (!is_dir($upload_path)) {
    mkdir($upload_path, 0755, true);
}

// 允许的图片类型 (最大10MB)
$allowed_images = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
$max_image_size = 10 * 1024 * 1024;

// 允许的视频类型 (最大100MB)
$allowed_videos = [
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-matroska'
];
$max_video_size = 100 * 1024 * 1024;

// 允许的附件类型 (最大100MB)
$allowed_files = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip',
    'application/x-rar-compressed',
    'text/plain',
    'text/csv',
];
$max_file_size = 100 * 1024 * 1024;

// 合并允许的文件类型
$allowed_types = array_merge($allowed_images, $allowed_videos, $allowed_files);

// 扩展名到MIME类型的映射（备用方案）
$extension_mime_map = [
    // 图片
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'gif' => 'image/gif',
    'webp' => 'image/webp',
    'svg' => 'image/svg+xml',
    // 视频
    'mp4' => 'video/mp4',
    'webm' => 'video/webm',
    'ogg' => 'video/ogg',
    'ogv' => 'video/ogg',
    'mov' => 'video/quicktime',
    'avi' => 'video/x-msvideo',
    'mkv' => 'video/x-matroska',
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

// 检查是否有文件上传
if (!isset($_FILES['file'])) {
    echo json_encode(['success' => false, 'error' => '没有文件上传']);
    exit;
}

$file = $_FILES['file'];

// 检查上传错误
if ($file['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(['success' => false, 'error' => '文件上传失败：错误代码 ' . $file['error']]);
    exit;
}

// 检查文件类型
$mime_type = getMimeType($file['tmp_name'], $file['name']);

if (!in_array($mime_type, $allowed_types)) {
    echo json_encode(['success' => false, 'error' => '不支持的文件类型：' . $mime_type]);
    exit;
}

// 根据文件类型检查大小限制
$is_image = in_array($mime_type, $allowed_images);
$is_video = in_array($mime_type, $allowed_videos);

if ($is_image && $file['size'] > $max_image_size) {
    echo json_encode(['success' => false, 'error' => '图片大小超过限制（最大10MB）']);
    exit;
}

if ($is_video && $file['size'] > $max_video_size) {
    echo json_encode(['success' => false, 'error' => '视频大小超过限制（最大100MB）']);
    exit;
}

if (!$is_image && !$is_video && $file['size'] > $max_file_size) {
    echo json_encode(['success' => false, 'error' => '附件大小超过限制（最大100MB）']);
    exit;
}

// 获取文件扩展名
$original_name = $file['name'];
$path_info = pathinfo($original_name);
$extension = isset($path_info['extension']) ? strtolower($path_info['extension']) : '';

// 生成唯一文件名
$unique_name = uniqid() . '_' . time() . ($extension ? '.' . $extension : '');
$destination = $upload_path . '/' . $unique_name;

// 移动上传的文件
if (!move_uploaded_file($file['tmp_name'], $destination)) {
    echo json_encode(['success' => false, 'error' => '保存文件失败']);
    exit;
}

// 返回成功响应，判断文件类型
$file_type = $is_image ? 'image' : ($is_video ? 'video' : 'file');

echo json_encode([
    'success' => true,
    'url' => $unique_name, // 返回相对路径
    'filename' => $original_name,
    'type' => $file_type,
    'size' => $file['size'],
    'mime_type' => $mime_type
]);
