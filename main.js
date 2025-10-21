/**
 * 俄罗斯方块游戏主入口文件
 * Main entry point for the Tetris game application
 */

import { TetrisEngine } from "./src/tetris-engine.js";

// 主应用类
class TetrisApp {
  constructor() {
    this.tetrisEngine = null;
    this.isInitialized = false;
    this.initializeApp();
  }

  /**
   * 初始化应用程序
   */
  async initializeApp() {
    try {
      console.log("正在初始化俄罗斯方块游戏...");

      // 等待DOM加载完成
      if (document.readyState === "loading") {
        await new Promise((resolve) => {
          document.addEventListener("DOMContentLoaded", resolve);
        });
      }

      // 获取游戏容器元素
      this.setupGameElements();

      // 初始化游戏引擎
      await this.initializeGameEngine();

      // 绑定事件监听器
      this.bindEventListeners();

      this.isInitialized = true;
      console.log("俄罗斯方块游戏初始化完成！");

      // 显示游戏就绪状态
      this.showGameReady();
    } catch (error) {
      console.error("游戏初始化失败:", error);
      this.showError("游戏初始化失败，请刷新页面重试: " + error.message);
    }
  }

  /**
   * 设置游戏DOM元素
   */
  setupGameElements() {
    // 获取主要游戏元素（适配现有HTML结构）
    this.elements = {
      gameCanvas:
        document.getElementById("game-canvas") ||
        document.getElementById("gameCanvas"),
      nextCanvas:
        document.getElementById("next-canvas") ||
        document.getElementById("nextCanvas"),
      scoreElement: document.getElementById("score"),
      levelElement: document.getElementById("level"),
      linesElement: document.getElementById("lines"),
      startBtn:
        document.getElementById("start-btn") ||
        document.getElementById("startBtn"),
      pauseBtn:
        document.getElementById("pause-btn") ||
        document.getElementById("pauseBtn"),
      resetBtn:
        document.getElementById("restart-btn") ||
        document.getElementById("resetBtn"),
      gameOverlay: document.querySelector(".game-overlay"),
      errorElement: document.getElementById("errorMessage"),
      loadingElement: document.getElementById("loading"),
      welcomeElement: document.getElementById("welcome"),
    };

    // 验证必要元素是否存在
    const requiredElements = [
      "gameCanvas",
      "nextCanvas",
      "startBtn",
      "pauseBtn",
      "resetBtn",
    ];

    for (const elementName of requiredElements) {
      if (!this.elements[elementName]) {
        throw new Error(`找不到必要的游戏元素: ${elementName}`);
      }
    }

    // 设置画布尺寸
    this.setupCanvasSize();

    console.log("游戏DOM元素设置完成");
  }

  /**
   * 设置画布尺寸
   */
  setupCanvasSize() {
    const { gameCanvas, nextCanvas } = this.elements;

    // 获取计算后的样式尺寸
    const gameCanvasRect = gameCanvas.getBoundingClientRect();
    const nextCanvasRect = nextCanvas.getBoundingClientRect();

    // 设置实际像素尺寸
    gameCanvas.width = gameCanvasRect.width * window.devicePixelRatio;
    gameCanvas.height = gameCanvasRect.height * window.devicePixelRatio;
    nextCanvas.width = nextCanvasRect.width * window.devicePixelRatio;
    nextCanvas.height = nextCanvasRect.height * window.devicePixelRatio;

    // 缩放上下文以适应设备像素比
    const gameCtx = gameCanvas.getContext("2d");
    const nextCtx = nextCanvas.getContext("2d");

    gameCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
    nextCtx.scale(window.devicePixelRatio, window.devicePixelRatio);

    console.log("画布尺寸设置完成:", {
      game: { width: gameCanvas.width, height: gameCanvas.height },
      next: { width: nextCanvas.width, height: nextCanvas.height },
      pixelRatio: window.devicePixelRatio,
    });
  }

