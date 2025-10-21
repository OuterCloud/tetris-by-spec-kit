/**
 * 俄罗斯方块 - Tetromino类
 * 表示游戏中的单个方块（俄罗斯方块）
 */

import {
  TETROMINO_TYPES,
  TETROMINO_SHAPES,
  TETROMINO_COLORS,
  getRandomTetrominoType,
} from "../utils/constants.js";

export class Tetromino {
  /**
   * 创建一个新的Tetromino实例
   * @param {string} type - 方块类型 (I, O, T, S, Z, J, L)
   * @param {number} x - X坐标位置
   * @param {number} y - Y坐标位置
   * @param {number} rotation - 旋转状态 (0-3)
   */
  constructor(type = null, x = 0, y = 0, rotation = 0) {
    this.type = type || getRandomTetrominoType();
    this.x = x;
    this.y = y;
    this.rotation = rotation;
    this.color = TETROMINO_COLORS[this.type];
    this.shapes = TETROMINO_SHAPES[this.type];
    this.currentShape = this.shapes[this.rotation];

    // 统计信息
    this.createdAt = Date.now();
    this.moveCount = 0;
    this.rotationCount = 0;
  }

  /**
   * 创建随机方块
   * @param {number} x - 起始X位置
   * @param {number} y - 起始Y位置
   * @returns {Tetromino} 新的随机方块实例
   */
  static createRandom(x = 4, y = 0) {
    return new Tetromino(getRandomTetrominoType(), x, y, 0);
  }

  /**
   * 创建指定类型的方块
   * @param {string} type - 方块类型
   * @param {number} x - 起始X位置
   * @param {number} y - 起始Y位置
   * @returns {Tetromino} 新的方块实例
   */
  static createOfType(type, x = 4, y = 0) {
    if (!TETROMINO_TYPES[type]) {
      throw new Error(`无效的方块类型: ${type}`);
    }
    return new Tetromino(type, x, y, 0);
  }

  /**
   * 克隆当前方块
   * @returns {Tetromino} 克隆的方块实例
   */
  clone() {
    const cloned = new Tetromino(this.type, this.x, this.y, this.rotation);
    cloned.moveCount = this.moveCount;
    cloned.rotationCount = this.rotationCount;
    cloned.createdAt = this.createdAt;
    return cloned;
  }

  /**
   * 获取当前形状的2D数组
   * @returns {number[][]} 4x4的形状数组
   */
  getCurrentShape() {
    return this.currentShape;
  }

