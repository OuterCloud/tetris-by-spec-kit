/**
 * 俄罗斯方块游戏常量定义
 * Game constants for Tetris game
 */

// 游戏基础配置
export const GAME_CONFIG = {
  // 游戏区域配置
  BOARD_WIDTH: 10, // 游戏板宽度（方块数）
  BOARD_HEIGHT: 20, // 游戏板高度（方块数）
  BLOCK_SIZE: 30, // 单个方块像素大小

  // 游戏性能配置
  TARGET_FPS: 60, // 目标帧率
  INITIAL_DROP_SPEED: 1000, // 初始下降速度（毫秒）
  SPEED_INCREASE_RATE: 50, // 每级速度增加量（毫秒减少）
  MIN_DROP_SPEED: 100, // 最小下降速度

  // 分数系统配置
  POINTS_PER_LINE: {
    1: 100, // 单行消除
    2: 300, // 双行消除
    3: 500, // 三行消除
    4: 800, // 四行消除（俄罗斯方块）
  },
  SOFT_DROP_POINTS: 1, // 软降每格得分
  HARD_DROP_POINTS: 2, // 硬降每格得分

  // 升级配置
  LINES_PER_LEVEL: 10, // 每级需要消除的行数
  MAX_LEVEL: 15, // 最大等级

  // 预览配置
  NEXT_PIECES_COUNT: 1, // 显示下一个方块数量

  // 本地存储键名
  STORAGE_KEYS: {
    HIGH_SCORE: "tetris_high_score",
    SETTINGS: "tetris_settings",
    STATISTICS: "tetris_statistics",
  },
};

// 游戏画布配置
export const CANVAS_CONFIG = {
  // 主游戏画布
  GAME_CANVAS: {
    WIDTH: GAME_CONFIG.BOARD_WIDTH * GAME_CONFIG.BLOCK_SIZE,
    HEIGHT: GAME_CONFIG.BOARD_HEIGHT * GAME_CONFIG.BLOCK_SIZE,
  },

  // 下一个方块预览画布
  NEXT_CANVAS: {
    WIDTH: 6 * GAME_CONFIG.BLOCK_SIZE,
    HEIGHT: 4 * GAME_CONFIG.BLOCK_SIZE,
  },
};

// 方块类型定义
export const TETROMINO_TYPES = {
  I: "I", // 长条形
  O: "O", // 正方形
  T: "T", // T字形
  S: "S", // S字形
  Z: "Z", // Z字形
  J: "J", // J字形
  L: "L", // L字形
};