  /**
   * 初始化游戏引擎
   */
  async initializeGameEngine() {
    try {
      // 创建游戏引擎实例
      this.tetrisEngine = new TetrisEngine(
        this.elements.gameCanvas,
        this.elements.nextCanvas,
        this.elements
      );

      // 初始化游戏引擎
      await this.tetrisEngine.initialize();

      console.log("游戏引擎初始化完成");
    } catch (error) {
      console.error("游戏引擎初始化失败:", error);
      throw error;
    }
  }

  /**
   * 绑定事件监听器
   */
  bindEventListeners() {
    // 窗口大小变化事件
    window.addEventListener("resize", () => {
      this.handleResize();
    });

    // 全局错误处理
    window.addEventListener("error", (event) => {
      this.handleGlobalError(event);
    });

    window.addEventListener("unhandledrejection", (event) => {
      this.handleUnhandledRejection(event);
    });

    // 键盘快捷键
    document.addEventListener("keydown", (event) => {
      this.handleGlobalKeydown(event);
    });

    console.log("应用级事件监听器绑定完成");
  }

  /**
   * 处理窗口大小变化
   */
  handleResize() {
    if (this.tetrisEngine) {
      // 重新设置画布尺寸
      this.setupCanvasSize();
      console.log("窗口大小变化，画布尺寸已调整");
    }
  }

  /**
   * 处理全局错误
   * @param {ErrorEvent} event - 错误事件
   */
  handleGlobalError(event) {
    console.error("全局错误:", event.error);
    this.showError("发生意外错误: " + event.error.message);
  }

  /**
   * 处理未捕获的Promise拒绝
   * @param {PromiseRejectionEvent} event - Promise拒绝事件
   */
  handleUnhandledRejection(event) {
    console.error("未处理的Promise拒绝:", event.reason);
    this.showError("操作失败: " + (event.reason.message || event.reason));
  }

  /**
   * 处理全局键盘事件
   * @param {KeyboardEvent} event - 键盘事件
   */
  handleGlobalKeydown(event) {
    // 开发者快捷键
    if (event.ctrlKey || event.metaKey) {
      switch (event.key) {
        case "p":
          // Ctrl/Cmd + P: 显示性能统计
          if (this.tetrisEngine) {
            event.preventDefault();
            this.togglePerformanceStats();
          }
          break;

        case "d":
          // Ctrl/Cmd + D: 开发者模式
          if (this.tetrisEngine) {
            event.preventDefault();
            this.toggleDeveloperMode();
          }
          break;
      }
    }

    // 游戏快捷键
    switch (event.key) {
      case "F1":
        event.preventDefault();
        this.showHelp();
        break;

      case "F5":
        // 阻止默认刷新，提供游戏重启
        if (this.tetrisEngine) {
          event.preventDefault();
          this.tetrisEngine.startNewGame();
        }
        break;
    }
  }

  /**
   * 切换性能统计显示
   */
  togglePerformanceStats() {
    if (this.tetrisEngine) {
      const currentConfig = this.tetrisEngine.config;
      this.tetrisEngine.setConfig({
        showPerformanceStats: !currentConfig.showPerformanceStats,
      });

      console.log(
        "性能统计显示:",
        this.tetrisEngine.config.showPerformanceStats ? "开启" : "关闭"
      );
    }
  }

  /**
   * 切换开发者模式
   */
  toggleDeveloperMode() {
    if (this.tetrisEngine) {
      // 获取性能统计并输出到控制台
      const stats = this.tetrisEngine.getPerformanceStats();
      console.log("🔧 开发者信息:", stats);

      // 显示在页面上
      const devInfo = document.getElementById("devInfo");
      if (devInfo) {
        devInfo.innerHTML = `
          <h4>开发者信息</h4>
          <p>FPS: ${stats.engine.fps}</p>
          <p>平均帧时间: ${stats.engine.avgFrameTime.toFixed(2)}ms</p>
          <p>最大帧时间: ${stats.engine.maxFrameTime.toFixed(2)}ms</p>
        `;
        devInfo.style.display =
          devInfo.style.display === "none" ? "block" : "none";
      }
    }
  }