  /**
   * 获取方块占据的所有坐标位置
   * @returns {Array<{x: number, y: number}>} 坐标数组
   */
  getBlocks() {
    const blocks = [];
    const shape = this.getCurrentShape();

    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col] === 1) {
          blocks.push({
            x: this.x + col,
            y: this.y + row,
          });
        }
      }
    }

    return blocks;
  }

  /**
   * 获取方块的边界信息
   * @returns {{left: number, right: number, top: number, bottom: number}}
   */
  getBounds() {
    const blocks = this.getBlocks();
    if (blocks.length === 0) {
      return { left: this.x, right: this.x, top: this.y, bottom: this.y };
    }

    const xs = blocks.map((block) => block.x);
    const ys = blocks.map((block) => block.y);

    return {
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    };
  }

  /**
   * 向左移动
   * @param {number} steps - 移动步数，默认1
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  moveLeft(steps = 1) {
    this.x -= steps;
    this.moveCount++;
    return this;
  }

  /**
   * 向右移动
   * @param {number} steps - 移动步数，默认1
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  moveRight(steps = 1) {
    this.x += steps;
    this.moveCount++;
    return this;
  }

  /**
   * 向下移动
   * @param {number} steps - 移动步数，默认1
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  moveDown(steps = 1) {
    this.y += steps;
    this.moveCount++;
    return this;
  }

  /**
   * 设置位置
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  setPosition(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }

  /**
   * 顺时针旋转
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  rotateClockwise() {
    const maxRotations = this.shapes.length;
    this.rotation = (this.rotation + 1) % maxRotations;
    this.currentShape = this.shapes[this.rotation];
    this.rotationCount++;
    return this;
  }

  /**
   * 逆时针旋转
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  rotateCounterclockwise() {
    const maxRotations = this.shapes.length;
    this.rotation = (this.rotation - 1 + maxRotations) % maxRotations;
    this.currentShape = this.shapes[this.rotation];
    this.rotationCount++;
    return this;
  }

  /**
   * 设置旋转状态
   * @param {number} rotation - 旋转状态 (0-3)
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  setRotation(rotation) {
    const maxRotations = this.shapes.length;
    this.rotation = rotation % maxRotations;
    this.currentShape = this.shapes[this.rotation];
    return this;
  }

  /**
   * 获取旋转后的预览（不改变当前状态）
   * @param {boolean} clockwise - 是否顺时针旋转，默认true
   * @returns {Tetromino} 旋转后的新实例
   */
  getRotationPreview(clockwise = true) {
    const preview = this.clone();
    return clockwise
      ? preview.rotateClockwise()
      : preview.rotateCounterclockwise();
  }

  /**
   * 获取移动后的预览（不改变当前状态）
   * @param {number} deltaX - X方向移动距离
   * @param {number} deltaY - Y方向移动距离
   * @returns {Tetromino} 移动后的新实例
   */
  getMovePreview(deltaX, deltaY) {
    const preview = this.clone();
    preview.x += deltaX;
    preview.y += deltaY;
    return preview;
  }

  /**
   * 重置到初始状态
   * @param {number} x - 初始X位置
   * @param {number} y - 初始Y位置
   * @returns {Tetromino} 返回自身以支持链式调用
   */
  reset(x = 4, y = 0) {
    this.x = x;
    this.y = y;
    this.rotation = 0;
    this.currentShape = this.shapes[0];
    this.moveCount = 0;
    this.rotationCount = 0;
    this.createdAt = Date.now();
    return this;
  }

  /**
   * 检查是否与另一个方块或位置重叠
   * @param {Tetromino|Array<{x: number, y: number}>} other - 另一个方块或坐标数组
   * @returns {boolean} 是否重叠
   */
  isOverlapping(other) {
    const thisBlocks = this.getBlocks();
    const otherBlocks = other instanceof Tetromino ? other.getBlocks() : other;

    for (const thisBlock of thisBlocks) {
      for (const otherBlock of otherBlocks) {
        if (thisBlock.x === otherBlock.x && thisBlock.y === otherBlock.y) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * 检查是否在指定边界内
   * @param {number} width - 边界宽度
   * @param {number} height - 边界高度
   * @returns {boolean} 是否在边界内
   */
  isWithinBounds(width, height) {
    const bounds = this.getBounds();
    return (
      bounds.left >= 0 &&
      bounds.right < width &&
      bounds.top >= 0 &&
      bounds.bottom < height
    );
  }

  /**
   * 获取方块信息摘要
   * @returns {Object} 方块信息对象
   */
  getInfo() {
    return {
      type: this.type,
      position: { x: this.x, y: this.y },
      rotation: this.rotation,
      color: this.color,
      bounds: this.getBounds(),
      moveCount: this.moveCount,
      rotationCount: this.rotationCount,
      age: Date.now() - this.createdAt,
    };
  }

  /**
   * 将方块转换为JSON字符串
   * @returns {string} JSON字符串
   */
  toJSON() {
    return JSON.stringify({
      type: this.type,
      x: this.x,
      y: this.y,
      rotation: this.rotation,
      moveCount: this.moveCount,
      rotationCount: this.rotationCount,
      createdAt: this.createdAt,
    });
  }

  /**
   * 从JSON字符串创建方块
   * @param {string} json - JSON字符串
   * @returns {Tetromino} 方块实例
   */
  static fromJSON(json) {
    const data = JSON.parse(json);
    const tetromino = new Tetromino(data.type, data.x, data.y, data.rotation);
    tetromino.moveCount = data.moveCount || 0;
    tetromino.rotationCount = data.rotationCount || 0;
    tetromino.createdAt = data.createdAt || Date.now();
    return tetromino;
  }

  /**
   * 获取方块的字符串表示
   * @returns {string} 字符串表示
   */
  toString() {
    return `Tetromino{type=${this.type}, pos=(${this.x},${this.y}), rot=${this.rotation}}`;
  }
}

// 导出方块类型常量供外部使用
export { TETROMINO_TYPES } from "../utils/constants.js";
