/**
 * 俄罗斯方块 - 主游戏引擎
 * 整合所有组件，管理游戏循环和状态
 */

import { GameState } from "./models/game-state.js";
import { Renderer } from "./services/renderer.js";
import { InputHandler } from "./services/input-handler.js";
import { StorageService } from "./services/storage-service.js";
import { SoundService } from "./services/sound-service.js";
import { GAME_STATES, SOUND_EVENTS } from "./utils/constants.js";

export class TetrisEngine {
  /**
   * 创建游戏引擎实例
   * @param {HTMLCanvasElement} gameCanvas - 主游戏画布
   * @param {HTMLCanvasElement} nextCanvas - 下一个方块预览画布
   * @param {Object} uiElements - UI元素引用
   */
  constructor(gameCanvas, nextCanvas, uiElements = {}) {
    // 画布引用
    this.gameCanvas = gameCanvas;
    this.nextCanvas = nextCanvas;
    this.uiElements = uiElements;

    // 核心组件
    this.gameState = new GameState();
    this.renderer = new Renderer(gameCanvas, nextCanvas);
    this.inputHandler = new InputHandler();
    this.storageService = new StorageService();
    this.soundService = new SoundService();

    // 游戏循环控制
    this.isRunning = false;
    this.animationFrameId = null;
    this.lastTimestamp = 0;
    this.targetFPS = 60;
    this.frameInterval = 1000 / this.targetFPS;

    // 性能监控
    this.performanceStats = {
      fps: 0,
      frameCount: 0,
      lastFpsUpdate: 0,
      avgFrameTime: 0,
      maxFrameTime: 0,
    };

    // 游戏配置
    this.config = {
      autoSave: true,
      autoSaveInterval: 30000, // 30秒
      showPerformanceStats: false,
      enableEffects: true,
      enableSound: true,
    };

    // 自动保存定时器
    this.autoSaveTimer = null;
    this.lastAutoSave = 0;

    this.initialize();
  }

  /**
   * 初始化游戏引擎
   */
  async initialize() {
    try {
      console.log("🎮 初始化游戏引擎...");

      // 初始化服务组件
      await this.initializeServices();

      // 设置事件监听
      this.setupEventListeners();

      // 加载游戏配置和数据
      await this.loadGameData();

      // 绑定UI事件
      this.bindUIEvents();

      // 初始化音频（需要用户交互）
      this.setupAudioInitialization();

      console.log("✅ 游戏引擎初始化完成");
    } catch (error) {
      console.error("❌ 游戏引擎初始化失败:", error);
      throw error;
    }
  }

  /**
   * 初始化服务组件
   */
  async initializeServices() {
    // 初始化存储服务
    await this.storageService.initialize();

    // 初始化音效服务
    await this.soundService.initialize();

    console.log("📦 服务组件初始化完成");
  }

  /**
   * 设置事件监听器
   */
  setupEventListeners() {
    // 清理现有的事件监听器，防止重复绑定
    if (this.inputHandler) {
      this.inputHandler.removeAllListeners("gameAction");
    }
    if (this.gameState) {
      this.gameState.removeAllListeners();
    }

    // 游戏状态事件
    this.gameState.on("gameStarted", () => {
      this.onGameStarted();
    });

    this.gameState.on("gamePaused", () => {
      this.onGamePaused();
    });

    this.gameState.on("gameResumed", () => {
      this.onGameResumed();
    });

    this.gameState.on("gameEnded", (data) => {
      this.onGameEnded(data);
    });

    this.gameState.on("levelUp", (data) => {
      this.onLevelUp(data);
    });

    this.gameState.on("linesCleared", (data) => {
      this.onLinesCleared(data);
    });

    this.gameState.on("pieceLocked", (piece) => {
      this.onPieceLocked(piece);
    });

    this.gameState.on("newPieceSpawned", (piece) => {
      this.onNewPieceSpawned(piece);
    });

    // 输入事件
    this.inputHandler.on("gameAction", (action) => {
      this.handleGameAction(action);
    });

    // 页面可见性变化
    document.addEventListener("visibilitychange", () => {
      this.handleVisibilityChange();
    });
  }

