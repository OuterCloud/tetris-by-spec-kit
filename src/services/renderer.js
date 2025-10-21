/**
 * 俄罗斯方块 - 渲染器服务
 * 负责Canvas渲染，绘制游戏板、方块、UI元素等
 */

import {
  GAME_CONFIG,
  CANVAS_CONFIG,
  RENDER_CONFIG,
  TETROMINO_COLORS,
  GAME_STATES,
} from "../utils/constants.js";

export class Renderer {
  /**
   * 创建渲染器实例
   * @param {HTMLCanvasElement} gameCanvas - 主游戏画布
   * @param {HTMLCanvasElement} nextCanvas - 下一个方块预览画布
   */
  constructor(gameCanvas, nextCanvas) {
    this.gameCanvas = gameCanvas;
    this.nextCanvas = nextCanvas;

    // 获取绘图上下文
    this.gameCtx = gameCanvas.getContext("2d");
    this.nextCtx = nextCanvas.getContext("2d");

    // 设置画布大小
    this.setupCanvasSize();

    // 渲染配置
    this.config = {
      blockSize: GAME_CONFIG.BLOCK_SIZE,
      gridColor: RENDER_CONFIG.GRID_LINE_COLOR,
      gridWidth: RENDER_CONFIG.GRID_LINE_WIDTH,
      showGrid: RENDER_CONFIG.GRID_ENABLED,
      showGhost: RENDER_CONFIG.GHOST_BLOCK_ENABLED,
      ghostAlpha: RENDER_CONFIG.GHOST_BLOCK_ALPHA,
    };

    // 动画和效果
    this.animations = new Map();
    this.effects = [];

    // 性能统计
    this.stats = {
      frameCount: 0,
      lastFpsTime: 0,
      fps: 0,
      renderTime: 0,
    };

    this.initialize();
  }

  /**
   * 初始化渲染器
   */
  initialize() {
    // 设置画布样式
    this.setupCanvasStyles();

    // 启用图像平滑
    this.gameCtx.imageSmoothingEnabled = true;
    this.nextCtx.imageSmoothingEnabled = true;

    console.log("渲染器初始化完成");
  }

  /**
   * 设置画布大小
   */
  setupCanvasSize() {
    // 主游戏画布
    this.gameCanvas.width = CANVAS_CONFIG.GAME_CANVAS.WIDTH;
    this.gameCanvas.height = CANVAS_CONFIG.GAME_CANVAS.HEIGHT;

    // 下一个方块预览画布
    this.nextCanvas.width = CANVAS_CONFIG.NEXT_CANVAS.WIDTH;
    this.nextCanvas.height = CANVAS_CONFIG.NEXT_CANVAS.HEIGHT;
  }

  /**
   * 设置画布样式
   */
  setupCanvasStyles() {
    // 主游戏画布样式
    this.gameCtx.fillStyle = RENDER_CONFIG.BACKGROUND_COLOR;
    this.gameCtx.strokeStyle = this.config.gridColor;
    this.gameCtx.lineWidth = this.config.gridWidth;

    // 预览画布样式
    this.nextCtx.fillStyle = RENDER_CONFIG.BACKGROUND_COLOR;
    this.nextCtx.strokeStyle = this.config.gridColor;
    this.nextCtx.lineWidth = this.config.gridWidth;
  }

  /**
   * 渲染整个游戏画面
   * @param {GameState} gameState - 游戏状态
   */
  render(gameState) {
    const startTime = performance.now();

    // 清空画布
    this.clearCanvas(this.gameCtx, this.gameCanvas);
    this.clearCanvas(this.nextCtx, this.nextCanvas);

    // 根据游戏状态渲染不同内容
    switch (gameState.state) {
      case GAME_STATES.PLAYING:
        this.renderGameplay(gameState);
        break;
      case GAME_STATES.PAUSED:
        this.renderGameplay(gameState);
        this.renderPauseOverlay();
        break;
      case GAME_STATES.GAME_OVER:
        this.renderGameplay(gameState);
        this.renderGameOverOverlay(gameState);
        break;
      case GAME_STATES.MENU:
        this.renderMenuBackground();
        break;
      default:
        this.renderMenuBackground();
    }

    // 渲染下一个方块预览
    if (gameState.nextPiece) {
      this.renderNextPiece(gameState.nextPiece);
    }

    // 渲染动画效果
    this.renderEffects();

    // 更新性能统计
    this.updateStats(startTime);
  }