  /**
   * 显示帮助信息
   */
  showHelp() {
    const helpContent = `
🎮 俄罗斯方块 - 游戏帮助

🎯 游戏目标：
- 将下落的方块排列成完整的水平线
- 完整的行会被消除并获得分数
- 避免方块堆积到顶部

⌨️ 键盘控制：
- A/D 或 ←/→：左右移动
- S 或 ↓：软降落
- W 或 ↑：旋转方块
- 空格：硬降落
- P：暂停/继续
- R：重新开始

🎮 手柄控制：
- 方向键：移动和旋转
- A按钮：旋转
- B按钮：硬降落

📱 触摸控制：
- 左右滑动：移动
- 向下滑动：软降落
- 点击：旋转

🔧 快捷键：
- F1：显示帮助
- F5：重新开始
- Ctrl/Cmd + P：性能统计
- Ctrl/Cmd + D：开发者信息
    `;

    alert(helpContent);
  }

  /**
   * 显示游戏就绪状态
   */
  showGameReady() {
    console.log("🎮 游戏就绪，可以开始游戏！");

    // 隐藏加载提示
    if (this.elements.loadingElement) {
      this.elements.loadingElement.style.display = "none";
    }

    // 显示欢迎消息
    if (this.elements.welcomeElement) {
      this.elements.welcomeElement.textContent =
        '欢迎来到俄罗斯方块！点击"开始游戏"开始您的游戏之旅。';
      this.elements.welcomeElement.style.display = "block";

      // 3秒后自动隐藏欢迎消息
      setTimeout(() => {
        this.elements.welcomeElement.style.display = "none";
      }, 3000);
    }

    // 显示游戏覆盖层提示
    if (this.elements.gameOverlay) {
      this.elements.gameOverlay.textContent = "点击开始游戏";
      this.elements.gameOverlay.classList.add("visible");
    }
  }

  /**
   * 显示错误信息
   * @param {string} message - 错误信息
   */
  showError(message) {
    console.error("🚨 应用错误:", message);

    if (this.elements.errorElement) {
      this.elements.errorElement.innerHTML = `
        <div class="error-content">
          <h3>❌ 错误</h3>
          <p>${message}</p>
          <button onclick="location.reload()">刷新页面</button>
        </div>
      `;
      this.elements.errorElement.style.display = "block";
    } else {
      alert("错误: " + message);
    }
  }

  /**
   * 获取游戏引擎实例
   * @returns {TetrisEngine} 游戏引擎实例
   */
  getTetrisEngine() {
    return this.tetrisEngine;
  }

  /**
   * 获取游戏状态
   * @returns {Object} 游戏状态信息
   */
  getGameState() {
    return this.tetrisEngine ? this.tetrisEngine.getGameState() : null;
  }

  /**
   * 检查是否已初始化
   * @returns {boolean} 是否已初始化
   */
  isReady() {
    return this.isInitialized && this.tetrisEngine;
  }

  /**
   * 销毁应用
   */
  destroy() {
    console.log("🗑️ 销毁应用...");

    if (this.tetrisEngine) {
      this.tetrisEngine.destroy();
      this.tetrisEngine = null;
    }

    this.isInitialized = false;

    console.log("✅ 应用销毁完成");
  }
}

// 全局应用实例
let tetrisApp = null;

// 应用启动函数
function startTetrisApp() {
  if (!tetrisApp) {
    tetrisApp = new TetrisApp();
  }
  return tetrisApp;
}

// 页面加载完成后自动启动应用
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startTetrisApp);
} else {
  startTetrisApp();
}

// 页面卸载时清理资源
window.addEventListener("beforeunload", () => {
  if (tetrisApp) {
    tetrisApp.destroy();
  }
});

// 导出全局访问接口
window.TetrisApp = TetrisApp;
window.getTetrisApp = () => tetrisApp;
window.getTetrisEngine = () => (tetrisApp ? tetrisApp.getTetrisEngine() : null);