  /**
   * 加载游戏数据
   */
  async loadGameData() {
    try {
      // 加载游戏设置
      const settings = await this.storageService.loadSettings();
      this.applySettings(settings);

      // 加载统计数据
      const statistics = await this.storageService.loadStatistics();
      this.gameState.statistics = {
        ...this.gameState.statistics,
        ...statistics,
      };

      console.log("💾 游戏数据加载完成");
    } catch (error) {
      console.warn("⚠️ 游戏数据加载失败，使用默认设置:", error);
    }
  }

  /**
   * 应用游戏设置
   * @param {Object} settings - 游戏设置
   */
  applySettings(settings) {
    // 音效设置
    if (settings.soundEnabled !== undefined) {
      this.soundService.setSoundEnabled(settings.soundEnabled);
    }
    if (settings.musicEnabled !== undefined) {
      this.soundService.setMusicEnabled(settings.musicEnabled);
    }
    if (settings.volume !== undefined) {
      this.soundService.setMasterVolume(settings.volume);
    }

    // 渲染设置
    if (settings.graphics) {
      this.renderer.setConfig({
        showGrid: settings.graphics.showGrid,
        showGhost: settings.graphics.showGhost,
      });
    }

    // 输入设置
    if (settings.gameplay) {
      this.inputHandler.setRepeatConfig({
        initialDelay: settings.gameplay.autoRepeatDelay,
        repeatRate: settings.gameplay.autoRepeatRate,
      });
    }
  }

  /**
   * 绑定UI事件
   */
  bindUIEvents() {
    // 开始按钮
    if (this.uiElements.startBtn) {
      // 移除现有的事件监听器避免重复绑定
      this.uiElements.startBtn.replaceWith(
        this.uiElements.startBtn.cloneNode(true)
      );
      this.uiElements.startBtn =
        document.getElementById("start-btn") ||
        document.getElementById("startBtn");

      this.uiElements.startBtn.addEventListener("click", () => {
        this.startNewGame();
      });
    }

    // 暂停按钮
    if (this.uiElements.pauseBtn) {
      // 移除现有的事件监听器避免重复绑定
      this.uiElements.pauseBtn.replaceWith(
        this.uiElements.pauseBtn.cloneNode(true)
      );
      this.uiElements.pauseBtn =
        document.getElementById("pause-btn") ||
        document.getElementById("pauseBtn");

      this.uiElements.pauseBtn.addEventListener("click", () => {
        this.togglePause();
      });
    }
  }

  /**
   * 设置音频初始化（需要用户交互）
   */
  setupAudioInitialization() {
    const initAudio = async () => {
      await this.soundService.initializeAudioContext();
      document.removeEventListener("click", initAudio);
      document.removeEventListener("keydown", initAudio);
      document.removeEventListener("touchstart", initAudio);
    };

    document.addEventListener("click", initAudio, { once: true });
    document.addEventListener("keydown", initAudio, { once: true });
    document.addEventListener("touchstart", initAudio, { once: true });
  }

  /**
   * 开始新游戏
   */
  startNewGame() {
    console.log("🚀 开始新游戏");

    this.gameState.startNewGame();
    this.startGameLoop();
    this.startAutoSave();

    // 播放背景音乐 (程序化生成)
    if (this.config.enableSound) {
      // 停止任何现有音乐（处理从暂停直接重新开始的情况），然后重新启动程序化音乐
      try {
        this.soundService.stopMusic();
      } catch (e) {
        // defensive
      }
      this.soundService.playGeneratedMusic().catch((error) => {
        console.warn("背景音乐播放失败:", error);
      });
    }

    this.updateUI();
  }

  /**
   * 切换暂停状态
   */
  togglePause() {
    if (this.gameState.state === GAME_STATES.PLAYING) {
      this.pauseGame();
    } else if (this.gameState.state === GAME_STATES.PAUSED) {
      this.resumeGame();
    }
  }

  /**
   * 暂停游戏
   */
  pauseGame() {
    console.log("⏸️ 暂停游戏");

    this.gameState.pauseGame();
    this.soundService.playSound(SOUND_EVENTS.PAUSE);
    this.soundService.pauseMusic();

    this.updateUI();
  }

