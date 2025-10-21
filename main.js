/**
 * 俄罗斯方块游戏主入口文件
 * Main entry point for the Tetris game application
 */

// 主应用类
class TetrisApp {
  constructor() {
    this.game = null;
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

      // 初始化游戏实例
      await this.initializeGame();

      // 绑定事件监听器
      this.bindEventListeners();

      this.isInitialized = true;
      console.log("俄罗斯方块游戏初始化完成！");
    } catch (error) {
      console.error("游戏初始化失败:", error);
      this.showError("游戏初始化失败，请刷新页面重试");
    }
  }

  /**
   * 设置游戏DOM元素
   */
  setupGameElements() {
    // 获取主要游戏元素
    this.elements = {
      gameCanvas: document.getElementById("game-canvas"),
      nextCanvas: document.getElementById("next-canvas"),
      scoreElement: document.getElementById("score"),
      levelElement: document.getElementById("level"),
      linesElement: document.getElementById("lines"),
      startBtn: document.getElementById("start-btn"),
      pauseBtn: document.getElementById("pause-btn"),
      resetBtn: document.getElementById("reset-btn"),
      gameOverlay: document.querySelector(".game-overlay"),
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

    console.log("游戏DOM元素设置完成");
  }

  /**
   * 初始化游戏实例
   */
  async initializeGame() {
    // 注意：这里暂时创建一个占位符游戏对象
    // 实际的Game类将在后续任务中实现
    this.game = {
      isRunning: false,
      isPaused: false,
      score: 0,
      level: 1,
      lines: 0,

      // 占位符方法
      start: () => {
        console.log("游戏开始 - 占位符方法");
        this.game.isRunning = true;
        this.updateUI();
      },

      pause: () => {
        console.log("游戏暂停 - 占位符方法");
        this.game.isPaused = !this.game.isPaused;
        this.updateUI();
      },

      reset: () => {
        console.log("游戏重置 - 占位符方法");
        this.game.isRunning = false;
        this.game.isPaused = false;
        this.game.score = 0;
        this.game.level = 1;
        this.game.lines = 0;
        this.updateUI();
      },
    };

    console.log("游戏实例创建完成（占位符版本）");
  }

  /**
   * 绑定事件监听器
   */
  bindEventListeners() {
    // 游戏控制按钮事件
    this.elements.startBtn.addEventListener("click", () => {
      this.handleStartGame();
    });

    this.elements.pauseBtn.addEventListener("click", () => {
      this.handlePauseGame();
    });

    this.elements.resetBtn.addEventListener("click", () => {
      this.handleResetGame();
    });

    // 键盘事件监听
    document.addEventListener("keydown", (event) => {
      this.handleKeyPress(event);
    });

    // 窗口大小变化事件
    window.addEventListener("resize", () => {
      this.handleResize();
    });

    // 页面可见性变化事件（自动暂停）
    document.addEventListener("visibilitychange", () => {
      if (
        document.hidden &&
        this.game &&
        this.game.isRunning &&
        !this.game.isPaused
      ) {
        this.handlePauseGame();
      }
    });

    console.log("事件监听器绑定完成");
  }

  /**
   * 处理开始游戏
   */
  handleStartGame() {
    if (!this.game) return;

    if (!this.game.isRunning) {
      this.game.start();
      this.elements.startBtn.textContent = "重新开始";
      this.elements.pauseBtn.disabled = false;
    } else {
      this.game.reset();
      this.game.start();
    }
  }

  /**
   * 处理暂停游戏
   */
  handlePauseGame() {
    if (!this.game || !this.game.isRunning) return;

    this.game.pause();
    this.elements.pauseBtn.textContent = this.game.isPaused ? "继续" : "暂停";
  }

  /**
   * 处理重置游戏
   */
  handleResetGame() {
    if (!this.game) return;

    this.game.reset();
    this.elements.startBtn.textContent = "开始游戏";
    this.elements.pauseBtn.textContent = "暂停";
    this.elements.pauseBtn.disabled = true;
  }

  /**
   * 处理键盘按键
   */
  handleKeyPress(event) {
    if (!this.game || !this.game.isRunning || this.game.isPaused) return;

    // 防止页面滚动等默认行为
    const gameKeys = ["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "];
    if (gameKeys.includes(event.key)) {
      event.preventDefault();
    }

    // 游戏控制键映射
    switch (event.key) {
      case "ArrowLeft":
        console.log("向左移动 - 占位符");
        break;
      case "ArrowRight":
        console.log("向右移动 - 占位符");
        break;
      case "ArrowDown":
        console.log("快速下降 - 占位符");
        break;
      case "ArrowUp":
        console.log("旋转方块 - 占位符");
        break;
      case " ": // 空格键
        console.log("暂停/继续 - 占位符");
        this.handlePauseGame();
        break;
    }
  }

  /**
   * 处理窗口大小变化
   */
  handleResize() {
    // 响应式布局调整
    console.log("窗口大小变化，调整游戏布局");
  }

  /**
   * 更新游戏UI显示
   */
  updateUI() {
    if (!this.game) return;

    // 更新分数显示
    if (this.elements.scoreElement) {
      this.elements.scoreElement.textContent = this.game.score.toLocaleString();
    }

    if (this.elements.levelElement) {
      this.elements.levelElement.textContent = this.game.level;
    }

    if (this.elements.linesElement) {
      this.elements.linesElement.textContent = this.game.lines;
    }

    // 更新游戏状态显示
    if (this.elements.gameOverlay) {
      if (!this.game.isRunning) {
        this.elements.gameOverlay.textContent = "点击开始游戏";
        this.elements.gameOverlay.classList.add("visible");
      } else if (this.game.isPaused) {
        this.elements.gameOverlay.textContent = "游戏暂停";
        this.elements.gameOverlay.classList.add("visible");
      } else {
        this.elements.gameOverlay.classList.remove("visible");
      }
    }
  }

  /**
   * 显示错误信息
   */
  showError(message) {
    console.error(message);
    if (this.elements.gameOverlay) {
      this.elements.gameOverlay.textContent = message;
      this.elements.gameOverlay.classList.add("visible");
    } else {
      alert(message);
    }
  }

  /**
   * 获取游戏实例
   */
  getGame() {
    return this.game;
  }

  /**
   * 检查是否已初始化
   */
  isReady() {
    return this.isInitialized;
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

// 导出全局访问接口
window.TetrisApp = TetrisApp;
window.getTetrisApp = () => tetrisApp;