// 方块形状定义（4x4网格中的位置）
export const TETROMINO_SHAPES = {
  [TETROMINO_TYPES.I]: [
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
    ],
  ],

  [TETROMINO_TYPES.O]: [
    [
      [0, 0, 0, 0],
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
    ],
  ],

  [TETROMINO_TYPES.T]: [
    [
      [0, 0, 0, 0],
      [0, 1, 0, 0],
      [1, 1, 1, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 1, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 1, 0],
      [0, 1, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 1, 0, 0],
      [1, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  ],

  [TETROMINO_TYPES.S]: [
    [
      [0, 0, 0, 0],
      [0, 1, 1, 0],
      [1, 1, 0, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 1, 0],
    ],
  ],

  [TETROMINO_TYPES.Z]: [
    [
      [0, 0, 0, 0],
      [1, 1, 0, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 0, 1, 0],
      [0, 1, 1, 0],
      [0, 1, 0, 0],
    ],
  ],

  [TETROMINO_TYPES.J]: [
    [
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [1, 1, 1, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 1, 1, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 1, 0],
      [0, 0, 1, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [1, 1, 0, 0],
    ],
  ],

  [TETROMINO_TYPES.L]: [
    [
      [0, 0, 0, 0],
      [0, 0, 1, 0],
      [1, 1, 1, 0],
      [0, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 1, 0],
    ],
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [1, 1, 1, 0],
      [1, 0, 0, 0],
    ],
    [
      [0, 0, 0, 0],
      [1, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  ],
};

// 方块颜色定义
export const TETROMINO_COLORS = {
  [TETROMINO_TYPES.I]: "#00F0F0", // 青色
  [TETROMINO_TYPES.O]: "#F0F000", // 黄色
  [TETROMINO_TYPES.T]: "#A000F0", // 紫色
  [TETROMINO_TYPES.S]: "#00F000", // 绿色
  [TETROMINO_TYPES.Z]: "#F00000", // 红色
  [TETROMINO_TYPES.J]: "#0000F0", // 蓝色
  [TETROMINO_TYPES.L]: "#F0A000", // 橙色
};

// 游戏状态枚举
export const GAME_STATES = {
  MENU: "menu", // 菜单状态
  PLAYING: "playing", // 游戏进行中
  PAUSED: "paused", // 暂停状态
  GAME_OVER: "game_over", // 游戏结束
  LEVEL_UP: "level_up", // 升级状态
};

// 移动方向枚举
export const DIRECTIONS = {
  LEFT: "left",
  RIGHT: "right",
  DOWN: "down",
  UP: "up", // 用于旋转
};

// 键盘控制映射
export const KEY_BINDINGS = {
  // 移动控制
  MOVE_LEFT: ["ArrowLeft", "KeyA"],
  MOVE_RIGHT: ["ArrowRight", "KeyD"],
  SOFT_DROP: ["ArrowDown", "KeyS"],
  HARD_DROP: ["Space"],

  // 旋转控制
  ROTATE_CLOCKWISE: ["ArrowUp", "KeyW", "KeyX"],
  ROTATE_COUNTERCLOCKWISE: ["KeyZ"],

  // 游戏控制
  PAUSE: ["KeyP", "Escape"],
  RESTART: ["KeyR"],

  // 辅助功能
  HOLD: ["KeyC", "Shift"], // 保留方块功能（可选）
};

// 音效事件类型
export const SOUND_EVENTS = {
  MOVE: "move",
  ROTATE: "rotate",
  DROP: "drop",
  LINE_CLEAR: "line_clear",
  TETRIS: "tetris",
  LEVEL_UP: "level_up",
  GAME_OVER: "game_over",
  PAUSE: "pause",
};

// 动画配置
export const ANIMATION_CONFIG = {
  // 行消除动画
  LINE_CLEAR_DURATION: 500, // 毫秒
  LINE_CLEAR_FLASH_COUNT: 3,

  // 方块锁定动画
  LOCK_DELAY: 500, // 方块锁定延迟

  // 等级提升动画
  LEVEL_UP_DURATION: 1000,

  // 游戏结束动画
  GAME_OVER_DURATION: 2000,
};

// 渲染配置
export const RENDER_CONFIG = {
  // 网格线配置
  GRID_LINE_COLOR: "#333333",
  GRID_LINE_WIDTH: 1,
  GRID_ENABLED: true,

  // 方块边框配置
  BLOCK_BORDER_COLOR: "#000000",
  BLOCK_BORDER_WIDTH: 1,

  // 阴影方块配置
  GHOST_BLOCK_ALPHA: 0.3,
  GHOST_BLOCK_ENABLED: true,

  // 背景配置
  BACKGROUND_COLOR: "#000000",

  // 文字配置
  FONT_FAMILY: "Arial, sans-serif",
  FONT_SIZE: {
    SMALL: 12,
    MEDIUM: 16,
    LARGE: 24,
    XLARGE: 32,
  },
};

// 调试配置
export const DEBUG_CONFIG = {
  ENABLED: false, // 是否启用调试模式
  SHOW_FPS: false, // 显示FPS
  SHOW_GRID_COORDINATES: false, // 显示网格坐标
  LOG_GAME_EVENTS: false, // 记录游戏事件
  COLLISION_DETECTION_VISUAL: false, // 可视化碰撞检测
};

// 方块类型数组（用于随机生成）
export const TETROMINO_TYPES_ARRAY = Object.values(TETROMINO_TYPES);

// 工具函数：获取随机方块类型
export function getRandomTetrominoType() {
  const randomIndex = Math.floor(Math.random() * TETROMINO_TYPES_ARRAY.length);
  return TETROMINO_TYPES_ARRAY[randomIndex];
}

// 工具函数：计算等级下降速度
export function calculateDropSpeed(level) {
  const speed =
    GAME_CONFIG.INITIAL_DROP_SPEED -
    (level - 1) * GAME_CONFIG.SPEED_INCREASE_RATE;
  return Math.max(speed, GAME_CONFIG.MIN_DROP_SPEED);
}

// 工具函数：计算分数
export function calculateScore(
  linesCleared,
  level,
  softDropDistance = 0,
  hardDropDistance = 0
) {
  let score = 0;

  // 行消除得分
  if (linesCleared > 0) {
    score += GAME_CONFIG.POINTS_PER_LINE[linesCleared] * level;
  }

  // 下降得分
  score += softDropDistance * GAME_CONFIG.SOFT_DROP_POINTS;
  score += hardDropDistance * GAME_CONFIG.HARD_DROP_POINTS;

  return score;
}

// 工具函数：检查是否升级
export function shouldLevelUp(totalLines, currentLevel) {
  const targetLines = currentLevel * GAME_CONFIG.LINES_PER_LEVEL;
  return totalLines >= targetLines && currentLevel < GAME_CONFIG.MAX_LEVEL;
}
