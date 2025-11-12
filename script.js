// 自动保存功能
let saveTimeout = null;
let editor = null;
let lastContent = '';

// 初始化编辑器
function initEditor() {
    editor = document.getElementById('editor');
    if (!editor) return;

    lastContent = editor.innerHTML;

    // 监听内容变化
    editor.addEventListener('input', function() {
        scheduleAutoSave();
        checkDeletedFiles();
    });

    // 监听粘贴事件
    editor.addEventListener('paste', handlePaste);

    // 监听拖拽事件
    editor.addEventListener('dragover', function(e) {
        e.preventDefault();
        editor.classList.add('dragover');
    });

    editor.addEventListener('dragleave', function(e) {
        e.preventDefault();
        editor.classList.remove('dragover');
    });

    editor.addEventListener('drop', handleDrop);

    // 监听键盘删除事件
    editor.addEventListener('keydown', handleKeyDelete);

    // 监听剪切事件
    editor.addEventListener('cut', handleCut);

    // 防止默认的拖拽行为
    document.addEventListener('dragover', function(e) {
        e.preventDefault();
    });

    document.addEventListener('drop', function(e) {
        e.preventDefault();
    });

    // 使图片和视频可编辑和调整大小
    makeImagesResizable();
    makeVideosResizable();
}

// 处理粘贴事件
function handlePaste(e) {
    const items = e.clipboardData.items;

    for (let i = 0; i < items.length; i++) {
        const item = items[i];

        // 检查是否为图片
        if (item.type.indexOf('image') !== -1) {
            e.preventDefault();
            const file = item.getAsFile();
            uploadFile(file);
            return;
        }

        // 检查是否为视频
        if (item.type.indexOf('video') !== -1) {
            e.preventDefault();
            const file = item.getAsFile();
            uploadFile(file);
            return;
        }
    }
}

// 处理拖拽放下事件
function handleDrop(e) {
    e.preventDefault();
    editor.classList.remove('dragover');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        Array.from(files).forEach(file => {
            uploadFile(file);
        });
    }
}

// 上传文件
function uploadFile(file) {
    // 根据文件类型检查大小限制
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    let maxSize = 100 * 1024 * 1024; // 默认100MB
    let sizeLabel = '100MB';

    if (isImage) {
        maxSize = 10 * 1024 * 1024; // 图片10MB
        sizeLabel = '10MB';
    }

    // 检查文件大小
    if (file.size > maxSize) {
        showNotification(`文件大小超过${sizeLabel}限制`, 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    // 显示上传进度（不自动关闭）
    const uploadingMsg = showNotification('上传中...', 'info', false);

    fetch('upload.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        hideNotification(uploadingMsg);

        if (data.success) {
            insertContent(data);
            showNotification('上传成功', 'success');
            scheduleAutoSave();
        } else {
            showNotification('上传失败: ' + data.error, 'error');
        }
    })
    .catch(error => {
        hideNotification(uploadingMsg);
        showNotification('上传失败: ' + error, 'error');
    });
}

// 在光标位置插入内容
function insertContent(data) {
    const selection = window.getSelection();
    let range;

    if (selection.rangeCount > 0) {
        range = selection.getRangeAt(0);
    } else {
        range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
    }

    const element = createContentElement(data);

    // 删除选中的内容
    range.deleteContents();

    // 如果是视频容器或图片容器，需要特殊处理
    const isMediaContainer = element.classList &&
        (element.classList.contains('uploaded-video-container') ||
         element.classList.contains('uploaded-image-container'));

    if (isMediaContainer) {
        // 在容器前后添加换行，使其更容易选中和删除
        const br1 = document.createElement('br');
        const br2 = document.createElement('br');

        range.insertNode(br2);
        range.insertNode(element);
        range.insertNode(br1);

        // 移动光标到容器后面
        range.setStartAfter(br2);
        range.setEndAfter(br2);
    } else {
        // 插入新元素
        range.insertNode(element);

        // 在元素后添加换行
        const br = document.createElement('br');
        range.collapse(false);
        range.insertNode(br);

        // 移动光标到新插入内容后面
        range.setStartAfter(br);
        range.setEndAfter(br);
    }

    selection.removeAllRanges();
    selection.addRange(range);

    // 滚动到插入位置
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// 创建内容元素（图片、视频或附件）
function createContentElement(data) {
    if (data.type === 'image') {
        // 创建图片容器
        const imgContainer = document.createElement('div');
        imgContainer.className = 'uploaded-image-container';
        imgContainer.contentEditable = 'false';
        imgContainer.dataset.filename = data.url;
        imgContainer.dataset.originalName = data.filename;

        // 创建图片元素
        const img = document.createElement('img');
        img.src = 'files.php?file=' + encodeURIComponent(data.url);
        img.alt = data.filename;
        img.className = 'uploaded-image';
        img.title = data.filename;
        img.contentEditable = 'false'; // 设置为不可编辑，使其可以作为整体删除
        img.dataset.filename = data.url; // 保存文件名用于删除
        img.dataset.originalName = data.filename; // 保存原始文件名

        // 创建删除按钮
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'image-delete-btn';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = '删除图片';
        deleteBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            deleteFileElement(imgContainer, data.url);
        };

        imgContainer.appendChild(img);
        imgContainer.appendChild(deleteBtn);

        // 使图片可调整大小
        makeImageResizable(imgContainer, img);

        return imgContainer;
    } else if (data.type === 'video') {
        // 创建视频元素容器
        const container = document.createElement('div');
        container.className = 'uploaded-video-container';
        container.contentEditable = 'false'; // 设置为不可编辑，使其可以作为整体删除
        container.dataset.filename = data.url;
        container.dataset.originalName = data.filename;

        const video = document.createElement('video');
        video.src = 'files.php?file=' + encodeURIComponent(data.url);
        video.controls = true;
        video.className = 'uploaded-video';
        video.title = data.filename;
        video.contentEditable = 'false'; // 确保视频元素也不可编辑

        const caption = document.createElement('div');
        caption.className = 'video-caption';
        caption.contentEditable = 'false'; // 确保标题也不可编辑

        const nameSpan = document.createElement('span');
        nameSpan.className = 'file-name-editable';
        nameSpan.textContent = getFileNameWithoutExtension(data.filename);
        nameSpan.dataset.fullname = data.filename;

        // 创建删除按钮
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'file-delete-btn';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = '删除视频';
        deleteBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            deleteFileElement(container, data.url);
        };

        caption.appendChild(document.createTextNode('🎬 '));
        caption.appendChild(nameSpan);
        caption.appendChild(deleteBtn);

        // 添加点击编辑功能
        makeFileNameEditable(nameSpan, container);

        container.appendChild(video);
        container.appendChild(caption);

        // 使视频容器可调整大小
        makeVideoResizable(container);

        return container;
    } else {
        // 创建附件链接
        const link = document.createElement('a');
        link.href = 'files.php?file=' + encodeURIComponent(data.url);
        link.download = data.filename;
        link.className = 'uploaded-file';
        link.contentEditable = 'false'; // 设置为不可编辑，使其可以作为整体删除
        link.dataset.filename = data.url; // 保存文件名用于删除
        link.dataset.originalName = data.filename;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'file-name-editable';
        nameSpan.textContent = getFileNameWithoutExtension(data.filename);
        nameSpan.dataset.fullname = data.filename;

        // 创建删除按钮
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'file-delete-btn';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = '删除附件';
        deleteBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            deleteFileElement(link, data.url);
        };

        link.innerHTML = '📎 ';
        link.appendChild(nameSpan);
        link.appendChild(deleteBtn);

        // 添加点击编辑功能
        makeFileNameEditable(nameSpan, link);

        return link;
    }
}