  /**
   * 恢复游戏
   */
  resumeGame() {
    console.log("▶️ 恢复游戏");

    this.gameState.resumeGame();
    this.soundService.resumeMusic();

    this.updateUI();
  }

  /**
   * 重置游戏
   */
  resetGame() {
    console.log("🔄 重置游戏");

    this.stopGameLoop();
    this.stopAutoSave();
    this.gameState.initialize();
    this.soundService.stopMusic();

    this.updateUI();
  }

  /**
   * 处理游戏动作
   * @param {string} action - 游戏动作
   */
  handleGameAction(action) {
    console.log(
      `🎮 处理游戏动作: ${action}, 游戏状态: ${this.gameState.state}`
    );

    if (this.gameState.state !== GAME_STATES.PLAYING) {
      // 处理非游戏状态下的动作
      switch (action) {
        case "pause":
          if (this.gameState.state === GAME_STATES.PAUSED) {
            this.resumeGame();
          }
          break;
        case "hardDrop":
          // 空格键在暂停状态下用于恢复游戏
          if (this.gameState.state === GAME_STATES.PAUSED) {
            this.resumeGame();
          } else if (this.gameState.state === GAME_STATES.MENU) {
            this.startNewGame();
          }
          break;
        case "restart":
          this.startNewGame();
          break;
      }
      return;
    }

    // 处理游戏中的动作
    let actionExecuted = false;

    switch (action) {
      case "moveLeft":
        actionExecuted = this.gameState.moveCurrentPieceLeft();
        if (actionExecuted && this.config.enableSound) {
          this.soundService.playSound(SOUND_EVENTS.MOVE);
        }
        break;

      case "moveRight":
        actionExecuted = this.gameState.moveCurrentPieceRight();
        if (actionExecuted && this.config.enableSound) {
          this.soundService.playSound(SOUND_EVENTS.MOVE);
        }
        break;

      case "softDrop":
        actionExecuted = this.gameState.moveCurrentPieceDown();
        if (actionExecuted && this.config.enableSound) {
          this.soundService.playSound(SOUND_EVENTS.DROP);
        }
        break;

      case "hardDrop":
        const dropDistance = this.gameState.hardDropCurrentPiece();
        if (dropDistance > 0 && this.config.enableSound) {
          this.soundService.playSound(SOUND_EVENTS.DROP);
        }
        actionExecuted = dropDistance > 0;
        break;

      case "rotate":
        actionExecuted = this.gameState.rotateCurrentPiece(true);
        if (actionExecuted && this.config.enableSound) {
          this.soundService.playSound(SOUND_EVENTS.ROTATE);
        }
        break;

      case "rotateCounterclockwise":
        actionExecuted = this.gameState.rotateCurrentPiece(false);
        if (actionExecuted && this.config.enableSound) {
          this.soundService.playSound(SOUND_EVENTS.ROTATE);
        }
        break;

      case "hold":
        actionExecuted = this.gameState.holdCurrentPiece();
        break;

      case "pause":
        this.pauseGame();
        actionExecuted = true;
        break;

      case "restart":
        this.startNewGame();
        actionExecuted = true;
        break;
    }

    if (actionExecuted) {
      this.updateUI();
    }
  }

  /**
   * 开始游戏循环
   */
  startGameLoop() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.lastTimestamp = performance.now();
    console.log("[DEBUG] Starting game loop at timestamp:", this.lastTimestamp);
    this.gameLoop();