  /**
   * 渲染游戏进行时的画面
   * @param {GameState} gameState - 游戏状态
   */
  renderGameplay(gameState) {
    // 绘制网格背景
    if (this.config.showGrid) {
      this.renderGrid();
    }

    // 绘制已放置的方块
    this.renderBoard(gameState.board);

    // 绘制幽灵方块（投影）
    if (this.config.showGhost && gameState.ghostPiece) {
      this.renderGhostPiece(gameState.ghostPiece);
    }

    // 绘制当前方块
    if (gameState.currentPiece) {
      this.renderTetromino(gameState.currentPiece);
    }

    // 绘制行消除动画
    this.renderLineClearAnimation(gameState.board.getFilledLines());
  }

  /**
   * 清空画布
   * @param {CanvasRenderingContext2D} ctx - 画布上下文
   * @param {HTMLCanvasElement} canvas - 画布元素
   */
  clearCanvas(ctx, canvas) {
    ctx.fillStyle = RENDER_CONFIG.BACKGROUND_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * 渲染网格线
   */
  renderGrid() {
    const ctx = this.gameCtx;
    const blockSize = this.config.blockSize;

    ctx.strokeStyle = this.config.gridColor;
    ctx.lineWidth = this.config.gridWidth;

    // 绘制垂直线
    for (let x = 0; x <= GAME_CONFIG.BOARD_WIDTH; x++) {
      const xPos = x * blockSize;
      ctx.beginPath();
      ctx.moveTo(xPos, 0);
      ctx.lineTo(xPos, this.gameCanvas.height);
      ctx.stroke();
    }

    // 绘制水平线
    for (let y = 0; y <= GAME_CONFIG.BOARD_HEIGHT; y++) {
      const yPos = y * blockSize;
      ctx.beginPath();
      ctx.moveTo(0, yPos);
      ctx.lineTo(this.gameCanvas.width, yPos);
      ctx.stroke();
    }
  }

  /**
   * 渲染游戏板（已放置的方块）
   * @param {GameBoard} board - 游戏板
   */
  renderBoard(board) {
    for (let row = 0; row < board.height; row++) {
      for (let col = 0; col < board.width; col++) {
        const block = board.getBlock(col, row);
        if (block) {
          this.renderBlock(col, row, block.color, this.gameCtx);
        }
      }
    }
  }

  /**
   * 渲染单个方块
   * @param {number} x - X坐标（网格）
   * @param {number} y - Y坐标（网格）
   * @param {string} color - 方块颜色
   * @param {CanvasRenderingContext2D} ctx - 画布上下文
   * @param {number} alpha - 透明度
   */
  renderBlock(x, y, color, ctx = this.gameCtx, alpha = 1.0) {
    const blockSize = this.config.blockSize;
    const pixelX = x * blockSize;
    const pixelY = y * blockSize;

    // 保存当前上下文状态
    ctx.save();

    // 设置透明度
    ctx.globalAlpha = alpha;

    // 绘制方块主体
    ctx.fillStyle = color;
    ctx.fillRect(pixelX, pixelY, blockSize, blockSize);

    // 绘制方块边框
    ctx.strokeStyle = RENDER_CONFIG.BLOCK_BORDER_COLOR;
    ctx.lineWidth = RENDER_CONFIG.BLOCK_BORDER_WIDTH;
    ctx.strokeRect(pixelX, pixelY, blockSize, blockSize);

    // 绘制高光效果
    this.renderBlockHighlight(pixelX, pixelY, blockSize, ctx);

    // 恢复上下文状态
    ctx.restore();
  }

  /**
   * 渲染方块高光效果
   * @param {number} x - X坐标（像素）
   * @param {number} y - Y坐标（像素）
   * @param {number} size - 方块大小
   * @param {CanvasRenderingContext2D} ctx - 画布上下文
   */
  renderBlockHighlight(x, y, size, ctx) {
    const highlightSize = 3;

    // 顶部高光
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.fillRect(x, y, size, highlightSize);

    // 左侧高光
    ctx.fillRect(x, y, highlightSize, size);

    // 底部阴影
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(x, y + size - highlightSize, size, highlightSize);

    // 右侧阴影
    ctx.fillRect(x + size - highlightSize, y, highlightSize, size);
  }

  /**
   * 渲染Tetromino方块
   * @param {Tetromino} tetromino - 方块对象
   * @param {CanvasRenderingContext2D} ctx - 画布上下文
   * @param {number} alpha - 透明度
   */
  renderTetromino(tetromino, ctx = this.gameCtx, alpha = 1.0) {
    const blocks = tetromino.getBlocks();

    for (const block of blocks) {
      this.renderBlock(block.x, block.y, tetromino.color, ctx, alpha);
    }
  }

  /**
   * 渲染幽灵方块（投影）
   * @param {Tetromino} ghostPiece - 幽灵方块
   */
  renderGhostPiece(ghostPiece) {
    this.renderTetromino(ghostPiece, this.gameCtx, this.config.ghostAlpha);
  }

  /**
   * 渲染下一个方块预览
   * @param {Tetromino} nextPiece - 下一个方块
   */
  renderNextPiece(nextPiece) {
    // 清空预览画布
    this.clearCanvas(this.nextCtx, this.nextCanvas);

    // 创建预览方块副本并居中
    const previewPiece = nextPiece.clone();
    previewPiece.setPosition(1, 1); // 在预览画布中居中

    // 计算预览方块的像素大小
    const previewBlockSize = this.config.blockSize * 0.8; // 稍微小一点

    // 渲染预览方块
    const blocks = previewPiece.getBlocks();
    for (const block of blocks) {
      const pixelX = block.x * previewBlockSize;
      const pixelY = block.y * previewBlockSize;

      // 绘制方块
      this.nextCtx.fillStyle = previewPiece.color;
      this.nextCtx.fillRect(pixelX, pixelY, previewBlockSize, previewBlockSize);

      // 绘制边框
      this.nextCtx.strokeStyle = RENDER_CONFIG.BLOCK_BORDER_COLOR;
      this.nextCtx.lineWidth = 1;
      this.nextCtx.strokeRect(
        pixelX,
        pixelY,
        previewBlockSize,
        previewBlockSize
      );
    }
  }

  /**
   * 渲染行消除动画
   * @param {Array<number>} filledLines - 完整的行
   */
  renderLineClearAnimation(filledLines) {
    if (filledLines.length === 0) return;

    // 这里可以添加行消除的闪烁动画
    const time = Date.now();
    const flashInterval = 200; // 闪烁间隔
    const shouldFlash = Math.floor(time / flashInterval) % 2 === 0;

    if (shouldFlash) {
      const ctx = this.gameCtx;
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";

      for (const lineIndex of filledLines) {
        const y = lineIndex * this.config.blockSize;
        ctx.fillRect(0, y, this.gameCanvas.width, this.config.blockSize);
      }
    }
  }

  /**
   * 渲染暂停覆盖层
   */
  renderPauseOverlay() {
    const ctx = this.gameCtx;

    // 半透明黑色背景
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);

    // 暂停文字
    this.renderCenteredText(
      "游戏暂停",
      ctx,
      "#FFFFFF",
      RENDER_CONFIG.FONT_SIZE.XLARGE
    );
    this.renderCenteredText(
      "按空格键继续",
      ctx,
      "#CCCCCC",
      RENDER_CONFIG.FONT_SIZE.MEDIUM,
      40
    );
  }