// 获取不含扩展名的文件名
function getFileNameWithoutExtension(filename) {
    const lastDot = filename.lastIndexOf('.');
    if (lastDot === -1) return filename;
    return filename.substring(0, lastDot);
}

// 删除文件元素（从DOM和服务器）
function deleteFileElement(element, filename) {
    // 确认删除
    if (!confirm('确定要删除这个文件吗？')) {
        return;
    }

    // 从DOM中删除元素
    element.remove();

    // 从服务器删除文件
    deleteFileFromServer(filename);

    // 触发自动保存
    scheduleAutoSave();

    // 显示提示
    showNotification('文件已删除', 'success');
}

// 使文件名可编辑
function makeFileNameEditable(nameElement, container) {
    nameElement.style.cursor = 'pointer';
    nameElement.title = '点击编辑文件名';

    nameElement.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();

        const currentName = nameElement.textContent;
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentName;
        input.className = 'file-name-input';
        input.style.width = Math.max(100, currentName.length * 10) + 'px';

        // 替换文本为输入框
        nameElement.style.display = 'none';
        nameElement.parentNode.insertBefore(input, nameElement);
        input.focus();
        input.select();

        const saveEdit = function() {
            const newName = input.value.trim();
            if (newName && newName !== currentName) {
                nameElement.textContent = newName;
                // 更新完整文件名（保持原扩展名）
                const fullName = nameElement.dataset.fullname;
                const lastDot = fullName.lastIndexOf('.');
                const extension = lastDot !== -1 ? fullName.substring(lastDot) : '';
                const newFullName = newName + extension;
                nameElement.dataset.fullname = newFullName;

                // 更新容器的数据
                container.dataset.originalName = newFullName;

                // 如果是附件链接，更新download属性
                if (container.tagName === 'A') {
                    container.download = newFullName;
                }

                scheduleAutoSave();
            }
            input.remove();
            nameElement.style.display = '';
        };

        input.addEventListener('blur', saveEdit);
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveEdit();
            } else if (e.key === 'Escape') {
                input.remove();
                nameElement.style.display = '';
            }
        });

        // 阻止点击输入框时触发其他事件
        input.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
        });

        input.addEventListener('mousedown', function(e) {
            e.stopPropagation();
        });
    });
}


// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

// 计划自动保存
function scheduleAutoSave() {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(autoSave, 500);
}