    console.log("🔄 游戏循环已启动");
  }

  /**
   * 停止游戏循环
   */
  stopGameLoop() {
    this.isRunning = false;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    console.log("⏹️ 游戏循环已停止");
  }

  /**
   * 游戏循环
   * @param {number} timestamp - 当前时间戳
   */
  gameLoop(timestamp = performance.now()) {
    if (!this.isRunning) return;

    const deltaTime = timestamp - this.lastTimestamp;

    // 帧率控制 - 使用更精确的时间控制
    if (deltaTime >= this.frameInterval) {
      const frameStart = performance.now();

      // 计算实际的deltaTime（避免累积误差）
      const actualDeltaTime = Math.min(deltaTime, this.frameInterval * 3); // 限制最大跳跃

      // 更新游戏状态 - 传递实际时间戳而不是deltaTime
      this.update(timestamp);

      // 渲染游戏
      this.render();

      // 更新性能统计
      this.updatePerformanceStats(frameStart, timestamp);

      this.lastTimestamp = timestamp - (deltaTime % this.frameInterval);
    }

    // 请求下一帧
    this.animationFrameId = requestAnimationFrame((ts) => this.gameLoop(ts));
  }

  /**
   * 更新游戏状态
   * @param {number} deltaTime - 时间差
   */
  update(deltaTime) {
    // 只在游戏进行中更新状态
    if (this.gameState.state !== GAME_STATES.PLAYING) {
      console.log(
        "[DEBUG] TetrisEngine update skipped. Game state:",
        this.gameState.state
      );
      return;
    }

    console.log(
      "[DEBUG] TetrisEngine update running. Game state:",
      this.gameState.state
    );
    // 更新游戏状态 - 使用performance.now()保持时间一致性
    this.gameState.update(performance.now());

    // 更新输入处理器（游戏手柄支持）
    this.inputHandler.updateGamepad();

    // 更新UI
    this.updateUI();
  }
  /**
   * 更新游戏状态
   * @param {number} currentTime - 当前时间
   */
  update(currentTime) {
    // 更新游戏状态
    this.gameState.update(currentTime);

    // 更新输入处理器（游戏手柄支持）
    this.inputHandler.updateGamepad();

    // 检查自动保存
    if (
      this.config.autoSave &&
      currentTime - this.lastAutoSave > this.config.autoSaveInterval
    ) {
      this.autoSave();
      this.lastAutoSave = currentTime;
    }
  }

  /**
   * 渲染游戏
   */
  render() {
    this.renderer.render(this.gameState);

    // 渲染性能统计（如果启用）
    if (this.config.showPerformanceStats) {
      this.renderPerformanceStats();
    }
  }

  /**
   * 更新性能统计
   * @param {number} frameStart - 帧开始时间
   * @param {number} timestamp - 当前时间戳
   */
  updatePerformanceStats(frameStart, timestamp) {
    const frameTime = performance.now() - frameStart;

    this.performanceStats.frameCount++;

    // 使用指数移动平均计算平均帧时间
    const alpha = 0.1;
    this.performanceStats.avgFrameTime =
      this.performanceStats.avgFrameTime * (1 - alpha) + frameTime * alpha;

    this.performanceStats.maxFrameTime = Math.max(
      this.performanceStats.maxFrameTime,
      frameTime
    );

    // 每秒重置最大帧时间和更新FPS
    if (timestamp - this.performanceStats.lastFpsUpdate >= 1000) {
      this.performanceStats.fps = this.performanceStats.frameCount;
      this.performanceStats.frameCount = 0;
      this.performanceStats.lastFpsUpdate = timestamp;

      // 每秒重置最大帧时间
      this.performanceStats.maxFrameTime = 0;

      // 性能警告
      if (this.performanceStats.fps < 30) {
        console.warn(
          "⚠️ 性能警告: FPS过低 (" + this.performanceStats.fps + ")"
        );
      }

      if (this.performanceStats.avgFrameTime > 33) {
        console.warn(
          "⚠️ 性能警告: 平均帧时间过长 (" +
            this.performanceStats.avgFrameTime.toFixed(2) +
            "ms)"
        );
      }
    }
  }

  /**
   * 渲染性能统计
   */
  renderPerformanceStats() {
    const stats = this.performanceStats;
    const ctx = this.gameCanvas.getContext("2d");

    ctx.save();

    // 背景
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(10, 10, 200, 120);

    // 文本样式
    ctx.fillStyle = "#00FF00";
    ctx.font = "12px monospace";
    ctx.textAlign = "left";

    // 性能数据
    ctx.fillText(`FPS: ${stats.fps}`, 15, 30);
    ctx.fillText(`Frame: ${stats.avgFrameTime.toFixed(2)}ms`, 15, 45);
    ctx.fillText(`Max: ${stats.maxFrameTime.toFixed(2)}ms`, 15, 60);

    // 渲染器统计
    const renderStats = this.renderer.getStats();
    if (renderStats.renderTime !== undefined) {
      ctx.fillText(`Render: ${renderStats.renderTime.toFixed(2)}ms`, 15, 75);
    }

    // 内存使用（如果支持）
    if (performance.memory) {
      const memMB = (performance.memory.usedJSHeapSize / 1048576).toFixed(1);
      ctx.fillText(`Memory: ${memMB}MB`, 15, 90);
    }

    // 游戏状态
    ctx.fillText(`State: ${this.gameState.state}`, 15, 105);

    // FPS颜色警告
    ctx.fillStyle = "#00FF00";
    if (stats.fps < 30) {
      ctx.fillStyle = "#FF0000";
    } else if (stats.fps < 50) {
      ctx.fillStyle = "#FFAA00";
    }
    ctx.fillText(`${stats.fps}`, 50, 30);

    ctx.restore();
  }

  /**
   * 启动自动保存
   */
  startAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
    }

    this.autoSaveTimer = setInterval(() => {
      this.autoSave();
    }, this.config.autoSaveInterval);
  }

  /**
   * 停止自动保存
   */
  stopAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  /**
   * 自动保存游戏数据
   */
  async autoSave() {
    try {
      await this.storageService.saveGameState(this.gameState);
      await this.storageService.saveStatistics(this.gameState.getStatistics());
    } catch (error) {
      console.warn("自动保存失败:", error);
    }
  }

  /**
   * 更新UI显示
   */
  updateUI() {
    const gameInfo = this.gameState.getGameInfo();

    // 更新分数显示
    if (this.uiElements.scoreElement) {
      this.uiElements.scoreElement.textContent =
        gameInfo.score.toLocaleString();
    }

    if (this.uiElements.levelElement) {
      this.uiElements.levelElement.textContent = gameInfo.level;
    }

    if (this.uiElements.linesElement) {
      this.uiElements.linesElement.textContent = gameInfo.lines;
    }

    // 更新游戏覆盖层状态
    this.updateGameOverlay();

    // 更新按钮状态
    this.updateButtonStates();
  }

  /**
   * 更新游戏覆盖层显示
   */
  updateGameOverlay() {
    const state = this.gameState.state;
    const gameOverlay = this.uiElements.gameOverlay;

    if (!gameOverlay) return;

    switch (state) {
      case GAME_STATES.MENU:
        gameOverlay.textContent = "点击开始游戏";
        gameOverlay.classList.add("visible");
        break;

      case GAME_STATES.PLAYING:
        gameOverlay.classList.remove("visible");
        break;

      case GAME_STATES.PAUSED:
        gameOverlay.textContent = "游戏暂停";
        gameOverlay.classList.add("visible");
        break;

      case GAME_STATES.GAME_OVER:
        gameOverlay.textContent = "游戏结束";
        gameOverlay.classList.add("visible");
        break;

      default:
        gameOverlay.classList.remove("visible");
        break;
    }
  }

  /**
   * 更新按钮状态
   */
  updateButtonStates() {
    const state = this.gameState.state;

    if (this.uiElements.startBtn) {
      this.uiElements.startBtn.textContent =
        state === GAME_STATES.MENU ? "开始游戏" : "重新开始";
    }

    if (this.uiElements.pauseBtn) {
      this.uiElements.pauseBtn.textContent =
        state === GAME_STATES.PAUSED ? "继续" : "暂停";
      this.uiElements.pauseBtn.disabled =
        state !== GAME_STATES.PLAYING && state !== GAME_STATES.PAUSED;
    }
  }

  // ===== 游戏事件处理器 =====

  /**
   * 游戏开始事件处理
   */
  onGameStarted() {
    console.log("🎮 游戏开始");
    this.updateUI();
  }

  /**
   * 游戏暂停事件处理
   */
  onGamePaused() {
    console.log("⏸️ 游戏暂停");
    this.updateUI();
  }

  /**
   * 游戏恢复事件处理
   */
  onGameResumed() {
    console.log("▶️ 游戏恢复");
    this.updateUI();
  }

  /**
   * 游戏结束事件处理
   * @param {Object} data - 游戏结束数据
   */
  async onGameEnded(data) {
    console.log("💀 游戏结束", data);

    this.stopGameLoop();
    this.stopAutoSave();

    if (this.config.enableSound) {
      this.soundService.playSound(SOUND_EVENTS.GAME_OVER);
      this.soundService.stopMusic();
    }

    // 保存最终数据
    await this.saveGameEndData(data);

    this.updateUI();
  }

  /**
   * 等级提升事件处理
   * @param {Object} data - 等级数据
   */
  onLevelUp(data) {
    console.log("⬆️ 等级提升", data);

    if (this.config.enableSound) {
      this.soundService.playSound(SOUND_EVENTS.LEVEL_UP);
    }

    // 添加等级提升特效
    if (this.config.enableEffects) {
      this.renderer.addEffect({
        type: "levelUp",
        level: data.level,
        duration: 1000,
        render: (ctx, currentTime) => {
          // 等级提升特效渲染逻辑
        },
      });
    }

    this.updateUI();
  }

  /**
   * 行消除事件处理
   * @param {Object} data - 行消除数据
   */
  onLinesCleared(data) {
    console.log("💥 行消除", data);

    if (this.config.enableSound) {
      if (data.count === 4) {
        this.soundService.playSound(SOUND_EVENTS.TETRIS);
      } else {
        this.soundService.playSound(SOUND_EVENTS.LINE_CLEAR);
      }
    }

    // 添加行消除特效
    if (this.config.enableEffects) {
      this.renderer.addLineClearEffect(data.lines);
    }

    this.updateUI();
  }

  /**
   * 方块锁定事件处理
   * @param {Tetromino} piece - 锁定的方块
   */
  onPieceLocked(piece) {
    // 可以在这里添加方块锁定的特效或逻辑
  }

  /**
   * 新方块生成事件处理
   * @param {Tetromino} piece - 新生成的方块
   */
  onNewPieceSpawned(piece) {
    // 可以在这里添加新方块生成的特效或逻辑
  }

  /**
   * 页面可见性变化处理
   */
  handleVisibilityChange() {
    if (document.hidden && this.gameState.state === GAME_STATES.PLAYING) {
      this.pauseGame();
    }
  }

  /**
   * 保存游戏结束数据
   * @param {Object} data - 游戏结束数据
   */
  async saveGameEndData(data) {
    try {
      // 更新最高分
      await this.storageService.updateHighScore(data.score);

      // 保存统计数据
      const stats = this.gameState.getStatistics();
      await this.storageService.saveStatistics(stats);

      // 清除当前游戏状态
      this.storageService.removeItem("currentGame");
    } catch (error) {
      console.error("保存游戏结束数据失败:", error);
    }
  }

  // ===== 公共API =====

  /**
   * 获取游戏状态
   * @returns {Object} 游戏状态信息
   */
  getGameState() {
    return this.gameState.getGameInfo();
  }

  /**
   * 设置游戏配置
   * @param {Object} newConfig - 新配置
   */
  setConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * 获取性能统计
   * @returns {Object} 性能统计信息
   */
  getPerformanceStats() {
    return {
      engine: { ...this.performanceStats },
      renderer: this.renderer.getStats(),
      input: this.inputHandler.getStats(),
      storage: this.storageService.getStorageInfo(),
      sound: this.soundService.getStatus(),
    };
  }

  /**
   * 销毁游戏引擎
   */
  destroy() {
    console.log("🗑️ 销毁游戏引擎");

    // 停止游戏循环
    this.stopGameLoop();
    this.stopAutoSave();

    // 移除事件监听器
    if (this.inputHandler) {
      this.inputHandler.removeAllListeners("gameAction");
    }
    if (this.gameState) {
      this.gameState.removeAllListeners();
    }

    // 销毁服务组件
    this.renderer.destroy();
    this.inputHandler.destroy();
    this.storageService.destroy();
    this.soundService.destroy();

    // 清理引用
    this.gameState = null;
    this.renderer = null;
    this.inputHandler = null;
    this.storageService = null;
    this.soundService = null;

    console.log("✅ 游戏引擎销毁完成");
  }
}
