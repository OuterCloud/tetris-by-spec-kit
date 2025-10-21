# Game Engine API Contract

**Version**: 1.0  
**Created**: 2025-10-21  
**Purpose**: 定义俄罗斯方块游戏引擎的核心接口

## GameEngine Interface

### Methods

#### `startGame(): void`

开始新游戏或重新开始游戏

- **Input**: 无
- **Output**: 无
- **Side Effects**: 重置游戏状态，初始化游戏区域，生成第一个方块

#### `pauseGame(): void`

暂停当前游戏

- **Input**: 无
- **Output**: 无
- **Precondition**: 游戏状态为 'playing'
- **Side Effects**: 游戏状态改为 'paused'，停止自动下落

#### `resumeGame(): void`

恢复暂停的游戏

- **Input**: 无
- **Output**: 无
- **Precondition**: 游戏状态为 'paused'
- **Side Effects**: 游戏状态改为 'playing'，恢复自动下落

#### `moveTetromino(direction: string): boolean`

移动当前方块

- **Input**: direction ('left', 'right', 'down')
- **Output**: boolean - 移动是否成功
- **Validation**: direction 必须是有效值
- **Side Effects**: 如果有效，更新方块位置

#### `rotateTetromino(): boolean`

旋转当前方块

- **Input**: 无
- **Output**: boolean - 旋转是否成功
- **Side Effects**: 如果有效，更新方块旋转状态

#### `dropTetromino(): void`

硬降当前方块

- **Input**: 无
- **Output**: 无
- **Side Effects**: 方块立即落到最低可能位置，固定并生成新方块

#### `getGameState(): GameState`

获取当前游戏状态

- **Input**: 无
- **Output**: GameState 对象的深拷贝
- **Validation**: 返回的状态不能被外部修改

#### `on(event: string, callback: Function): void`

注册事件监听器

- **Input**: event 名称和回调函数
- **Output**: 无
- **Events**: 'scoreUpdate', 'levelUp', 'lineCleared', 'gameOver'

## Renderer Interface

### Methods

#### `render(gameState: GameState): void`

渲染游戏状态到 Canvas

- **Input**: GameState 对象
- **Output**: 无
- **Performance**: 必须在 16ms 内完成（60fps 要求）
- **Side Effects**: 更新 Canvas 显示

#### `renderGameBoard(board: GameBoard): void`

渲染游戏区域

- **Input**: GameBoard 对象
- **Output**: 无
- **Details**: 绘制已固定的方块和网格线

#### `renderTetromino(tetromino: Tetromino): void`

渲染当前方块

- **Input**: Tetromino 对象
- **Output**: 无
- **Details**: 绘制方块的当前位置和形状

#### `renderUI(gameState: GameState): void`

渲染用户界面元素

- **Input**: GameState 对象
- **Output**: 无
- **Details**: 显示分数、关卡、下一方块预览等

#### `renderAnimation(type: string, data: object): Promise<void>`

播放动画效果

- **Input**: 动画类型和相关数据
- **Output**: Promise，动画完成时 resolve
- **Types**: 'lineClear', 'gameOver', 'levelUp'

## InputHandler Interface

### Methods

#### `bindControls(): void`

绑定键盘控制

- **Input**: 无
- **Output**: 无
- **Side Effects**: 添加键盘事件监听器

#### `unbindControls(): void`

解绑控制

- **Input**: 无
- **Output**: 无
- **Side Effects**: 移除键盘事件监听器

#### `setKeyMap(keyMap: object): void`

设置键位映射

- **Input**: 键位映射对象
- **Output**: 无
- **Default**: {left: 'ArrowLeft', right: 'ArrowRight', down: 'ArrowDown', rotate: 'ArrowUp', drop: 'Space', pause: 'Escape'}

#### `enableInput(): void`

启用输入处理

- **Input**: 无
- **Output**: 无

#### `disableInput(): void`

禁用输入处理

- **Input**: 无
- **Output**: 无

## StorageService Interface

### Methods

#### `saveHighScore(score: number): void`

保存最高分

- **Input**: score 数值
- **Output**: 无
- **Storage**: localStorage
- **Key**: 'tetris-high-score'

#### `getHighScore(): number`

获取最高分

- **Input**: 无
- **Output**: number - 最高分，如果没有则返回 0
- **Storage**: localStorage

#### `saveSettings(settings: object): void`

保存游戏设置

- **Input**: 设置对象
- **Output**: 无
- **Storage**: localStorage
- **Key**: 'tetris-settings'

#### `getSettings(): object`

获取游戏设置

- **Input**: 无
- **Output**: 设置对象，如果没有则返回默认设置
- **Storage**: localStorage

## Error Handling

所有方法都应该：

- 优雅处理无效输入
- 在错误情况下保持游戏状态一致性
- 提供有意义的错误消息
- 不抛出未捕获的异常

## Performance Requirements

- 游戏循环必须保持 60fps
- 输入响应延迟 < 100ms
- 内存使用保持稳定（无内存泄漏）
- 渲染调用优化（脏矩形更新）