// 自动保存
function autoSave() {
    const content = editor.innerHTML;

    // 如果内容没有变化，不保存
    if (content === lastContent) return;

    lastContent = content;

    // 发送保存请求
    fetch(window.location.href, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'text=' + encodeURIComponent(content)
    })
    .then(response => {
        if (response.ok) {
            updateSaveStatus('已保存');
        } else if (response.status === 403) {
            // 没有权限保存，跳转到过期页面
            window.location.href = 'expired.php?reason=' + encodeURIComponent('您的访问权限已失效');
        } else {
            updateSaveStatus('保存失败');
        }
    })
    .catch(error => {
        console.error('保存失败:', error);
        updateSaveStatus('保存失败');
    });
}

// 更新保存状态
function updateSaveStatus(text) {
    let status = document.getElementById('save-status');
    if (!status) {
        status = document.createElement('div');
        status.id = 'save-status';
        document.body.appendChild(status);
    }

    status.textContent = text;
    status.classList.add('show');

    setTimeout(() => {
        status.classList.remove('show');
    }, 1000); // 1秒后关闭
}

// 显示通知
function showNotification(message, type = 'info', autoHide = true) {
    const notification = document.createElement('div');
    notification.className = 'notification notification-' + type;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 10);

    // 自动隐藏（1秒后）
    if (autoHide) {
        setTimeout(() => {
            hideNotification(notification);
        }, 1000);
    }

    return notification;
}

// 隐藏通知
function hideNotification(notification) {
    notification.classList.remove('show');
    setTimeout(() => {
        notification.remove();
    }, 300);
}

// 添加上传按钮点击事件
function initToolbar() {
    const uploadBtn = document.getElementById('upload-btn');
    if (uploadBtn) {
        uploadBtn.addEventListener('click', function() {
            const input = document.createElement('input');
            input.type = 'file';
            input.multiple = true;
            input.accept = 'image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar';

            input.addEventListener('change', function() {
                Array.from(input.files).forEach(file => {
                    uploadFile(file);
                });
            });

            input.click();
        });
    }

    // 字体大小调整
    const fontIncrease = document.getElementById('font-increase');
    const fontDecrease = document.getElementById('font-decrease');

    if (fontIncrease) {
        fontIncrease.addEventListener('click', function() {
            adjustFontSize(2);
        });
    }

    if (fontDecrease) {
        fontDecrease.addEventListener('click', function() {
            adjustFontSize(-2);
        });
    }

    // 行距调整
    const lineheightIncrease = document.getElementById('lineheight-increase');
    const lineheightDecrease = document.getElementById('lineheight-decrease');

    if (lineheightIncrease) {
        lineheightIncrease.addEventListener('click', function() {
            adjustLineHeight(0.2);
        });
    }

    if (lineheightDecrease) {
        lineheightDecrease.addEventListener('click', function() {
            adjustLineHeight(-0.2);
        });
    }
}

// 调整字体大小
function adjustFontSize(delta) {
    if (!editor) return;

    const currentSize = parseInt(window.getComputedStyle(editor).fontSize);
    const newSize = Math.max(12, Math.min(32, currentSize + delta));

    editor.style.fontSize = newSize + 'px';
    showNotification('字体大小: ' + newSize + 'px', 'info');

    // 保存字体大小设置到服务器
    const settings = getCurrentSettings();
    saveSettings(settings);
}

// 调整行距
function adjustLineHeight(delta) {
    if (!editor) return;

    const currentLineHeight = parseFloat(window.getComputedStyle(editor).lineHeight);
    const currentFontSize = parseFloat(window.getComputedStyle(editor).fontSize);

    // 计算当前行高倍数
    let currentMultiplier = currentLineHeight / currentFontSize;

    // 如果line-height是normal或无法计算，默认使用1.8
    if (isNaN(currentMultiplier) || currentMultiplier === 0) {
        currentMultiplier = 1.8;
    }

    // 调整行高倍数
    const newMultiplier = Math.max(1.0, Math.min(3.0, currentMultiplier + delta));

    editor.style.lineHeight = newMultiplier.toFixed(1);
    showNotification('行距: ' + newMultiplier.toFixed(1), 'info');

    // 保存行距设置到服务器
    const settings = getCurrentSettings();
    saveSettings(settings);

    scheduleAutoSave();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initEditor();
    initToolbar();
    loadSettings();
    initTextSelectionToolbar();
});

// 页面卸载前保存
window.addEventListener('beforeunload', function() {
    if (editor && editor.innerHTML !== lastContent) {
        autoSave();
    }
});

// 存储已删除的文件列表
let deletedFiles = new Set();

// 处理键盘删除事件
function handleKeyDelete(e) {
    // 检测Delete或Backspace键
    if (e.key === 'Delete' || e.key === 'Backspace') {
        setTimeout(checkDeletedFiles, 100);
    }
}

// 处理剪切事件
function handleCut(e) {
    setTimeout(checkDeletedFiles, 100);
}

