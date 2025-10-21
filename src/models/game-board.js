/**
 * 俄罗斯方块 - 游戏板类
 * 管理10x20的游戏网格、方块放置和行消除逻辑
 */

import { GAME_CONFIG, TETROMINO_COLORS } from "../utils/constants.js";
import { Tetromino } from "./tetromino.js";

export class GameBoard {
  /**
   * 创建游戏板实例
   * @param {number} width - 游戏板宽度，默认10
   * @param {number} height - 游戏板高度，默认20
   */
  constructor(
    width = GAME_CONFIG.BOARD_WIDTH,
    height = GAME_CONFIG.BOARD_HEIGHT
  ) {
    this.width = width;
    this.height = height;
    this.grid = this.createEmptyGrid();
    this.filledLines = new Set(); // 完整的行
    this.statistics = {
      blocksPlaced: 0,
      linesCleared: 0,
      totalLineClears: {
        single: 0, // 单行消除
        double: 0, // 双行消除
        triple: 0, // 三行消除
        tetris: 0, // 四行消除
      },
    };
  }

  /**
   * 创建空的游戏网格
   * @returns {Array<Array<Object|null>>} 二维网格数组
   */
  createEmptyGrid() {
    const grid = [];
    for (let row = 0; row < this.height; row++) {
      grid[row] = [];
      for (let col = 0; col < this.width; col++) {
        grid[row][col] = null;
      }
    }
    return grid;
  }

  /**
   * 重置游戏板到初始状态
   */
  reset() {
    this.grid = this.createEmptyGrid();
    this.filledLines.clear();
    this.statistics = {
      blocksPlaced: 0,
      linesCleared: 0,
      totalLineClears: {
        single: 0,
        double: 0,
        triple: 0,
        tetris: 0,
      },
    };
  }

