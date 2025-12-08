/**
 * RealViewGuide 导航模块
 * 封装所有功能，并使用 'rvg-' 前缀隔离命名空间。
 * 暴露两个全局函数：window.showRealViewGuideRoad1() 和 window.showRealViewGuideRoad2()
 */
(function() {
    // =========================================================================
    // 1. 内部数据 (Data)
    // =========================================================================
    
    const ROUTES_DATA = {
        road1: {
            name: '路线 1',
            images: ['./photos/road1/1.jpg', './photos/road1/2.jpg', './photos/road1/3.jpg', './photos/road1/4.jpg', './photos/road1/5.jpg', './photos/road1/6.jpg', './photos/road1/7.jpg', './photos/road1/8.jpg', './photos/road1/9.jpg']
        },
        road2: {
            name: '路线 2',
            images: ['./photos/road2/1.jpg', './photos/road2/2.jpg', './photos/road2/3.jpg', './photos/road2/4.jpg', './photos/road2/5.jpg', './photos/road2/6.jpg', './photos/road2/7.jpg', './photos/road2/8.jpg', './photos/road2/9.jpg']
        }
    };

    let currentRoute = null;
    let currentImageIndex = 0;
    let imagesPreloaded = {}; 

    // =========================================================================
    // 2. 样式 (CSS) - 移除调试样式，强化关键外观样式
    // =========================================================================

    const CSS_STYLES = `
        /* 全局/工具类 */
        .rvg-hidden { display: none !important; }
        .rvg-active { border-color: #4f46e5 !important; }
        
        /* 滚动条 */
        #rvg-sidebar::-webkit-scrollbar { width: 4px; }
        #rvg-sidebar::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 2px; }

        /* --- 侧边栏容器 (强化 z-index 和定位) --- */
        #rvg-sidebar {
            position: fixed;
            left: -320px;
            top: 0;
            bottom: 0;
            width: 300px; 
            background: #ffffff;
            border-right: 1px solid #e5e7eb; 
            display: flex;
            flex-direction: column;
            padding: 16px;
            overflow-y: auto;
            transition: left 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            z-index: 2000 !important; /* 强制高层级 */
            box-shadow: 4px 0 16px rgba(0, 0, 0, 0.06);
            visibility: hidden;
            pointer-events: none;
        }

        #rvg-sidebar.rvg-active {
            left: 0; 
            visibility: visible;
            pointer-events: auto;
        }
        
        /* 侧边栏内部样式 (强化字体颜色) */
        #rvg-sidebar-close-btn {
            position: absolute;
            top: 12px;
            right: 12px;
            width: 30px;
            height: 30px;
            background: #f3f4f6 !important;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #6b7280 !important;
        }

        #rvg-route-title {
            font-size: 18px;
            font-weight: 700;
            color: #111827 !important; /* 强化字体颜色 */
            margin-bottom: 20px;
            margin-top: 8px;
            text-align: center;
        }

        #rvg-thumbnail-list {
            flex: 1;
            overflow-y: auto;
            margin-bottom: 16px;
            padding-right: 4px;
        }

        .rvg-thumbnail {
            width: 100%;
            margin-bottom: 10px;
            border-radius: 8px;
            overflow: hidden;
            cursor: pointer;
            border: 2px solid transparent;
            transition: all 0.3s ease;
            background: #f9fafb;
            aspect-ratio: 16/9;
        }
        
        .rvg-thumbnail img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }

        #rvg-control-panel {
            border-top: 1px solid #e5e7eb;
            padding-top: 16px;
        }

        #rvg-prompt-text {
            font-size: 13px;
            color: #6b7280 !important; /* 强化字体颜色 */
            text-align: center;
            margin-bottom: 12px;
            min-height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .rvg-btn-container {
            display: flex;
            gap: 10px;
        }

        #rvg-prev-btn, #rvg-continue-btn {
            flex: 1;
            padding: 10px;
            font-size: 13px;
            font-weight: 600;
            border: none;
            border-radius: 50px;
            cursor: pointer;
            color: white !important; /* 强化字体颜色 */
        }

        #rvg-continue-btn {
            background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%) !important; /* 强化背景色 */
        }

        #rvg-prev-btn {
            background: #f3f4f6 !important; /* 强化背景色 */
            color: #374151 !important; /* 强化字体颜色 */
            border: 1px solid #d1d5db !important;
        }
        
        #rvg-prev-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }


        /* --- 主窗口容器 (强化尺寸和层级) --- */
        #rvg-modal-mask {
            position: fixed;
            top: 0;
            left: 0;
            width: 100% !important;
            height: 100% !important;
            background: rgba(0, 0, 0, 0.5); 
            display: none; 
            justify-content: center;
            align-items: center;
            z-index: 1500 !important; 
        }

        #rvg-wrapper {
            width: 900px !important; /* 强制宽度 */
            height: 600px !important; /* 强制高度 */
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            position: relative; 
            overflow: hidden; 
            display: flex !important; 
            flex-direction: column !important; 
        }
        
        #rvg-main-container {
            width: 100% !important;
            height: 100% !important;
            display: flex !important;
            flex-direction: column !important;
        }

        /* 总关闭按钮 */
        #rvg-close-btn {
            position: absolute;
            top: 10px;
            right: 10px;
            width: 32px;
            height: 32px;
            background: rgba(0,0,0,0.1) !important;
            color: #333 !important;
            border: none;
            border-radius: 50%;
            cursor: pointer;
            z-index: 2000;
            font-size: 20px;
            line-height: 32px;
            text-align: center;
            transition: background 0.2s;
        }
        #rvg-close-btn:hover {
            background: #ff4d4f !important;
            color: white !important;
        }

        /* 内容区 */
        #rvg-main-page {
            flex: 1 !important; 
            display: flex !important;
            justify-content: center;
            align-items: center;
            padding: 20px;
            background: linear-gradient(135deg, #f5f7ff 0%, #ffffff 100%);
            position: relative; 
        }
        
        /* 图片显示区域 */
        #rvg-image-display {
            display: none !important; 
            position: absolute !important;
            inset: 0 !important; 
            background: #ffffff; /* 恢复为白色或透明 */
            padding: 20px;
            justify-content: center;
            align-items: center;
            z-index: 50; 
            width: 100% !important; 
            height: 100% !important; 
        }

        #rvg-image-display.rvg-active { 
            display: flex !important; 
        }

        #rvg-image-display img {
            max-width: 100% !important; 
            max-height: 100% !important; 
            width: auto !important; 
            height: auto !important; 
            object-fit: contain;
            border-radius: 8px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
            animation: rvg-fadeIn 0.5s ease-in;
            border: none; /* 移除调试边框 */
        }

        @keyframes rvg-fadeIn {
            from { opacity: 0; transform: scale(0.98); }
            to { opacity: 1; transform: scale(1); }
        }
        
        /* 加载屏幕 (未改动) */
        #rvg-loading-screen {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 255, 255, 0.98);
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            z-index: 9999;
            border-radius: 12px;
            transition: opacity 0.5s ease-out;
            opacity: 1;
        }

        .rvg-loading-spinner {
            width: 40px;
            height: 40px;
            border: 3px solid #e5e7eb;
            border-top: 3px solid #4f46e5;
            border-radius: 50%;
            animation: rvg-spin 1s linear infinite;
            margin-bottom: 20px;
        }

        @keyframes rvg-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    `;

    // =========================================================================
    // 3. 结构 (HTML) - 无变化
    // =========================================================================

    const HTML_STRUCTURE = `
        <div id="rvg-sidebar">
            <button id="rvg-sidebar-close-btn">✕</button>
            <div id="rvg-route-title">路线导航</div>
            <div id="rvg-thumbnail-list"></div>
            <div id="rvg-control-panel">
                <div id="rvg-prompt-text"></div>
                <div class="rvg-btn-container">
                    <button id="rvg-prev-btn" disabled>上一步</button>
                    <button id="rvg-continue-btn">继续</button>
                </div>
            </div>
        </div>

        <div id="rvg-modal-mask">
            <div id="rvg-wrapper">
                <button id="rvg-close-btn" title="关闭窗口">✕</button>

                <div id="rvg-main-container">
                    <div id="rvg-loading-screen" class="rvg-hidden">
                        <div class="rvg-loading-spinner"></div>
                        <div class="rvg-loading-text">正在加载资源...</div>
                        <div class="rvg-loading-progress">0%</div>
                    </div>
        
                    <div id="rvg-main-page">
                        <div id="rvg-image-display">
                            <img id="rvg-current-image" src="" alt="导航图片">
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // =========================================================================
    // 4. 核心逻辑 (JS) - 无变化
    // =========================================================================

    const getEl = (id) => document.getElementById(id);

    function showLoadingScreen() {
        const loadingScreen = getEl('rvg-loading-screen');
        loadingScreen.classList.remove('rvg-hidden');
        loadingScreen.style.opacity = '1';
    }

    function hideLoadingScreen() {
        const loadingScreen = getEl('rvg-loading-screen');
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.classList.add('rvg-hidden');
        }, 500);
    }
    
    function preloadRouteImages(route) {
        const routeData = ROUTES_DATA[route];
        if (imagesPreloaded[route]) {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) => {
            const images = routeData.images;
            let loadedCount = 0;
            
            if (images.length === 0) {
                imagesPreloaded[route] = true;
                resolve();
                return;
            }

            const progressElement = document.querySelector('#rvg-loading-screen .rvg-loading-progress');
            progressElement.textContent = `开始加载... 0%`;

            images.forEach((imagePath) => {
                const img = new Image();
                img.onload = () => {
                    loadedCount++;
                    const progress = Math.round((loadedCount / images.length) * 100);
                    progressElement.textContent = `正在加载图片... ${progress}%`;
                    
                    if (loadedCount === images.length) {
                        imagesPreloaded[route] = true;
                        resolve();
                    }
                };
                img.onerror = () => {
                    loadedCount++;
                    if (loadedCount === images.length) {
                        imagesPreloaded[route] = true;
                        resolve();
                    }
                };
                img.src = imagePath;
            });
        });
    }

    function loadThumbnails() {
        if (!currentRoute) return;
        const routeData = ROUTES_DATA[currentRoute];
        const thumbnailList = getEl('rvg-thumbnail-list');
        if (!thumbnailList) return;
        
        thumbnailList.innerHTML = '';
        
        const thumbnail = document.createElement('div');
        thumbnail.className = 'rvg-thumbnail rvg-active';
        const imagePath = routeData.images[currentImageIndex];
        thumbnail.innerHTML = `<img src="${imagePath}" alt="当前图片">`;
        thumbnailList.appendChild(thumbnail);
    }

    function loadCurrentImage() {
        if (!currentRoute) return;
        const routeData = ROUTES_DATA[currentRoute];
        const imageCount = routeData.images.length;
        const isLastImage = currentImageIndex === imageCount - 1;
        const isFirstImage = currentImageIndex === 0;

        const imageEl = getEl('rvg-current-image');
        if (imageEl) {
            imageEl.src = routeData.images[currentImageIndex]; 
        } 
        
        loadThumbnails();

        const prevBtn = getEl('rvg-prev-btn');
        const promptText = getEl('rvg-prompt-text');
        const continueBtn = getEl('rvg-continue-btn');

        if (prevBtn) prevBtn.disabled = isFirstImage;

        if (isLastImage) {
            promptText.textContent = '您已到达目的地';
            continueBtn.textContent = '完成';
            continueBtn.onclick = returnToMain;
        } else {
            promptText.textContent = '到达此处后，请点击继续';
            continueBtn.textContent = '继续';
            continueBtn.onclick = nextImage;
        }
    }

    function nextImage() {
        if (!currentRoute) return;
        const routeData = ROUTES_DATA[currentRoute];
        if (currentImageIndex < routeData.images.length - 1) {
            currentImageIndex++;
            loadCurrentImage();
        }
    }

    function prevImage() {
        if (currentImageIndex > 0) {
            currentImageIndex--;
            loadCurrentImage();
        }
    }

    function returnToMain() {
        closeModule();
    }

    function loadRoute() {
        if (!currentRoute) return;
        const routeData = ROUTES_DATA[currentRoute];
        
        const imageDisplayEl = getEl('rvg-image-display');
        imageDisplayEl.classList.add('rvg-active'); 
        
        getEl('rvg-sidebar').classList.add('rvg-active');
        getEl('rvg-route-title').textContent = routeData.name;
        
        loadCurrentImage();
    }

    function startRoute(routeKey) {
        if (!ROUTES_DATA[routeKey]) {
            return;
        }

        currentRoute = routeKey;
        currentImageIndex = 0;
        
        const modalMask = getEl('rvg-modal-mask');
        if (modalMask) modalMask.style.display = 'flex';
        showLoadingScreen(); 

        preloadRouteImages(currentRoute)
            .then(() => {
                hideLoadingScreen();
                loadRoute(); 
            })
            .catch(error => {
                hideLoadingScreen();
                closeModule();
                alert(`路线 ${ROUTES_DATA[routeKey].name} 图片加载失败，请检查路径。`);
            });
    }

    function closeModule() {
        const modalMask = getEl('rvg-modal-mask');
        if (modalMask) modalMask.style.display = 'none';
        
        const sidebar = getEl('rvg-sidebar');
        if (sidebar) sidebar.classList.remove('rvg-active');
        
        const imageDisplay = getEl('rvg-image-display');
        if (imageDisplay) imageDisplay.classList.remove('rvg-active');
        
        currentRoute = null;
        currentImageIndex = 0;
    }

    function attachEventListeners() {
        const closeBtn = getEl('rvg-close-btn');
        if (closeBtn) closeBtn.addEventListener('click', closeModule);

        const sidebarCloseBtn = getEl('rvg-sidebar-close-btn');
        if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', returnToMain);
        
        const prevBtn = getEl('rvg-prev-btn');
        if (prevBtn) prevBtn.addEventListener('click', prevImage);
    }

    function initialize() {
        // 注入 CSS 样式
        const style = document.createElement('style');
        style.type = 'text/css';
        style.innerHTML = CSS_STYLES;
        document.head.appendChild(style);

        // 注入 HTML 结构
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = HTML_STRUCTURE.trim();
        while (tempDiv.firstChild) {
            document.body.appendChild(tempDiv.firstChild);
        }

        attachEventListeners();
    }

    // =========================================================================
    // 5. 暴露公共 API 到 window
    // =========================================================================

    window.showRealViewGuideRoad1 = function() {
        startRoute('road1');
    };

    window.showRealViewGuideRoad2 = function() {
        startRoute('road2');
    };
    
    window.hideRealViewGuide = closeModule;


    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

})();