// 检查删除的文件
function checkDeletedFiles() {
    if (!editor) return;

    const currentContent = editor.innerHTML;

    // 获取当前所有的文件引用
    const currentFiles = new Set();

    // 查找所有图片容器
    const imageContainers = editor.querySelectorAll('.uploaded-image-container');
    imageContainers.forEach(container => {
        const filename = container.dataset.filename;
        if (filename) {
            currentFiles.add(filename);
        }
    });

    // 查找所有视频
    const videos = editor.querySelectorAll('.uploaded-video-container');
    videos.forEach(container => {
        const filename = container.dataset.filename;
        if (filename) {
            currentFiles.add(filename);
        }
    });

    // 查找所有附件链接
    const files = editor.querySelectorAll('a.uploaded-file');
    files.forEach(link => {
        const filename = link.dataset.filename || extractFilenameFromHref(link.href);
        if (filename) {
            currentFiles.add(filename);
        }
    });

    // 查找已删除的文件
    const previousFiles = extractFilesFromHTML(lastContent);

    previousFiles.forEach(filename => {
        if (!currentFiles.has(filename) && !deletedFiles.has(filename)) {
            // 文件已被删除
            deleteFileFromServer(filename);
            deletedFiles.add(filename);
        }
    });
}

// 从HTML内容中提取文件列表
function extractFilesFromHTML(html) {
    const files = new Set();
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    // 提取图片容器
    const imageContainers = tempDiv.querySelectorAll('.uploaded-image-container');
    imageContainers.forEach(container => {
        const filename = container.dataset.filename;
        if (filename) {
            files.add(filename);
        }
    });

    // 提取视频文件
    const videos = tempDiv.querySelectorAll('.uploaded-video-container');
    videos.forEach(container => {
        const filename = container.dataset.filename;
        if (filename) {
            files.add(filename);
        }
    });

    // 提取附件文件
    const links = tempDiv.querySelectorAll('a.uploaded-file');
    links.forEach(link => {
        const filename = link.dataset.filename || extractFilenameFromHref(link.href);
        if (filename) {
            files.add(filename);
        }
    });

    return files;
}

// 从src属性中提取文件名
function extractFilenameFromSrc(src) {
    if (!src) return null;
    const match = src.match(/file=([^&]+)/);
    return match ? decodeURIComponent(match[1]) : null;
}

// 从href属性中提取文件名
function extractFilenameFromHref(href) {
    if (!href) return null;
    const match = href.match(/file=([^&]+)/);
    return match ? decodeURIComponent(match[1]) : null;
}

// 从服务器删除文件
function deleteFileFromServer(filename) {
    fetch('delete.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'file=' + encodeURIComponent(filename)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            console.log('文件已删除:', filename);
        } else {
            console.error('删除文件失败:', data.error);
        }
    })
    .catch(error => {
        console.error('删除文件请求失败:', error);
    });
}

// 使所有图片可调整大小
function makeImagesResizable() {
    if (!editor) return;

    const imageContainers = editor.querySelectorAll('.uploaded-image-container');
    imageContainers.forEach(container => {
        const img = container.querySelector('img.uploaded-image');
        if (img) {
            makeImageResizable(container, img);
        }
    });
}

