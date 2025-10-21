/**
 * 俄罗斯方块 - 游戏状态管理类
 * 管理游戏的整体状态、当前方块、下一个方块等
 */

import {
  GAME_STATES,
  GAME_CONFIG,
  calculateDropSpeed,
} from "../utils/constants.js";
import { Tetromino } from "./tetromino.js";
import { GameBoard } from "./game-board.js";
import { ScoreSystem } from "./score-system.js";

export class GameState {
  /**
   * 创建游戏状态实例
   */
  constructor() {
    // 核心组件
    this.board = new GameBoard();
    this.scoreSystem = new ScoreSystem();

    // 游戏状态
    this.state = GAME_STATES.MENU;
    this.previousState = null;

    // 方块管理
    this.currentPiece = null;
    this.nextPiece = null;
    this.ghostPiece = null;
    this.heldPiece = null;
    this.canHold = true;

    // 时间管理
    this.lastDropTime = 0;
    this.dropSpeed = GAME_CONFIG.INITIAL_DROP_SPEED;
    this.lastUpdateTime = 0;
    this.pausedTime = 0;
    this.gameStartTime = 0;

    // 游戏进度
    this.level = 1;
    this.lines = 0;
    this.pieces = 0;

    // 事件系统
    this.eventCallbacks = new Map();

    // 统计信息
    this.statistics = {
      gamesPlayed: 0,
      totalPlayTime: 0,
      highestLevel: 1,
      longestGame: 0,
      pieceStatistics: {
        I: 0,
        O: 0,
        T: 0,
        S: 0,
        Z: 0,
        J: 0,
        L: 0,
      },
    };

    this.initialize();
  }

  /**
   * 初始化游戏状态
   */
  initialize() {
    this.board.reset();
    this.scoreSystem.reset();
    this.resetGameProgress();
    this.generateNextPiece();
    this.spawnNewPiece();
    this.emit("gameInitialized");
  }

  /**
   * 重置游戏进度数据
   */
  resetGameProgress() {
    this.level = 1;
    this.lines = 0;
    this.pieces = 0;
    this.dropSpeed = GAME_CONFIG.INITIAL_DROP_SPEED;
    this.currentPiece = null;
    this.nextPiece = null;
    this.ghostPiece = null;
    this.heldPiece = null;
    this.canHold = true;
    this.lastDropTime = 0;
    this.lastUpdateTime = 0;
    this.pausedTime = 0;
  }

  /**
   * 开始新游戏
   */
  startNewGame() {
    this.statistics.gamesPlayed++;
    this.gameStartTime = Date.now();
    this.board.reset();
    this.scoreSystem.reset();
    this.resetGameProgress();
    this.generateNextPiece();
    this.spawnNewPiece();
    this.setState(GAME_STATES.PLAYING);
    // 让update方法来初始化lastDropTime，确保时间同步
    this.lastDropTime = 0;
    console.log(
      "[DEBUG] Game started. LastDropTime will be initialized in first update."
    );
    this.emit("gameStarted");
  }

  /**
   * 暂停游戏
   */
  pauseGame() {
    if (this.state === GAME_STATES.PLAYING) {
      this.previousState = this.state;
      this.setState(GAME_STATES.PAUSED);
      this.pausedTime = Date.now();

      // 为避免用户点击暂停时立刻触发一次自动下落（从而产生软降分），
      // 在暂停时重置 lastDropTime/lastUpdateTime 为当前高精度时间。
      // 但如果 lastDropTime 为 0（游戏刚开始还未进行第一次 update），则保持为 0，
      // 等待 update 方法来正确初始化。
      if (this.lastDropTime !== 0) {
        const now = performance.now();
        this.lastDropTime = now;
        this.lastUpdateTime = now;
      }
      this.emit("gamePaused");
    }
  }

