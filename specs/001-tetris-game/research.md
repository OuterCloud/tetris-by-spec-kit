# Research: 俄罗斯方块游戏技术调研

**Created**: 2025-10-21  
**Purpose**: 解决技术实现中的关键决策和最佳实践

## JavaScript 游戏引擎架构

**Decision**: 使用基于 Canvas 2D 的自定义游戏引擎  
**Rationale**:

- Canvas 2D 提供足够的性能满足 2D 方块游戏需求
- 自定义引擎保持代码简洁，避免外部依赖
- 便于精确控制渲染和动画时序
- 浏览器兼容性好

**Alternatives considered**:

- WebGL: 过于复杂，性能收益不明显
- 第三方引擎(Phaser, PixiJS): 增加复杂度和包大小
- SVG: 性能不足以支持流畅动画

## 游戏循环设计

**Decision**: 使用 requestAnimationFrame + 固定时间步长的混合模式  
**Rationale**:

- requestAnimationFrame 确保与显示器刷新率同步
- 固定时间步长保证游戏逻辑的一致性
- 支持变帧率设备的稳定体验

**Alternatives considered**:

- setTimeout/setInterval: 不如 requestAnimationFrame 流畅
- 纯固定时间步长: 在低性能设备上可能卡顿
- 纯变时间步长: 游戏逻辑可能不稳定

## 状态管理模式

**Decision**: 采用简单的状态机模式  
**Rationale**:

- 游戏状态相对简单（开始、游戏中、暂停、结束）
- 状态转换清晰明确
- 易于调试和维护

**Alternatives considered**:

- Redux 等复杂状态管理: 对于简单游戏过于重量级
- 全局变量: 不利于测试和维护
- 事件驱动: 增加复杂度，收益不明显

## 碰撞检测算法

**Decision**: 基于网格的像素级碰撞检测  
**Rationale**:

- 俄罗斯方块是基于网格的游戏，天然适合
- 算法简单高效，O(1)复杂度
- 易于实现旋转和移动检测

**Alternatives considered**:

- 边界框检测: 精度不够
- 分离轴定理: 过于复杂
- 物理引擎: 不适合这种离散游戏

## 性能优化策略

**Decision**:

1. 使用离屏 Canvas 预渲染静态元素
2. 只重绘变化区域（脏矩形技术）
3. 对象池模式管理方块实例

**Rationale**:

- 减少 Canvas 绘制调用次数
- 避免不必要的内存分配
- 保持 60fps 稳定帧率

**Alternatives considered**:

- 全屏重绘: 性能浪费
- WebWorkers: 对于简单游戏增加复杂度
- CSS 动画: 无法精确控制游戏逻辑

## 数据持久化方案

**Decision**: 使用 localStorage 存储游戏数据  
**Rationale**:

- 无需服务器支持
- 数据量小（仅最高分和设置）
- 浏览器兼容性好
- 简单可靠

**Alternatives considered**:

- IndexedDB: 对于简单数据过于复杂
- Cookies: 数据大小限制
- 云存储: 增加网络依赖
- SessionStorage: 数据不持久