// 使单个图片可调整大小
function makeImageResizable(container, img) {
    // 防止图片被拖拽复制
    img.draggable = false;
    container.draggable = false;

    // 确保图片设置为不可编辑
    img.contentEditable = 'false';
    container.contentEditable = 'false';

    // 初始光标样式
    img.style.cursor = 'default';
    container.style.cursor = 'default';

    // 添加调整大小的拖拽功能
    let isResizing = false;
    let startX, startY, startWidth, startHeight;
    const edgeSize = 10; // 边缘区域大小（像素）

    // 鼠标移动时检测是否在边缘
    container.addEventListener('mousemove', function(e) {
        if (isResizing) return;

        const rect = img.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        // 检查是否在边缘区域
        const onRightEdge = offsetX > rect.width - edgeSize;
        const onBottomEdge = offsetY > rect.height - edgeSize;
        const onLeftEdge = offsetX < edgeSize;
        const onTopEdge = offsetY < edgeSize;

        // 根据位置设置光标样式
        if ((onRightEdge && onBottomEdge) || (onLeftEdge && onTopEdge)) {
            container.style.cursor = 'nwse-resize';
            img.style.cursor = 'nwse-resize';
        } else if ((onRightEdge && onTopEdge) || (onLeftEdge && onBottomEdge)) {
            container.style.cursor = 'nesw-resize';
            img.style.cursor = 'nesw-resize';
        } else if (onRightEdge || onLeftEdge) {
            container.style.cursor = 'ew-resize';
            img.style.cursor = 'ew-resize';
        } else if (onTopEdge || onBottomEdge) {
            container.style.cursor = 'ns-resize';
            img.style.cursor = 'ns-resize';
        } else {
            container.style.cursor = 'default';
            img.style.cursor = 'default';
        }
    });

    // 鼠标离开图片时恢复默认光标
    container.addEventListener('mouseleave', function() {
        if (!isResizing) {
            container.style.cursor = 'default';
            img.style.cursor = 'default';
        }
    });

    container.addEventListener('mousedown', function(e) {
        // 如果点击在删除按钮上，不触发调整大小
        if (e.target.classList.contains('image-delete-btn')) {
            return;
        }

        const rect = img.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        // 检查是否在边缘区域
        const onRightEdge = offsetX > rect.width - edgeSize;
        const onBottomEdge = offsetY > rect.height - edgeSize;
        const onLeftEdge = offsetX < edgeSize;
        const onTopEdge = offsetY < edgeSize;

        // 只有在边缘才触发调整大小
        if (onRightEdge || onBottomEdge || onLeftEdge || onTopEdge) {
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = rect.width;
            startHeight = rect.height;

            // 记录调整方向
            const resizeDirection = {
                right: onRightEdge,
                bottom: onBottomEdge,
                left: onLeftEdge,
                top: onTopEdge
            };

            e.preventDefault();
            e.stopPropagation();

            const handleMouseMove = function(e) {
                if (!isResizing) return;

                const deltaX = e.clientX - startX;
                const deltaY = e.clientY - startY;

                let newWidth = startWidth;
                let newHeight = startHeight;

                // 根据拖拽方向调整大小
                if (resizeDirection.right) {
                    newWidth = Math.max(100, startWidth + deltaX);
                } else if (resizeDirection.left) {
                    newWidth = Math.max(100, startWidth - deltaX);
                }

                if (resizeDirection.bottom) {
                    newHeight = Math.max(50, startHeight + deltaY);
                } else if (resizeDirection.top) {
                    newHeight = Math.max(50, startHeight - deltaY);
                }

                // 应用新尺寸
                if (resizeDirection.right || resizeDirection.left) {
                    img.style.width = newWidth + 'px';
                    img.style.height = 'auto';
                }

                e.preventDefault();
            };

            const handleMouseUp = function() {
                isResizing = false;
                container.style.cursor = 'default';
                img.style.cursor = 'default';
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);

                // 触发自动保存
                scheduleAutoSave();
            };

            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }
    });

    // 防止点击图片时触发复制或其他默认行为
    container.addEventListener('click', function(e) {
        if (!e.target.classList.contains('image-delete-btn')) {
            e.stopPropagation();
        }
    });
}

// 使所有视频可调整大小
function makeVideosResizable() {
    if (!editor) return;

    const videoContainers = editor.querySelectorAll('.uploaded-video-container');
    videoContainers.forEach(container => {
        // 确保容器和子元素都设置为不可编辑
        container.contentEditable = 'false';
        const video = container.querySelector('video');
        if (video) {
            video.contentEditable = 'false';
        }
        const caption = container.querySelector('.video-caption');
        if (caption) {
            caption.contentEditable = 'false';
        }

        makeVideoResizable(container);
    });
}

// 使单个视频容器可调整大小
function makeVideoResizable(container) {
    // 防止容器被拖拽复制
    container.draggable = false;

    // 确保容器设置为不可编辑
    container.contentEditable = 'false';

    // 初始光标样式
    container.style.cursor = 'default';

    // 添加调整大小的拖拽功能
    let isResizing = false;
    let startX, startY, startWidth, startHeight;
    const edgeSize = 10; // 边缘区域大小（像素）

    // 鼠标移动时检测是否在边缘
    container.addEventListener('mousemove', function(e) {
        if (isResizing) return;

        const rect = container.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        // 检查是否在边缘区域
        const onRightEdge = offsetX > rect.width - edgeSize;
        const onBottomEdge = offsetY > rect.height - edgeSize;
        const onLeftEdge = offsetX < edgeSize;
        const onTopEdge = offsetY < edgeSize;

        // 根据位置设置光标样式
        if ((onRightEdge && onBottomEdge) || (onLeftEdge && onTopEdge)) {
            container.style.cursor = 'nwse-resize';
        } else if ((onRightEdge && onTopEdge) || (onLeftEdge && onBottomEdge)) {
            container.style.cursor = 'nesw-resize';
        } else if (onRightEdge || onLeftEdge) {
            container.style.cursor = 'ew-resize';
        } else if (onTopEdge || onBottomEdge) {
            container.style.cursor = 'ns-resize';
        } else {
            container.style.cursor = 'default';
        }
    });

    // 鼠标离开容器时恢复默认光标
    container.addEventListener('mouseleave', function() {
        if (!isResizing) {
            container.style.cursor = 'default';
        }
    });

    container.addEventListener('mousedown', function(e) {
        // 如果点击在视频控件上，不触发调整大小
        if (e.target.tagName === 'VIDEO') {
            return;
        }

        const rect = container.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        // 检查是否在边缘区域
        const onRightEdge = offsetX > rect.width - edgeSize;
        const onBottomEdge = offsetY > rect.height - edgeSize;
        const onLeftEdge = offsetX < edgeSize;
        const onTopEdge = offsetY < edgeSize;

        // 只有在边缘才触发调整大小
        if (onRightEdge || onBottomEdge || onLeftEdge || onTopEdge) {
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = rect.width;
            startHeight = rect.height;

            // 记录调整方向
            const resizeDirection = {
                right: onRightEdge,
                bottom: onBottomEdge,
                left: onLeftEdge,
                top: onTopEdge
            };

            e.preventDefault();
            e.stopPropagation();

            const handleMouseMove = function(e) {
                if (!isResizing) return;

                const deltaX = e.clientX - startX;
                const deltaY = e.clientY - startY;

                let newWidth = startWidth;

                // 根据拖拽方向调整大小
                if (resizeDirection.right) {
                    newWidth = Math.max(200, startWidth + deltaX);
                } else if (resizeDirection.left) {
                    newWidth = Math.max(200, startWidth - deltaX);
                }

                // 应用新尺寸
                if (resizeDirection.right || resizeDirection.left) {
                    container.style.width = newWidth + 'px';
                    container.style.maxWidth = newWidth + 'px';
                }

                e.preventDefault();
            };

            const handleMouseUp = function() {
                isResizing = false;
                container.style.cursor = 'default';
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);

                // 触发自动保存
                scheduleAutoSave();
            };

            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }
    });

    // 防止点击容器时触发复制或其他默认行为
    container.addEventListener('click', function(e) {
        if (e.target !== container.querySelector('video')) {
            e.stopPropagation();
        }
    });
}

