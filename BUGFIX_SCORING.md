# 暂停按钮导致分数异常增加 - Bug 修复报告

## 🐛 问题描述

### 症状

1. **第一次暂停**：分数从 0 变成 2
2. **之后每次继续/暂停**：分数 +1

### 复现步骤

1. 点击"开始游戏"或"重新开始"
2. 点击"暂停"按钮
3. 观察分数变化
4. 点击"继续"，再次暂停
5. 每次暂停/继续循环，分数都会增加

---

## 🔍 根本原因分析

### 问题 1: `moveCurrentPieceDown()` 对所有调用都加分

```javascript
// ❌ 原代码
moveCurrentPieceDown() {
  // ...
  this.currentPiece.moveDown();
  this.scoreSystem.addSoftDropPoints(1);  // 所有调用都加分！
  // ...
}
```

这个方法被三个地方调用：

1. **游戏循环的自动下落**：`update()` → `moveCurrentPieceDown()` → +1 分 ❌
2. **硬降循环**：`hardDropCurrentPiece()` → `while (moveCurrentPieceDown())` → 每格 +1 分 ❌
3. **用户按下方向键**：`handleGameAction('softDrop')` → `moveCurrentPieceDown()` → +1 分 ✅

**只有第 3 种情况应该加分，但原代码对所有情况都加分了！**

### 问题 2: 计时器重置逻辑

之前的修复虽然添加了 `lastDropTime !== 0` 检查，但在游戏运行后，暂停/继续仍会触发自动下落：

```javascript
// 时间线示例
startNewGame()           → lastDropTime = 0
update(1000)            → lastDropTime = 1000 (初始化)
update(2000)            → timeSince = 1000 ≥ dropSpeed → 自动下落 +1 分 ❌
pauseGame()             → lastDropTime = 2500 (重置)
resumeGame()            → lastDropTime = 3000 (重置)
update(4000)            → timeSince = 1000 ≥ dropSpeed → 再次自动下落 +1 分 ❌
```

---

## ✅ 修复方案

### 方案 1: 添加 `isAutomatic` 参数区分调用场景

```javascript
// ✅ 新代码
moveCurrentPieceDown(isAutomatic = false) {
  // ...
  this.currentPiece.moveDown();

  // 只在非自动下落时（用户按下键时）才给软降分
  if (!isAutomatic) {
    this.scoreSystem.addSoftDropPoints(1);
  }
  // ...
}
```

### 方案 2: 更新所有调用点

1. **自动下落**：`moveCurrentPieceDown(true)` → 不加分 ✅
2. **硬降循环**：`moveCurrentPieceDown(true)` → 不加软降分，只加硬降分 ✅
3. **用户软降**：`moveCurrentPieceDown(false)` 或 `moveCurrentPieceDown()` → 加软降分 ✅

### 方案 3: 暂停/继续时的计时器保护

```javascript
pauseGame() {
  // 只有当游戏已经开始运行时才重置计时器
  if (this.lastDropTime !== 0) {
    const now = performance.now();
    this.lastDropTime = now;
    this.lastUpdateTime = now;
  }
}

resumeGame() {
  // 同样的逻辑
  if (this.lastDropTime !== 0) {
    const now = performance.now();
    this.lastDropTime = now;
    this.lastUpdateTime = now;
  }
}
```

---

## 📝 修改文件清单

### `src/models/game-state.js`

#### 修改 1: `moveCurrentPieceDown()` 方法签名

- 添加 `isAutomatic` 参数（默认 `false`）
- 只在 `!isAutomatic` 时调用 `addSoftDropPoints(1)`
- 添加 debug 日志

#### 修改 2: `update()` 中的自动下落

```javascript
const moved = this.moveCurrentPieceDown(true); // 不加分
```

#### 修改 3: `hardDropCurrentPiece()` 中的循环

```javascript
while (this.moveCurrentPieceDown(true)) {
  // 不加软降分
  dropDistance++;
}
```

#### 修改 4: `pauseGame()` 和 `resumeGame()`

