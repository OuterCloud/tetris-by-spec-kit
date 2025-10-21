# Data Model: 俄罗斯方块游戏

**Created**: 2025-10-21  
**Purpose**: 定义游戏核心数据结构和关系

## Core Entities

### Tetromino (方块)

**Description**: 俄罗斯方块游戏中的基本可控单元

**Fields**:

- `type`: string - 方块类型 ('I', 'O', 'T', 'S', 'Z', 'J', 'L')
- `x`: number - 当前 X 坐标（网格单位）
- `y`: number - 当前 Y 坐标（网格单位）
- `rotation`: number - 旋转状态 (0, 1, 2, 3 对应 0°, 90°, 180°, 270°)
- `color`: string - 方块颜色（CSS 颜色值）
- `shape`: number[][] - 当前旋转状态下的形状矩阵

**Validation Rules**:

- type 必须是 7 种标准方块类型之一
- x, y 必须在游戏区域范围内
- rotation 必须是 0-3 的整数
- shape 矩阵必须是 4x4，值为 0 或 1

**State Transitions**:

- 创建 → 下落中 → 固定
- 下落中可以执行移动、旋转操作
- 固定后不可修改

### GameBoard (游戏区域)

**Description**: 游戏的主要区域，存储已固定的方块

**Fields**:

- `width`: number - 宽度（默认 10 格）
- `height`: number - 高度（默认 20 格）
- `grid`: number[][] - 网格数据，0 表示空，1-7 表示不同颜色的方块
- `filledLines`: number[] - 当前填满的行号列表

**Validation Rules**:

- width 和 height 必须为正整数
- grid 数组必须对应 width×height 大小
- grid 值必须在 0-7 范围内

**Relationships**:

- 包含多个已固定的方块片段
- 与当前活动方块交互进行碰撞检测

### GameState (游戏状态)

**Description**: 管理整个游戏的状态和流程

**Fields**:

- `status`: string - 游戏状态 ('menu', 'playing', 'paused', 'gameOver')
- `score`: number - 当前分数
- `level`: number - 当前关卡等级
- `linesCleared`: number - 已消除的总行数
- `currentTetromino`: Tetromino - 当前控制的方块
- `nextTetromino`: Tetromino - 下一个方块
- `board`: GameBoard - 游戏区域
- `dropTimer`: number - 自动下落计时器
- `inputBuffer`: object[] - 输入缓冲区

**Validation Rules**:

- status 必须是有效的游戏状态之一
- score, level, linesCleared 必须为非负整数
- dropTimer 必须为正数
- 关卡等级影响下落速度

**State Transitions**:

- menu → playing: 开始游戏
- playing ⇄ paused: 暂停/继续
- playing → gameOver: 游戏结束
- gameOver → menu: 重新开始

### ScoreSystem (分数系统)

**Description**: 处理分数计算和关卡升级逻辑

**Fields**:

- `baseLineScore`: number[] - 不同行数的基础分数 [40, 100, 300, 1200]
- `levelMultiplier`: number - 关卡分数倍数（level + 1）
- `levelUpLines`: number - 升级所需消除行数（每 10 行升一级）

**Validation Rules**:

- 分数计算必须基于标准俄罗斯方块规则
- 关卡升级必须是确定性的

**Relationships**:

- 依赖于 GameState 的当前关卡和消除行数
- 影响方块下落速度

## Entity Relationships

```
GameState (1) ─── contains ──→ (1) GameBoard
    │
    ├── manages ──→ (1) Tetromino (current)
    │
    ├── previews ──→ (1) Tetromino (next)
    │
    └── calculates ──→ (1) ScoreSystem

GameBoard (1) ─── detects collision with ──→ (1) Tetromino

ScoreSystem ─── updates ──→ GameState.score
             └── triggers ──→ GameState.level
```

## Data Flow

1. **游戏初始化**: 创建 GameState → 初始化 GameBoard → 生成第一个和下一个 Tetromino
2. **游戏循环**: 更新 Tetromino 位置 → 检测碰撞 → 处理行消除 → 更新分数 → 生成新方块
3. **状态持久化**: GameState.score → localStorage
4. **输入处理**: 键盘事件 → 输入缓冲区 → Tetromino 操作 → GameBoard 更新

## Performance Considerations

- GameBoard.grid 使用二维数组，支持 O(1)访问
- 行消除检测复杂度 O(height)，可接受
- 使用对象池管理 Tetromino 实例，避免频繁 GC
- 状态更新使用增量更新，避免全量拷贝