// ============ 文字选择工具栏功能 ============
let textToolbar = null;
let currentSelection = null;

function initTextSelectionToolbar() {
    // 创建工具栏
    textToolbar = document.createElement('div');
    textToolbar.id = 'text-toolbar';
    textToolbar.className = 'text-selection-toolbar';
    textToolbar.innerHTML = `
        <button class="toolbar-btn" data-action="bold" title="加粗">
            <strong>B</strong>
        </button>
        <div class="color-picker-container">
            <button class="toolbar-btn color-btn" title="文字颜色">
                <span class="color-icon">A</span>
            </button>
            <div class="color-palette">
                <div class="color-option" data-color="#000000" style="background: #000000;" title="黑色"></div>
                <div class="color-option" data-color="#dc3545" style="background: #dc3545;" title="红色"></div>
                <div class="color-option" data-color="#ff6b6b" style="background: #ff6b6b;" title="浅红"></div>
                <div class="color-option" data-color="#fd7e14" style="background: #fd7e14;" title="橙色"></div>
                <div class="color-option" data-color="#ffc107" style="background: #ffc107;" title="黄色"></div>
                <div class="color-option" data-color="#28a745" style="background: #28a745;" title="绿色"></div>
                <div class="color-option" data-color="#20c997" style="background: #20c997;" title="青色"></div>
                <div class="color-option" data-color="#17a2b8" style="background: #17a2b8;" title="蓝绿"></div>
                <div class="color-option" data-color="#007bff" style="background: #007bff;" title="蓝色"></div>
                <div class="color-option" data-color="#6610f2" style="background: #6610f2;" title="靛色"></div>
                <div class="color-option" data-color="#6f42c1" style="background: #6f42c1;" title="紫色"></div>
                <div class="color-option" data-color="#e83e8c" style="background: #e83e8c;" title="粉色"></div>
                <div class="color-option" data-color="#6c757d" style="background: #6c757d;" title="灰色"></div>
                <div class="color-option" data-color="transparent" style="background: white; border: 1px solid #ddd;" title="清除颜色">
                    <span style="color: #dc3545; font-weight: bold; line-height: 1;">×</span>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(textToolbar);

    // 监听文字选择事件
    document.addEventListener('mouseup', handleTextSelection);
    document.addEventListener('selectionchange', handleSelectionChange);

    // 添加工具栏按钮事件
    textToolbar.querySelector('[data-action="bold"]').addEventListener('click', function(e) {
        e.preventDefault();
        applyBold();
    });

    // 颜色选择器事件
    const colorBtn = textToolbar.querySelector('.color-btn');
    const colorPalette = textToolbar.querySelector('.color-palette');

    colorBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        colorPalette.classList.toggle('show');
    });

    // 颜色选项点击事件
    textToolbar.querySelectorAll('.color-option').forEach(option => {
        option.addEventListener('mousedown', function(e) {
            e.preventDefault();
            e.stopPropagation();
        });

        option.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const color = this.dataset.color;
            applyColor(color);
            colorPalette.classList.remove('show');
        });
    });

    // 点击其他地方关闭调色板（但不是工具栏本身）
    document.addEventListener('mousedown', function(e) {
        if (textToolbar && !textToolbar.contains(e.target)) {
            colorPalette.classList.remove('show');
        }
    });
}

function handleTextSelection(e) {
    // 如果点击在工具栏上，不处理
    if (textToolbar && (textToolbar.contains(e.target) || textToolbar === e.target)) {
        return;
    }

    // 如果点击在调色板上，不处理
    const colorPalette = textToolbar ? textToolbar.querySelector('.color-palette') : null;
    if (colorPalette && colorPalette.contains(e.target)) {
        return;
    }

    setTimeout(() => {
        const selection = window.getSelection();
        const selectedText = selection.toString().trim();

        if (selectedText.length > 0 && editor.contains(selection.anchorNode)) {
            showTextToolbar(selection);
            currentSelection = selection.getRangeAt(0).cloneRange();
        } else {
            hideTextToolbar();
        }
    }, 10);
}

function handleSelectionChange() {
    // 如果调色板正在显示，不隐藏工具栏
    const colorPalette = textToolbar ? textToolbar.querySelector('.color-palette') : null;
    if (colorPalette && colorPalette.classList.contains('show')) {
        return;
    }

    const selection = window.getSelection();
    if (selection.isCollapsed) {
        hideTextToolbar();
    }
}

function showTextToolbar(selection) {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    // 计算工具栏位置
    const toolbarHeight = 40;
    const toolbarWidth = 150;

    let top = rect.top + window.scrollY - toolbarHeight - 10;
    let left = rect.left + window.scrollX + (rect.width / 2) - (toolbarWidth / 2);

    // 确保工具栏不超出视口
    if (top < window.scrollY) {
        top = rect.bottom + window.scrollY + 10;
    }

    if (left < 0) {
        left = 10;
    } else if (left + toolbarWidth > window.innerWidth) {
        left = window.innerWidth - toolbarWidth - 10;
    }

    textToolbar.style.top = top + 'px';
    textToolbar.style.left = left + 'px';
    textToolbar.classList.add('show');
}

function hideTextToolbar() {
    if (textToolbar) {
        textToolbar.classList.remove('show');
        const colorPalette = textToolbar.querySelector('.color-palette');
        if (colorPalette) {
            colorPalette.classList.remove('show');
        }
    }
}

function applyBold() {
    if (!currentSelection) return;

    // 恢复选区
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(currentSelection);

    document.execCommand('bold', false, null);
    scheduleAutoSave();

    // 更新保存的选区
    setTimeout(() => {
        if (selection.rangeCount > 0) {
            currentSelection = selection.getRangeAt(0).cloneRange();
        }
    }, 10);
}

function applyColor(color) {
    if (!currentSelection) return;

    // 恢复选区
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(currentSelection);

    if (color === 'transparent') {
        // 清除颜色
        const selectedContent = currentSelection.extractContents();
        const span = document.createElement('span');
        span.style.color = '#000000';
        span.appendChild(selectedContent);
        currentSelection.insertNode(span);
    } else {
        document.execCommand('foreColor', false, color);
    }

    scheduleAutoSave();

    // 更新保存的选区
    setTimeout(() => {
        if (selection.rangeCount > 0) {
            currentSelection = selection.getRangeAt(0).cloneRange();
            // 重新选中文字以保持视觉反馈
            selection.removeAllRanges();
            selection.addRange(currentSelection);
        }
    }, 10);
}

// ============ 设置保存到服务器 ============
function getCurrentNoteName() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('note') || window.location.pathname.split('/').pop();
}

function loadSettings() {
    const noteName = getCurrentNoteName();

    fetch(`settings.php?note=${encodeURIComponent(noteName)}`)
        .then(response => response.json())
        .then(data => {
            if (data.success && data.settings) {
                applySettings(data.settings);
            }
        })
        .catch(error => {
            console.error('加载设置失败:', error);
        });
}

function saveSettings(settings) {
    const noteName = getCurrentNoteName();

    fetch(`settings.php?note=${encodeURIComponent(noteName)}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings)
    })
    .then(response => response.json())
    .then(data => {
        if (!data.success) {
            console.error('保存设置失败:', data.error);
        }
    })
    .catch(error => {
        console.error('保存设置请求失败:', error);
    });
}