  /**
   * 检查指定位置是否为空
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {boolean} 是否为空
   */
  isEmpty(x, y) {
    // 边界检查
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return false;
    }
    return this.grid[y][x] === null;
  }

  /**
   * 检查指定位置是否被占用
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {boolean} 是否被占用
   */
  isOccupied(x, y) {
    return !this.isEmpty(x, y);
  }

  /**
   * 检查坐标是否在游戏板范围内
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {boolean} 是否在范围内
   */
  isInBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  /**
   * 获取指定位置的方块信息
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {Object|null} 方块信息或null
   */
  getBlock(x, y) {
    if (!this.isInBounds(x, y)) {
      return null;
    }
    return this.grid[y][x];
  }

  /**
   * 在指定位置放置方块
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @param {Object} blockData - 方块数据 {type, color}
   */
  setBlock(x, y, blockData) {
    if (this.isInBounds(x, y)) {
      this.grid[y][x] = blockData;
    }
  }

  /**
   * 移除指定位置的方块
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   */
  removeBlock(x, y) {
    if (this.isInBounds(x, y)) {
      this.grid[y][x] = null;
    }
  }

  /**
   * 检查Tetromino是否可以放置在指定位置
   * @param {Tetromino} tetromino - 要检查的方块
   * @returns {boolean} 是否可以放置
   */
  canPlaceTetromino(tetromino) {
    const blocks = tetromino.getBlocks();

    for (const block of blocks) {
      // 检查边界
      if (!this.isInBounds(block.x, block.y)) {
        return false;
      }

      // 检查是否与已有方块碰撞
      if (this.isOccupied(block.x, block.y)) {
        return false;
      }
    }

    return true;
  }

  /**
   * 将Tetromino放置到游戏板上
   * @param {Tetromino} tetromino - 要放置的方块
   * @returns {boolean} 是否成功放置
   */
  placeTetromino(tetromino) {
    if (!this.canPlaceTetromino(tetromino)) {
      return false;
    }

    const blocks = tetromino.getBlocks();
    const blockData = {
      type: tetromino.type,
      color: tetromino.color,
      placedAt: Date.now(),
    };

    // 放置每个方块
    for (const block of blocks) {
      this.setBlock(block.x, block.y, blockData);
    }

    this.statistics.blocksPlaced++;

    // 检查并更新完整行
    this.updateFilledLines();

    return true;
  }

  /**
   * 检查指定行是否完整
   * @param {number} row - 行号
   * @returns {boolean} 是否完整
   */
  isLineFilled(row) {
    if (row < 0 || row >= this.height) {
      return false;
    }

    for (let col = 0; col < this.width; col++) {
      if (this.isEmpty(col, row)) {
        return false;
      }
    }
    return true;
  }

  /**
   * 检查指定行是否为空
   * @param {number} row - 行号
   * @returns {boolean} 是否为空
   */
  isLineEmpty(row) {
    if (row < 0 || row >= this.height) {
      return true;
    }

    for (let col = 0; col < this.width; col++) {
      if (this.isOccupied(col, row)) {
        return false;
      }
    }
    return true;
  }

  /**
   * 更新完整行的记录
   */
  updateFilledLines() {
    this.filledLines.clear();
    for (let row = 0; row < this.height; row++) {
      if (this.isLineFilled(row)) {
        this.filledLines.add(row);
      }
    }
  }

  /**
   * 获取所有完整的行
   * @returns {Array<number>} 完整行的数组
   */
  getFilledLines() {
    return Array.from(this.filledLines).sort((a, b) => a - b);
  }

  /**
   * 清除指定的行
   * @param {Array<number>} lines - 要清除的行号数组
   * @returns {number} 实际清除的行数
   */
  clearLines(lines) {
    if (!lines || lines.length === 0) {
      return 0;
    }

    // 按行号从大到小排序，从下往上清除
    const sortedLines = [...lines].sort((a, b) => b - a);
    let clearedCount = 0;

    for (const lineIndex of sortedLines) {
      if (lineIndex >= 0 && lineIndex < this.height) {
        this.clearLine(lineIndex);
        clearedCount++;
      }
    }

    // 更新统计信息
    this.statistics.linesCleared += clearedCount;
    this.updateLineClearStatistics(clearedCount);

    // 更新完整行记录
    this.updateFilledLines();

    return clearedCount;
  }

  /**
   * 清除单行并让上方行下降
   * @param {number} lineIndex - 要清除的行号
   */
  clearLine(lineIndex) {
    // 将指定行上方的所有行向下移动一行
    for (let row = lineIndex; row > 0; row--) {
      for (let col = 0; col < this.width; col++) {
        this.grid[row][col] = this.grid[row - 1][col];
      }
    }

    // 清空顶部行
    for (let col = 0; col < this.width; col++) {
      this.grid[0][col] = null;
    }
  }

  /**
   * 更新行消除统计
   * @param {number} linesCleared - 消除的行数
   */
  updateLineClearStatistics(linesCleared) {
    switch (linesCleared) {
      case 1:
        this.statistics.totalLineClears.single++;
        break;
      case 2:
        this.statistics.totalLineClears.double++;
        break;
      case 3:
        this.statistics.totalLineClears.triple++;
        break;
      case 4:
        this.statistics.totalLineClears.tetris++;
        break;
    }
  }

  /**
   * 获取Tetromino的投影位置（阴影位置）
   * @param {Tetromino} tetromino - 当前方块
   * @returns {Tetromino} 投影位置的方块
   */
  getGhostPosition(tetromino) {
    const ghost = tetromino.clone();

    // 不断向下移动直到无法放置
    while (this.canPlaceTetromino(ghost)) {
      ghost.moveDown();
    }

    // 回退一步到最后一个有效位置
    ghost.moveDown(-1);

    return ghost;
  }

  /**
   * 检查游戏是否结束（顶部被占满）
   * @returns {boolean} 是否游戏结束
   */
  isGameOver() {
    // 检查顶部几行是否有方块
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < this.width; col++) {
        if (this.isOccupied(col, row)) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * 获取游戏板的高度信息（每列的最高方块位置）
   * @returns {Array<number>} 每列的高度数组
   */
  getHeights() {
    const heights = new Array(this.width).fill(0);

    for (let col = 0; col < this.width; col++) {
      for (let row = 0; row < this.height; row++) {
        if (this.isOccupied(col, row)) {
          heights[col] = this.height - row;
          break;
        }
      }
    }

    return heights;
  }

  /**
   * 获取游戏板的空洞数量
   * @returns {number} 空洞数量
   */
  getHoleCount() {
    let holes = 0;

    for (let col = 0; col < this.width; col++) {
      let foundBlock = false;
      for (let row = 0; row < this.height; row++) {
        if (this.isOccupied(col, row)) {
          foundBlock = true;
        } else if (foundBlock) {
          holes++;
        }
      }
    }

    return holes;
  }

  /**
   * 获取游戏板状态的数组表示
   * @returns {Array<Array<number>>} 网格状态数组 (0=空, 1=占用)
   */
  toArray() {
    const array = [];
    for (let row = 0; row < this.height; row++) {
      array[row] = [];
      for (let col = 0; col < this.width; col++) {
        array[row][col] = this.isOccupied(col, row) ? 1 : 0;
      }
    }
    return array;
  }

  /**
   * 获取游戏板统计信息
   * @returns {Object} 统计信息对象
   */
  getStatistics() {
    return {
      ...this.statistics,
      filledLines: this.getFilledLines().length,
      totalBlocks: this.getTotalBlocks(),
      holes: this.getHoleCount(),
      heights: this.getHeights(),
    };
  }

  /**
   * 获取游戏板上的总方块数
   * @returns {number} 总方块数
   */
  getTotalBlocks() {
    let count = 0;
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        if (this.isOccupied(col, row)) {
          count++;
        }
      }
    }
    return count;
  }

  /**
   * 克隆游戏板
   * @returns {GameBoard} 克隆的游戏板实例
   */
  clone() {
    const cloned = new GameBoard(this.width, this.height);

    // 复制网格状态
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        if (this.grid[row][col]) {
          cloned.grid[row][col] = { ...this.grid[row][col] };
        }
      }
    }

    // 复制统计信息
    cloned.statistics = JSON.parse(JSON.stringify(this.statistics));
    cloned.updateFilledLines();

    return cloned;
  }

  /**
   * 将游戏板状态转换为JSON
   * @returns {string} JSON字符串
   */
  toJSON() {
    return JSON.stringify({
      width: this.width,
      height: this.height,
      grid: this.grid,
      statistics: this.statistics,
    });
  }

  /**
   * 从JSON字符串创建游戏板
   * @param {string} json - JSON字符串
   * @returns {GameBoard} 游戏板实例
   */
  static fromJSON(json) {
    const data = JSON.parse(json);
    const board = new GameBoard(data.width, data.height);
    board.grid = data.grid;
    board.statistics = data.statistics;
    board.updateFilledLines();
    return board;
  }

  /**
   * 获取游戏板的字符串表示（用于调试）
   * @returns {string} 字符串表示
   */
  toString() {
    let str = "";
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        str += this.isOccupied(col, row) ? "■" : "□";
      }
      str += "\n";
    }
    return str;
  }
}