  /**
   * 继续游戏
   */
  resumeGame() {
    if (this.state === GAME_STATES.PAUSED) {
      this.setState(this.previousState || GAME_STATES.PLAYING);
      this.previousState = null;

      // 为了避免恢复时立即触发一次自动下落（从而造成额外的软降得分），
      // 使用高精度时间重新初始化 lastDropTime/lastUpdateTime 为当前帧时间。
      // 这样会把下次自动下落延迟到正常的 dropSpeed 之后。
      // 但如果 lastDropTime 为 0（游戏刚开始还未进行第一次 update），则保持为 0，
      // 等待 update 方法来正确初始化。
      if (this.lastDropTime !== 0) {
        const now = performance.now();
        this.lastDropTime = now;
        this.lastUpdateTime = now;
      }

      this.emit("gameResumed");
    }
  }

  /**
   * 结束游戏
   */
  endGame() {
    const gameEndTime = Date.now();
    const gameDuration = gameEndTime - this.gameStartTime;

    // 更新统计信息
    this.statistics.totalPlayTime += gameDuration;
    this.statistics.highestLevel = Math.max(
      this.statistics.highestLevel,
      this.level
    );
    this.statistics.longestGame = Math.max(
      this.statistics.longestGame,
      gameDuration
    );

    this.setState(GAME_STATES.GAME_OVER);
    this.emit("gameEnded", {
      score: this.scoreSystem.getScore(),
      level: this.level,
      lines: this.lines,
      duration: gameDuration,
    });
  }

  /**
   * 更新游戏状态
   * @param {number} currentTime - 当前时间戳
   */
  update(currentTime) {
    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }

    this.lastUpdateTime = currentTime;

    // 首次更新时初始化lastDropTime
    if (this.lastDropTime === 0) {
      this.lastDropTime = currentTime;
      console.log(
        "[DEBUG] LastDropTime initialized in update to:",
        this.lastDropTime
      );
      return;
    }

    // 检查是否需要自动下降
    const timeSinceLastDrop = currentTime - this.lastDropTime;
    // console.log(
    //   "[DEBUG] Time check - Current:",
    //   currentTime,
    //   "LastDrop:",
    //   this.lastDropTime,
    //   "Diff:",
    //   timeSinceLastDrop,
    //   "DropSpeed:",
    //   this.dropSpeed,
    //   "ShouldDrop:",
    //   timeSinceLastDrop >= this.dropSpeed
    // );

    if (timeSinceLastDrop >= this.dropSpeed) {
      console.log("[DEBUG] Auto-drop triggered!");
      const moved = this.moveCurrentPieceDown(true); // 标记为自动下落，不加软降分
      console.log("[DEBUG] Auto-drop attempted. Success:", moved);
      this.lastDropTime = currentTime;
    }

    // 更新幽灵方块位置
    this.updateGhostPiece();