function applySettings(settings) {
    if (!editor) return;

    if (settings.fontSize) {
        editor.style.fontSize = settings.fontSize + 'px';
    }

    if (settings.lineHeight) {
        editor.style.lineHeight = settings.lineHeight;
    }
}

function getCurrentSettings() {
    if (!editor) return {};

    const fontSize = parseInt(window.getComputedStyle(editor).fontSize);
    const lineHeight = parseFloat(window.getComputedStyle(editor).lineHeight) / fontSize;

    return {
        fontSize: fontSize,
        lineHeight: isNaN(lineHeight) ? 1.8 : parseFloat(lineHeight.toFixed(1))
    };
}

// ============ 分享功能 ============
function showShareModal() {
    document.getElementById('shareModal').classList.add('show');
    loadShareHistory();
}

function hideShareModal() {
    document.getElementById('shareModal').classList.remove('show');
}

// 生成分享链接
function createShare() {
    const permission = document.getElementById('sharePermission').value;
    const expiry = document.getElementById('shareExpiry').value;
    const noteName = getCurrentNoteName();

    const formData = new FormData();
    formData.append('action', 'create');
    formData.append('permission', permission);
    formData.append('expiry', expiry);

    fetch(`share.php?note=${encodeURIComponent(noteName)}`, {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            document.getElementById('shareLink').value = data.share_link;
            document.getElementById('shareResult').style.display = 'block';
            showNotification('分享链接已生成', 'success');
            loadShareHistory();
        } else {
            showNotification('生成失败: ' + data.error, 'error');
        }
    })
    .catch(error => {
        showNotification('生成失败: ' + error, 'error');
    });
}