  /**
   * 渲染游戏结束覆盖层
   * @param {GameState} gameState - 游戏状态
   */
  renderGameOverOverlay(gameState) {
    const ctx = this.gameCtx;

    // 半透明红色背景
    ctx.fillStyle = "rgba(139, 0, 0, 0.8)";
    ctx.fillRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);

    // 游戏结束文字
    this.renderCenteredText(
      "游戏结束",
      ctx,
      "#FFFFFF",
      RENDER_CONFIG.FONT_SIZE.XLARGE
    );

    // 分数信息
    const score = gameState.scoreSystem.getScore();
    this.renderCenteredText(
      `最终分数: ${score.toLocaleString()}`,
      ctx,
      "#FFFF00",
      RENDER_CONFIG.FONT_SIZE.MEDIUM,
      40
    );
    this.renderCenteredText(
      `等级: ${gameState.level}`,
      ctx,
      "#FFFFFF",
      RENDER_CONFIG.FONT_SIZE.MEDIUM,
      70
    );
    this.renderCenteredText(
      "按R键重新开始",
      ctx,
      "#CCCCCC",
      RENDER_CONFIG.FONT_SIZE.SMALL,
      100
    );
  }

  /**
   * 渲染菜单背景
   */
  renderMenuBackground() {
    const ctx = this.gameCtx;

    // 渐变背景
    const gradient = ctx.createLinearGradient(0, 0, 0, this.gameCanvas.height);
    gradient.addColorStop(0, "#1a1a2e");
    gradient.addColorStop(1, "#16213e");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);

    // 标题
    this.renderCenteredText(
      "俄罗斯方块",
      ctx,
      "#FFFFFF",
      RENDER_CONFIG.FONT_SIZE.XLARGE
    );
    this.renderCenteredText(
      "按开始游戏按钮开始",
      ctx,
      "#CCCCCC",
      RENDER_CONFIG.FONT_SIZE.MEDIUM,
      40
    );
  }

  /**
   * 渲染居中文字
   * @param {string} text - 文字内容
   * @param {CanvasRenderingContext2D} ctx - 画布上下文
   * @param {string} color - 文字颜色
   * @param {number} fontSize - 字体大小
   * @param {number} offsetY - Y轴偏移
   */
  renderCenteredText(
    text,
    ctx,
    color = "#FFFFFF",
    fontSize = RENDER_CONFIG.FONT_SIZE.MEDIUM,
    offsetY = 0
  ) {
    ctx.save();

    ctx.fillStyle = color;
    ctx.font = `${fontSize}px ${RENDER_CONFIG.FONT_FAMILY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const x = this.gameCanvas.width / 2;
    const y = this.gameCanvas.height / 2 + offsetY;

    // 文字阴影
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillText(text, x + 2, y + 2);

    // 主文字
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);

    ctx.restore();
  }

  /**
   * 渲染特效
   */
  renderEffects() {
    const currentTime = Date.now();

    // 更新和渲染所有特效
    this.effects = this.effects.filter((effect) => {
      if (currentTime - effect.startTime > effect.duration) {
        return false; // 移除过期的特效
      }

      // 渲染特效
      effect.render(this.gameCtx, currentTime);
      return true;
    });
  }

  /**
   * 添加特效
   * @param {Object} effect - 特效对象
   */
  addEffect(effect) {
    effect.startTime = Date.now();
    this.effects.push(effect);
  }

  /**
   * 添加行消除特效
   * @param {Array<number>} lines - 消除的行
   */
  addLineClearEffect(lines) {
    for (const lineIndex of lines) {
      this.addEffect({
        type: "lineClear",
        line: lineIndex,
        duration: 500,
        render: (ctx, currentTime) => {
          const progress = (currentTime - this.startTime) / this.duration;
          const alpha = 1 - progress;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = "#FFFF00";

          const y = lineIndex * this.config.blockSize;
          ctx.fillRect(0, y, this.gameCanvas.width, this.config.blockSize);

          ctx.restore();
        },
      });
    }
  }

  /**
   * 更新性能统计
   * @param {number} startTime - 渲染开始时间
   */
  updateStats(startTime) {
    this.stats.frameCount++;
    this.stats.renderTime = performance.now() - startTime;

    const currentTime = Date.now();
    if (currentTime - this.stats.lastFpsTime >= 1000) {
      this.stats.fps = this.stats.frameCount;
      this.stats.frameCount = 0;
      this.stats.lastFpsTime = currentTime;
    }
  }

  /**
   * 获取性能统计
   * @returns {Object} 性能统计对象
   */
  getStats() {
    return { ...this.stats };
  }

  /**
   * 设置渲染配置
   * @param {Object} newConfig - 新配置
   */
  setConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * 调整画布大小（响应式）
   * @param {number} scale - 缩放比例
   */
  resize(scale = 1) {
    // 保存原始尺寸比例
    const gameAspectRatio =
      CANVAS_CONFIG.GAME_CANVAS.WIDTH / CANVAS_CONFIG.GAME_CANVAS.HEIGHT;
    const nextAspectRatio =
      CANVAS_CONFIG.NEXT_CANVAS.WIDTH / CANVAS_CONFIG.NEXT_CANVAS.HEIGHT;

    // 应用缩放
    this.gameCanvas.style.width =
      CANVAS_CONFIG.GAME_CANVAS.WIDTH * scale + "px";
    this.gameCanvas.style.height =
      CANVAS_CONFIG.GAME_CANVAS.HEIGHT * scale + "px";

    this.nextCanvas.style.width =
      CANVAS_CONFIG.NEXT_CANVAS.WIDTH * scale + "px";
    this.nextCanvas.style.height =
      CANVAS_CONFIG.NEXT_CANVAS.HEIGHT * scale + "px";
  }

  /**
   * 销毁渲染器，清理资源
   */
  destroy() {
    this.animations.clear();
    this.effects = [];
    console.log("渲染器已销毁");
  }
}