    // 检查游戏结束条件
    if (this.board.isGameOver()) {
      this.endGame();
    }
  }

  /**
   * 生成下一个方块
   */
  generateNextPiece() {
    this.nextPiece = Tetromino.createRandom();
    this.emit("nextPieceGenerated", this.nextPiece);
  }

  /**
   * 生成新的当前方块
   */
  spawnNewPiece() {
    // 使用下一个方块作为当前方块
    this.currentPiece = this.nextPiece || Tetromino.createRandom();
    this.currentPiece.setPosition(4, 0); // 在顶部中央位置开始

    // 更新统计信息
    this.statistics.pieceStatistics[this.currentPiece.type]++;
    this.pieces++;

    // 生成新的下一个方块
    this.generateNextPiece();

    // 更新幽灵方块
    this.updateGhostPiece();

    // 允许保留方块
    this.canHold = true;

    // 检查新方块是否可以放置
    if (!this.board.canPlaceTetromino(this.currentPiece)) {
      this.endGame();
      return;
    }

    this.emit("newPieceSpawned", this.currentPiece);
  }

  /**
   * 更新幽灵方块位置
   */
  updateGhostPiece() {
    if (this.currentPiece) {
      this.ghostPiece = this.board.getGhostPosition(this.currentPiece);
    }
  }

  /**
   * 向左移动当前方块
   * @returns {boolean} 是否移动成功
   */
  moveCurrentPieceLeft() {
    if (!this.currentPiece || this.state !== GAME_STATES.PLAYING) {
      return false;
    }

    const preview = this.currentPiece.getMovePreview(-1, 0);
    if (this.board.canPlaceTetromino(preview)) {
      this.currentPiece.moveLeft();
      this.updateGhostPiece();
      this.emit("pieceMoved", { direction: "left", piece: this.currentPiece });
      return true;
    }
    return false;
  }

  /**
   * 向右移动当前方块
   * @returns {boolean} 是否移动成功
   */
  moveCurrentPieceRight() {
    if (!this.currentPiece || this.state !== GAME_STATES.PLAYING) {
      return false;
    }

    const preview = this.currentPiece.getMovePreview(1, 0);
    if (this.board.canPlaceTetromino(preview)) {
      this.currentPiece.moveRight();
      this.updateGhostPiece();
      this.emit("pieceMoved", { direction: "right", piece: this.currentPiece });
      return true;
    }
    return false;
  }

  /**
   * 向下移动当前方块（软降）
   * @param {boolean} isAutomatic - 是否为自动下落（非用户主动操作）
   * @returns {boolean} 是否移动成功
   */
  moveCurrentPieceDown(isAutomatic = false) {
    if (!this.currentPiece || this.state !== GAME_STATES.PLAYING) {
      console.log(
        "[DEBUG] moveCurrentPieceDown blocked - state:",
        this.state,
        "hasPiece:",
        !!this.currentPiece
      );
      return false;
    }

    const preview = this.currentPiece.getMovePreview(0, 1);
    if (this.board.canPlaceTetromino(preview)) {
      this.currentPiece.moveDown();
      // 只在非自动下落时（用户按下键时）才给软降分
      if (!isAutomatic) {
        this.scoreSystem.addSoftDropPoints(1);
        console.log("[DEBUG] Soft drop scored +1. isAutomatic:", isAutomatic);
      }
      this.emit("pieceMoved", { direction: "down", piece: this.currentPiece });
      return true;
    } else {
      // 方块无法继续下降，锁定它
      console.log("[DEBUG] Piece cannot move down. Locking piece.");
      this.lockCurrentPiece();
      return false;
    }
  }

  /**
   * 硬降（直接降到底部）
   * @returns {number} 下降的距离
   */
  hardDropCurrentPiece() {
    if (!this.currentPiece || this.state !== GAME_STATES.PLAYING) {
      console.log("[DEBUG] hardDrop blocked - state:", this.state);
      return 0;
    }

    const originalY = this.currentPiece.y;
    let dropDistance = 0;

    // 不断向下移动直到无法移动
    // 使用 isAutomatic=true 避免在硬降过程中累积软降分数
    while (this.moveCurrentPieceDown(true)) {
      dropDistance++;
    }

    // 如果实际没有移动，说明方块已经在底部，需要手动锁定
    if (dropDistance === 0) {
      this.lockCurrentPiece();
    }

    // 添加硬降得分
    if (dropDistance > 0) {
      this.scoreSystem.addHardDropPoints(dropDistance);
      console.log(
        "[DEBUG] Hard drop scored. Distance:",
        dropDistance,
        "Points:",
        dropDistance * 2
      );
      this.emit("pieceHardDropped", {
        distance: dropDistance,
        piece: this.currentPiece,
      });
    }

    return dropDistance;
  }

  /**
   * 旋转当前方块
   * @param {boolean} clockwise - 是否顺时针旋转
   * @returns {boolean} 是否旋转成功
   */
  rotateCurrentPiece(clockwise = true) {
    if (!this.currentPiece || this.state !== GAME_STATES.PLAYING) {
      return false;
    }

    const rotatedPiece = this.currentPiece.getRotationPreview(clockwise);

    // 尝试基本旋转
    if (this.board.canPlaceTetromino(rotatedPiece)) {
      if (clockwise) {
        this.currentPiece.rotateClockwise();
      } else {
        this.currentPiece.rotateCounterclockwise();
      }
      this.updateGhostPiece();
      this.emit("pieceRotated", { clockwise, piece: this.currentPiece });
      return true;
    }

    // 尝试踢墙（Wall Kick）
    if (this.tryWallKick(rotatedPiece, clockwise)) {
      this.updateGhostPiece();
      this.emit("pieceRotated", {
        clockwise,
        piece: this.currentPiece,
        wallKick: true,
      });
      return true;
    }

    return false;
  }

  /**
   * 尝试踢墙旋转
   * @param {Tetromino} rotatedPiece - 旋转后的方块
   * @param {boolean} clockwise - 是否顺时针旋转
   * @returns {boolean} 是否成功
   */
  tryWallKick(rotatedPiece, clockwise) {
    // 简单的踢墙尝试：左右各移动1-2格
    const kickTests = [
      { x: -1, y: 0 },
      { x: 1, y: 0 },
      { x: -2, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: -1 },
    ];

    for (const kick of kickTests) {
      const testPiece = rotatedPiece.clone();
      testPiece.x += kick.x;
      testPiece.y += kick.y;

      if (this.board.canPlaceTetromino(testPiece)) {
        // 应用旋转和位置调整
        if (clockwise) {
          this.currentPiece.rotateClockwise();
        } else {
          this.currentPiece.rotateCounterclockwise();
        }
        this.currentPiece.x += kick.x;
        this.currentPiece.y += kick.y;
        return true;
      }
    }

    return false;
  }

  /**
   * 保留当前方块
   * @returns {boolean} 是否保留成功
   */
  holdCurrentPiece() {
    if (
      !this.currentPiece ||
      !this.canHold ||
      this.state !== GAME_STATES.PLAYING
    ) {
      return false;
    }

    if (this.heldPiece) {
      // 交换当前方块和保留方块
      const temp = this.heldPiece;
      this.heldPiece = Tetromino.createOfType(this.currentPiece.type);
      this.currentPiece = temp;
      this.currentPiece.setPosition(4, 0).setRotation(0);
    } else {
      // 保留当前方块，生成新方块
      this.heldPiece = Tetromino.createOfType(this.currentPiece.type);
      this.spawnNewPiece();
    }

    this.canHold = false;
    this.updateGhostPiece();
    this.emit("pieceHeld", {
      held: this.heldPiece,
      current: this.currentPiece,
    });
    return true;
  }

  /**
   * 锁定当前方块到游戏板
   */
  lockCurrentPiece() {
    if (!this.currentPiece) {
      return;
    }

    // 将方块放置到游戏板
    this.board.placeTetromino(this.currentPiece);

    // 检查并清除完整的行
    const filledLines = this.board.getFilledLines();
    if (filledLines.length > 0) {
      const clearedLines = this.board.clearLines(filledLines);
      this.lines += clearedLines;

      // 添加分数
      this.scoreSystem.addLineClearPoints(clearedLines, this.level);

      // 检查是否升级
      this.checkLevelUp();

      this.emit("linesCleared", { lines: filledLines, count: clearedLines });
    }

    this.emit("pieceLocked", this.currentPiece);

    // 生成新方块
    this.spawnNewPiece();
  }

  /**
   * 检查是否需要升级
   */
  checkLevelUp() {
    const newLevel = Math.floor(this.lines / GAME_CONFIG.LINES_PER_LEVEL) + 1;
    if (newLevel > this.level && newLevel <= GAME_CONFIG.MAX_LEVEL) {
      this.level = newLevel;
      this.dropSpeed = calculateDropSpeed(this.level);
      this.emit("levelUp", { level: this.level, speed: this.dropSpeed });
    }
  }

  /**
   * 设置游戏状态
   * @param {string} newState - 新状态
   */
  setState(newState) {
    if (this.state !== newState) {
      const oldState = this.state;
      this.state = newState;
      this.emit("stateChanged", { from: oldState, to: newState });
    }
  }

  /**
   * 获取游戏状态信息
   * @returns {Object} 状态信息对象
   */
  getGameInfo() {
    return {
      state: this.state,
      score: this.scoreSystem.getScore(),
      level: this.level,
      lines: this.lines,
      pieces: this.pieces,
      currentPiece: this.currentPiece?.getInfo(),
      nextPiece: this.nextPiece?.getInfo(),
      heldPiece: this.heldPiece?.getInfo(),
      canHold: this.canHold,
      board: this.board.getStatistics(),
      dropSpeed: this.dropSpeed,
    };
  }

  /**
   * 注册事件回调
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
  on(event, callback) {
    if (!this.eventCallbacks.has(event)) {
      this.eventCallbacks.set(event, []);
    }
    this.eventCallbacks.get(event).push(callback);
  }

  /**
   * 移除事件回调
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
  off(event, callback) {
    if (this.eventCallbacks.has(event)) {
      const callbacks = this.eventCallbacks.get(event);
      const index = callbacks.indexOf(callback);
      if (index !== -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  /**
   * 移除指定事件的所有监听器
   * @param {string} event - 事件名称，如果不提供则移除所有事件的监听器
   */
  removeAllListeners(event) {
    if (event) {
      // 移除指定事件的所有监听器
      this.eventCallbacks.delete(event);
    } else {
      // 移除所有事件的监听器
      this.eventCallbacks.clear();
    }
  }

  /**
   * 触发事件
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
  emit(event, data) {
    if (this.eventCallbacks.has(event)) {
      const callbacks = this.eventCallbacks.get(event);
      for (const callback of callbacks) {
        try {
          callback(data);
        } catch (error) {
          console.error(`事件回调执行失败 [${event}]:`, error);
        }
      }
    }
  }

  /**
   * 获取游戏统计信息
   * @returns {Object} 统计信息
   */
  getStatistics() {
    return {
      ...this.statistics,
      currentGame: {
        score: this.scoreSystem.getScore(),
        level: this.level,
        lines: this.lines,
        pieces: this.pieces,
        playTime: this.gameStartTime ? Date.now() - this.gameStartTime : 0,
      },
    };
  }

  /**
   * 保存游戏状态到JSON
   * @returns {string} JSON字符串
   */
  toJSON() {
    return JSON.stringify({
      state: this.state,
      board: this.board.toJSON(),
      scoreSystem: this.scoreSystem.toJSON(),
      level: this.level,
      lines: this.lines,
      pieces: this.pieces,
      currentPiece: this.currentPiece?.toJSON(),
      nextPiece: this.nextPiece?.toJSON(),
      heldPiece: this.heldPiece?.toJSON(),
      canHold: this.canHold,
      statistics: this.statistics,
      gameStartTime: this.gameStartTime,
    });
  }

  /**
   * 从JSON字符串恢复游戏状态
   * @param {string} json - JSON字符串
   * @returns {GameState} 游戏状态实例
   */
  static fromJSON(json) {
    const data = JSON.parse(json);
    const gameState = new GameState();

    gameState.state = data.state;
    gameState.board = GameBoard.fromJSON(data.board);
    gameState.scoreSystem = ScoreSystem.fromJSON(data.scoreSystem);
    gameState.level = data.level;
    gameState.lines = data.lines;
    gameState.pieces = data.pieces;
    gameState.canHold = data.canHold;
    gameState.statistics = data.statistics;
    gameState.gameStartTime = data.gameStartTime;

    if (data.currentPiece) {
      gameState.currentPiece = Tetromino.fromJSON(data.currentPiece);
    }
    if (data.nextPiece) {
      gameState.nextPiece = Tetromino.fromJSON(data.nextPiece);
    }
    if (data.heldPiece) {
      gameState.heldPiece = Tetromino.fromJSON(data.heldPiece);
    }

    gameState.updateGhostPiece();
    return gameState;
  }
}

// 导出游戏状态常量
export { GAME_STATES } from "../utils/constants.js";