- 添加 `lastDropTime !== 0` 检查
- 防止在游戏刚开始时重置计时器

---

## 🧪 测试验证

### 测试用例 1: 立即暂停（游戏刚开始）

```
步骤：
1. 点击"开始游戏"
2. **立即**点击"暂停"（在方块自动下落前）
3. 点击"继续"

预期结果：
- 暂停时分数保持 0 ✅
- 继续后分数保持 0 ✅
```

### 测试用例 2: 延迟暂停（方块已下落）

```
步骤：
1. 点击"开始游戏"
2. 等待方块自动下落几次
3. 点击"暂停"
4. 点击"继续"

预期结果：
- 暂停时分数不变 ✅
- 继续后分数不变 ✅
```

### 测试用例 3: 用户主动软降

```
步骤：
1. 点击"开始游戏"
2. 按住 ↓ 方向键或 S 键
3. 观察分数

预期结果：
- 每按一次方向键，分数 +1 ✅
```

### 测试用例 4: 硬降（空格键）

```
步骤：
1. 点击"开始游戏"
2. 按空格键硬降
3. 观察分数

预期结果：
- 分数 = 硬降距离 × 2（硬降分）✅
- 不包含软降分 ✅
```

---

## 🎯 得分规则（正确实现）

| 操作                | 得分规则       | 实现                                             |
| ------------------- | -------------- | ------------------------------------------------ |
| 自动下落            | 0 分           | `moveCurrentPieceDown(true)`                     |
| 用户软降（↓ 键）    | 1 分/格        | `moveCurrentPieceDown(false)`                    |
| 用户硬降（空格）    | 2 分/格        | `hardDropCurrentPiece()` → `addHardDropPoints()` |
| 消除 1 行           | 100 分 × level | `addLineClearPoints()`                           |
| 消除 2 行           | 300 分 × level | `addLineClearPoints()`                           |
| 消除 3 行           | 500 分 × level | `addLineClearPoints()`                           |
| 消除 4 行（Tetris） | 800 分 × level | `addLineClearPoints()`                           |

---

## 📊 调试日志输出

修复后的代码包含详细的 debug 日志：

```javascript
// 自动下落
[DEBUG] Auto-drop triggered!
[DEBUG] Auto-drop attempted. Success: true

// 用户软降
[DEBUG] Soft drop scored +1. isAutomatic: false

// 硬降
[DEBUG] Hard drop scored. Distance: 5 Points: 10

// 状态检查
[DEBUG] moveCurrentPieceDown blocked - state: PAUSED hasPiece: true
[DEBUG] hardDrop blocked - state: PAUSED
```

打开浏览器控制台可以看到这些日志，方便调试。

---

## 🚀 部署说明

1. 刷新浏览器页面清除缓存
2. 按 F12 打开开发者工具
3. 切换到 Console 标签查看日志
4. 测试上述用例

---

## 📅 修复历史

- **2025-10-21**: 初次发现问题（背景音乐重启后不播放）
- **2025-10-21**: 修复音频问题后发现暂停导致分数 +1
- **2025-10-21**: 修复 UI 手势冲突和计时器重置
- **2025-10-21**: 发现"重新开始后暂停 +2 分"问题
- **2025-10-21**: 添加 `lastDropTime !== 0` 检查
- **2025-10-21**: 最终修复 - 区分自动下落和用户软降 ✅

---

## 🔗 相关提交

1. `fix: reset drop/update timers on pause to avoid accidental auto-drop scoring`
2. `fix: ignore touch gestures that start on UI controls`
3. `fix: prevent timer reset when pausing immediately after game start`
4. `fix: distinguish automatic drop from user soft drop to prevent incorrect scoring` ⭐

---

## ✨ 总结

这个 bug 的根本原因是**没有区分不同场景下的方块下落**：

- 自动下落（游戏循环）不应该得分
- 硬降内部循环不应该累积软降分
- 只有用户主动按下方向键时才应该获得软降分

修复后的代码通过 `isAutomatic` 参数清晰地表达了这种语义，并且添加了详细的日志便于调试。

**现在请测试并验证！** 🎮