// 复制分享链接
function copyShareLink() {
    const linkInput = document.getElementById('shareLink');
    linkInput.select();
    document.execCommand('copy');
    showNotification('链接已复制到剪贴板', 'success');
}

// 加载分享历史
function loadShareHistory() {
    const noteName = getCurrentNoteName();
    const listDiv = document.getElementById('shareHistoryList');

    listDiv.innerHTML = '<div class="loading">加载中...</div>';

    fetch(`share.php?note=${encodeURIComponent(noteName)}&action=list`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                if (data.shares.length === 0) {
                    listDiv.innerHTML = '<div class="empty">暂无分享记录</div>';
                } else {
                    listDiv.innerHTML = data.shares.map(share => `
                        <div class="share-item">
                            <div class="share-item-info">
                                <div class="share-item-permission">
                                    ${share.permission === 'read' ? '👁️ 只读' : '✏️ 可编辑'}
                                </div>
                                <div class="share-item-expiry">
                                    ${formatExpiry(share)}
                                </div>
                                <div class="share-item-link">
                                    <input type="text" value="${share.share_link}" readonly onclick="this.select()">
                                </div>
                            </div>
                            <div class="share-item-actions">
                                <button onclick="copyLink('${share.share_link}')" class="btn-sm btn-copy">复制</button>
                                <button onclick="deleteShare('${share.id}')" class="btn-sm btn-delete">删除</button>
                            </div>
                        </div>
                    `).join('');
                }
            } else {
                listDiv.innerHTML = '<div class="error">加载失败</div>';
            }
        })
        .catch(error => {
            listDiv.innerHTML = '<div class="error">加载失败</div>';
        });
}

// 格式化过期时间
function formatExpiry(share) {
    if (share.expires_at === 0) {
        return '🔓 永久有效';
    }

    const now = Math.floor(Date.now() / 1000);
    const remaining = share.expires_at - now;

    if (remaining < 0) {
        return '⏰ 已过期';
    }

    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);

    if (days > 0) {
        return `⏰ 剩余 ${days} 天`;
    } else if (hours > 0) {
        return `⏰ 剩余 ${hours} 小时`;
    } else {
        return `⏰ 即将过期`;
    }
}

// 复制链接
function copyLink(link) {
    const input = document.createElement('input');
    input.value = link;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    showNotification('链接已复制', 'success');
}

// 删除分享
function deleteShare(shareId) {
    if (!confirm('确定要删除这个分享吗？')) {
        return;
    }

    const noteName = getCurrentNoteName();
    const formData = new FormData();
    formData.append('action', 'delete');
    formData.append('share_id', shareId);

    fetch(`share.php?note=${encodeURIComponent(noteName)}`, {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('分享已删除', 'success');
            loadShareHistory();
        } else {
            showNotification('删除失败: ' + data.error, 'error');
        }
    })
    .catch(error => {
        showNotification('删除失败: ' + error, 'error');
    });
}

// 初始化分享按钮
document.addEventListener('DOMContentLoaded', function() {
    const shareBtn = document.getElementById('share-btn');
    if (shareBtn) {
        shareBtn.addEventListener('click', showShareModal);
    }

    // 点击模态框外部关闭
    const shareModal = document.getElementById('shareModal');
    if (shareModal) {
        shareModal.addEventListener('click', function(e) {
            if (e.target === shareModal) {
                hideShareModal();
            }
        });
    }

    // 如果是只读分享，禁用编辑功能
    if (window.isShareAccess && window.sharePermission === 'read') {
        const editor = document.getElementById('editor');
        if (editor) {
            editor.contentEditable = 'false';
            editor.style.cursor = 'default';
        }
    }

    // 如果是分享访问，定期验证分享链接是否仍然有效
    if (window.isShareAccess) {
        console.log('🔗 分享访问模式已启用，开始定期验证...');

        function validateShareStatus() {
            const noteName = getCurrentNoteName();
            console.log('🔍 验证分享状态:', noteName);

            fetch(`share.php?note=${noteName}&action=validate_session`)
                .then(response => response.json())
                .then(data => {
                    console.log('✅ 验证结果:', data);
                    if (!data.valid) {
                        // 分享已失效，跳转到过期页面
                        const reason = data.reason || '分享链接已失效';
                        console.log('❌ 分享已失效，跳转到过期页面:', reason);
                        window.location.href = 'expired.php?reason=' + encodeURIComponent(reason);
                    }
                })
                .catch(error => {
                    console.error('❌ 验证分享状态失败:', error);
                });
        }

        // 每1秒检查一次
        const validationInterval = setInterval(validateShareStatus, 1000);
        console.log('⏱️ 已设置每1秒验证一次，间隔ID:', validationInterval);

        // 页面获得焦点时也检查一次
        window.addEventListener('focus', () => {
            console.log('👁️ 页面获得焦点，立即验证分享状态');
            validateShareStatus();
        });

        // 立即执行一次验证
        validateShareStatus();
    } else {
        console.log('📝 非分享访问模式');
    }
});
