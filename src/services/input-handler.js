/**
 * 俄罗斯方块 - 输入处理器服务
 * 管理键盘输入、触摸输入和游戏控制
 */

import { KEY_BINDINGS, GAME_STATES } from "../utils/constants.js";

export class InputHandler {
  /**
   * 创建输入处理器实例
   */
  constructor() {
    // 当前按键状态
    this.pressedKeys = new Set();
    this.keyStates = new Map();

    // 事件回调
    this.callbacks = new Map();

    // 重复按键处理
    this.repeatConfig = {
      initialDelay: 300, // 首次重复延迟（毫秒）
      repeatRate: 50, // 重复间隔（毫秒）
      enabledKeys: ["ArrowDown"], // 只支持下键重复
      // 不同动作的重复配置
      actionConfig: {
        moveLeft: { initialDelay: 250, repeatRate: 120 }, // 左移动稍慢
        moveRight: { initialDelay: 250, repeatRate: 120 }, // 右移动稍慢
        softDrop: { initialDelay: 200, repeatRate: 50 }, // 下落保持快速
      },
    };

    // 按键时间记录
    this.keyTimers = new Map();

    // 触摸支持
    this.touchState = {
      startX: 0,
      startY: 0,
      currentX: 0,
      currentY: 0,
      isActive: false,
      swipeThreshold: 50, // 滑动阈值
      startTarget: null,
    };

    // 游戏手柄支持
    this.gamepadState = {
      connected: false,
      index: -1,
      lastButtonState: new Map(),
      deadZone: 0.3,
    };

    // 输入历史记录（用于组合键检测）
    this.inputHistory = [];
    this.maxHistoryLength = 10;

    // 事件监听器引用（用于正确销毁）
    this.eventListeners = {
      keydown: null,
      keyup: null,
      blur: null,
      touchstart: null,
      touchmove: null,
      touchend: null,
      gamepadconnected: null,
      gamepaddisconnected: null,
    };

    this.initialize();
  }

  /**
   * 初始化输入处理器
   */
  initialize() {
    this.bindKeyboardEvents();
    this.bindTouchEvents();
    this.bindGamepadEvents();
    console.log("输入处理器初始化完成");
  }

  /**
   * 绑定键盘事件
   */
  bindKeyboardEvents() {
    // 避免重复绑定
    if (this.eventListeners.keydown) {
      return;
    }

    // 键盘按下事件
    this.eventListeners.keydown = (event) => {
      this.handleKeyDown(event);
    };
    document.addEventListener("keydown", this.eventListeners.keydown);

    // 键盘松开事件
    this.eventListeners.keyup = (event) => {
      this.handleKeyUp(event);
    };
    document.addEventListener("keyup", this.eventListeners.keyup);

    // 页面失去焦点时清空按键状态
    this.eventListeners.blur = () => {
      this.clearAllKeys();
    };
    window.addEventListener("blur", this.eventListeners.blur);
  }

  /**
   * 绑定触摸事件
   */
  bindTouchEvents() {
    // 避免重复绑定
    if (this.eventListeners.touchstart) {
      return;
    }

    // 触摸开始
    this.eventListeners.touchstart = (event) => {
      this.handleTouchStart(event);
    };
    document.addEventListener("touchstart", this.eventListeners.touchstart, {
      passive: false,
    });

    // 触摸移动
    this.eventListeners.touchmove = (event) => {
      this.handleTouchMove(event);
    };
    document.addEventListener("touchmove", this.eventListeners.touchmove, {
      passive: false,
    });

    // 触摸结束
    this.eventListeners.touchend = (event) => {
      this.handleTouchEnd(event);
    };
    document.addEventListener("touchend", this.eventListeners.touchend, {
      passive: false,
    });
  }

  /**
   * 绑定游戏手柄事件
   */
  bindGamepadEvents() {
    // 避免重复绑定
    if (this.eventListeners.gamepadconnected) {
      return;
    }

    this.eventListeners.gamepadconnected = (event) => {
      this.handleGamepadConnected(event);
    };
    window.addEventListener(
      "gamepadconnected",
      this.eventListeners.gamepadconnected
    );

    this.eventListeners.gamepaddisconnected = (event) => {
      this.handleGamepadDisconnected(event);
    };
    window.addEventListener(
      "gamepaddisconnected",
      this.eventListeners.gamepaddisconnected
    );
  }

  /**
   * 处理键盘按下事件
   * @param {KeyboardEvent} event - 键盘事件
   */
  handleKeyDown(event) {
    const key = event.code || event.key;

    // 防止浏览器默认行为
    if (this.shouldPreventDefault(key)) {
      event.preventDefault();
    }

    // 检查是否已经按下（避免重复触发）
    if (this.pressedKeys.has(key)) {
      return;
    }

    // 记录按键状态
    this.pressedKeys.add(key);
    this.keyStates.set(key, {
      pressed: true,
      timePressed: Date.now(),
      repeated: false,
    });

    // 添加到输入历史
    this.addToInputHistory("keydown", key);

    // 触发按键事件
    this.triggerKeyEvent(key, "down");

    // 设置重复按键定时器
    if (this.repeatConfig.enabledKeys.includes(key)) {
      this.setupKeyRepeat(key);
    }
  }

  /**
   * 处理键盘松开事件
   * @param {KeyboardEvent} event - 键盘事件
   */
  handleKeyUp(event) {
    const key = event.code || event.key;

    // 移除按键状态
    this.pressedKeys.delete(key);
    this.keyStates.delete(key);

    // 清除重复定时器
    this.clearKeyRepeat(key);

    // 添加到输入历史
    this.addToInputHistory("keyup", key);

    // 触发按键事件
    this.triggerKeyEvent(key, "up");
  }

  /**
   * 处理触摸开始事件
   * @param {TouchEvent} event - 触摸事件
   */
  handleTouchStart(event) {
    if (event.touches.length === 1) {
      const touch = event.touches[0];
      this.touchState.isActive = true;
      this.touchState.startX = touch.clientX;
      this.touchState.startY = touch.clientY;
      this.touchState.currentX = touch.clientX;
      this.touchState.currentY = touch.clientY;
      // 记录起始元素，避免点击 UI 控件时触发游戏手势（例如暂停按钮触发 hardDrop）
      try {
        this.touchState.startTarget = event.target || touch.target || null;
      } catch (e) {
        this.touchState.startTarget = null;
      }
    }
  }

  /**
   * 处理触摸移动事件
   * @param {TouchEvent} event - 触摸事件
   */
  handleTouchMove(event) {
    if (this.touchState.isActive && event.touches.length === 1) {
      const touch = event.touches[0];
      this.touchState.currentX = touch.clientX;
      this.touchState.currentY = touch.clientY;
    }
  }

  /**
   * 处理触摸结束事件
   * @param {TouchEvent} event - 触摸事件
   */
  handleTouchEnd(event) {
    if (this.touchState.isActive) {
      this.processTouchGesture();
      this.touchState.isActive = false;
    }
  }

  /**
   * 处理游戏手柄连接
   * @param {GamepadEvent} event - 游戏手柄事件
   */
  handleGamepadConnected(event) {
    this.gamepadState.connected = true;
    this.gamepadState.index = event.gamepad.index;
    console.log("游戏手柄已连接:", event.gamepad.id);
  }

  /**
   * 处理游戏手柄断开
   * @param {GamepadEvent} event - 游戏手柄事件
   */
  handleGamepadDisconnected(event) {
    this.gamepadState.connected = false;
    this.gamepadState.index = -1;
    console.log("游戏手柄已断开");
  }

  /**
   * 处理触摸手势
   */
  processTouchGesture() {
    // 如果触摸起始于交互式 UI（按钮、链接、具有 role="button" 的元素等），忽略游戏手势处理
    const startTarget = this.touchState.startTarget;
    if (startTarget) {
      try {
        if (
          startTarget.tagName === "BUTTON" ||
          startTarget.closest(
            'button, [role="button"], a, input, .control, .ui-button'
          )
        ) {
          // 重置并返回，不触发游戏手势
          this.touchState.startTarget = null;
          return;
        }
      } catch (e) {
        // ignore
      }
    }
    const deltaX = this.touchState.currentX - this.touchState.startX;
    const deltaY = this.touchState.currentY - this.touchState.startY;
    const threshold = this.touchState.swipeThreshold;

    // 水平滑动
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > threshold) {
      if (deltaX > 0) {
        this.emit("gameAction", "moveRight");
      } else {
        this.emit("gameAction", "moveLeft");
      }
    }
    // 垂直滑动
    else if (Math.abs(deltaY) > threshold) {
      if (deltaY > 0) {
        this.emit("gameAction", "softDrop");
      } else {
        this.emit("gameAction", "rotate");
      }
    }
    // 点击（短距离移动）
    else if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
      this.emit("gameAction", "hardDrop");
    }
  }

  /**
   * 触发按键事件
   * @param {string} key - 按键代码
   * @param {string} type - 事件类型 ('down' | 'up')
   */
  triggerKeyEvent(key, type) {
    // 映射按键到游戏动作
    const action = this.mapKeyToAction(key);

    if (
      action &&
      (type === "down" || (type === "repeat" && action === "softDrop"))
    ) {
      this.emit("gameAction", action);
    }

    // 触发原始按键事件
    this.emit("keyEvent", { key, type });
  }

  /**
   * 映射按键到游戏动作
   * @param {string} key - 按键代码
   * @returns {string|null} 游戏动作
   */
  mapKeyToAction(key) {
    // 检查每个动作的按键绑定
    for (const [action, keys] of Object.entries(KEY_BINDINGS)) {
      if (keys.includes(key)) {
        return this.convertActionName(action);
      }
    }
    return null;
  }

  /**
   * 转换动作名称为统一格式
   * @param {string} action - 原始动作名
   * @returns {string} 转换后的动作名
   */
  convertActionName(action) {
    const actionMap = {
      MOVE_LEFT: "moveLeft",
      MOVE_RIGHT: "moveRight",
      SOFT_DROP: "softDrop",
      HARD_DROP: "hardDrop",
      ROTATE_CLOCKWISE: "rotate",
      ROTATE_COUNTERCLOCKWISE: "rotateCounterclockwise",
      PAUSE: "pause",
      RESTART: "restart",
      HOLD: "hold",
    };

    return actionMap[action] || action.toLowerCase();
  }

  /**
   * 设置按键重复定时器
   * @param {string} key - 按键代码
   */
  setupKeyRepeat(key) {
    // 清除现有定时器
    this.clearKeyRepeat(key);

    // 获取按键对应的动作
    const action = this.mapKeyToAction(key);

    // 根据动作选择配置
    const config = this.repeatConfig.actionConfig[action] || {
      initialDelay: this.repeatConfig.initialDelay,
      repeatRate: this.repeatConfig.repeatRate,
    };

    // 设置初始延迟定时器
    const initialTimer = setTimeout(() => {
      // 设置重复定时器
      const repeatTimer = setInterval(() => {
        if (this.pressedKeys.has(key)) {
          this.triggerKeyEvent(key, "repeat");

          // 标记为重复按键
          const keyState = this.keyStates.get(key);
          if (keyState) {
            keyState.repeated = true;
          }
        } else {
          this.clearKeyRepeat(key);
        }
      }, config.repeatRate);

      // 保存重复定时器引用
      if (this.keyTimers.has(key)) {
        this.keyTimers.get(key).repeatTimer = repeatTimer;
      }
    }, config.initialDelay);

    // 保存定时器引用
    this.keyTimers.set(key, {
      initialTimer,
      repeatTimer: null,
    });
  }

  /**
   * 清除按键重复定时器
   * @param {string} key - 按键代码
   */
  clearKeyRepeat(key) {
    const timers = this.keyTimers.get(key);
    if (timers) {
      if (timers.initialTimer) {
        clearTimeout(timers.initialTimer);
      }
      if (timers.repeatTimer) {
        clearInterval(timers.repeatTimer);
      }
      this.keyTimers.delete(key);
    }
  }

  /**
   * 更新游戏手柄状态
   */
  updateGamepad() {
    if (!this.gamepadState.connected) return;

    const gamepads = navigator.getGamepads();
    const gamepad = gamepads[this.gamepadState.index];

    if (!gamepad) return;

    // 检查按钮状态
    this.checkGamepadButtons(gamepad);

    // 检查摇杆状态
    this.checkGamepadAxes(gamepad);
  }

  /**
   * 检查游戏手柄按钮
   * @param {Gamepad} gamepad - 游戏手柄对象
   */
  checkGamepadButtons(gamepad) {
    gamepad.buttons.forEach((button, index) => {
      const wasPressed = this.gamepadState.lastButtonState.get(index) || false;
      const isPressed = button.pressed;

      if (isPressed && !wasPressed) {
        // 按钮按下
        this.handleGamepadButton(index, "down");
      } else if (!isPressed && wasPressed) {
        // 按钮松开
        this.handleGamepadButton(index, "up");
      }

      this.gamepadState.lastButtonState.set(index, isPressed);
    });
  }

  /**
   * 检查游戏手柄摇杆
   * @param {Gamepad} gamepad - 游戏手柄对象
   */
  checkGamepadAxes(gamepad) {
    const leftStickX = gamepad.axes[0];
    const leftStickY = gamepad.axes[1];
    const deadZone = this.gamepadState.deadZone;

    // 水平移动
    if (leftStickX > deadZone) {
      this.emit("gameAction", "moveRight");
    } else if (leftStickX < -deadZone) {
      this.emit("gameAction", "moveLeft");
    }

    // 垂直移动
    if (leftStickY > deadZone) {
      this.emit("gameAction", "softDrop");
    }
  }

  /**
   * 处理游戏手柄按钮
   * @param {number} buttonIndex - 按钮索引
   * @param {string} type - 事件类型
   */
  handleGamepadButton(buttonIndex, type) {
    const buttonActionMap = {
      0: "rotate", // A按钮
      1: "hold", // B按钮
      2: "hardDrop", // X按钮
      3: "pause", // Y按钮
      9: "restart", // 开始按钮
      12: "moveUp", // 方向键上
      13: "softDrop", // 方向键下
      14: "moveLeft", // 方向键左
      15: "moveRight", // 方向键右
    };

    const action = buttonActionMap[buttonIndex];
    if (action && type === "down") {
      this.emit("gameAction", action);
    }
  }

  /**
   * 添加输入到历史记录
   * @param {string} type - 输入类型
   * @param {string} input - 输入内容
   */
  addToInputHistory(type, input) {
    const historyItem = {
      type,
      input,
      timestamp: Date.now(),
    };

    this.inputHistory.push(historyItem);

    // 限制历史记录长度
    if (this.inputHistory.length > this.maxHistoryLength) {
      this.inputHistory.shift();
    }
  }

  /**
   * 检查是否应该阻止默认行为
   * @param {string} key - 按键代码
   * @returns {boolean} 是否阻止默认行为
   */
  shouldPreventDefault(key) {
    const gameKeys = [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Space",
      "KeyW",
      "KeyA",
      "KeyS",
      "KeyD",
      "KeyP",
      "KeyR",
      "KeyC",
      "KeyZ",
      "KeyX",
      "Escape",
    ];

    return gameKeys.includes(key);
  }

  /**
   * 清空所有按键状态
   */
  clearAllKeys() {
    this.pressedKeys.clear();
    this.keyStates.clear();

    // 清除所有定时器
    for (const key of this.keyTimers.keys()) {
      this.clearKeyRepeat(key);
    }
  }

  /**
   * 检查按键是否按下
   * @param {string} key - 按键代码
   * @returns {boolean} 是否按下
   */
  isKeyPressed(key) {
    return this.pressedKeys.has(key);
  }

  /**
   * 获取按键状态
   * @param {string} key - 按键代码
   * @returns {Object|null} 按键状态
   */
  getKeyState(key) {
    return this.keyStates.get(key) || null;
  }

  /**
   * 注册事件回调
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
  on(event, callback) {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, []);
    }
    this.callbacks.get(event).push(callback);
  }

  /**
   * 移除事件回调
   * @param {string} event - 事件名称
   * @param {Function} callback - 回调函数
   */
  off(event, callback) {
    if (this.callbacks.has(event)) {
      const callbacks = this.callbacks.get(event);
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
      this.callbacks.delete(event);
    } else {
      // 移除所有事件的监听器
      this.callbacks.clear();
    }
  }

  /**
   * 触发事件
   * @param {string} event - 事件名称
   * @param {*} data - 事件数据
   */
  emit(event, data) {
    if (this.callbacks.has(event)) {
      const callbacks = this.callbacks.get(event);
      for (const callback of callbacks) {
        try {
          callback(data);
        } catch (error) {
          console.error(`输入事件回调执行失败 [${event}]:`, error);
        }
      }
    }
  }

  /**
   * 设置重复配置
   * @param {Object} config - 重复配置
   */
  setRepeatConfig(config) {
    this.repeatConfig = { ...this.repeatConfig, ...config };
  }

  /**
   * 设置触摸配置
   * @param {Object} config - 触摸配置
   */
  setTouchConfig(config) {
    this.touchState = { ...this.touchState, ...config };
  }

  /**
   * 获取输入统计信息
   * @returns {Object} 统计信息
   */
  getStats() {
    return {
      pressedKeysCount: this.pressedKeys.size,
      activeTimersCount: this.keyTimers.size,
      inputHistoryLength: this.inputHistory.length,
      gamepadConnected: this.gamepadState.connected,
      touchActive: this.touchState.isActive,
    };
  }

  /**
   * 销毁输入处理器
   */
  destroy() {
    // 清空所有按键状态
    this.clearAllKeys();

    // 移除所有事件监听器
    if (this.eventListeners.keydown) {
      document.removeEventListener("keydown", this.eventListeners.keydown);
    }
    if (this.eventListeners.keyup) {
      document.removeEventListener("keyup", this.eventListeners.keyup);
    }
    if (this.eventListeners.blur) {
      window.removeEventListener("blur", this.eventListeners.blur);
    }
    if (this.eventListeners.touchstart) {
      document.removeEventListener(
        "touchstart",
        this.eventListeners.touchstart
      );
    }
    if (this.eventListeners.touchmove) {
      document.removeEventListener("touchmove", this.eventListeners.touchmove);
    }
    if (this.eventListeners.touchend) {
      document.removeEventListener("touchend", this.eventListeners.touchend);
    }
    if (this.eventListeners.gamepadconnected) {
      window.removeEventListener(
        "gamepadconnected",
        this.eventListeners.gamepadconnected
      );
    }
    if (this.eventListeners.gamepaddisconnected) {
      window.removeEventListener(
        "gamepaddisconnected",
        this.eventListeners.gamepaddisconnected
      );
    }

    // 清空事件监听器引用
    this.eventListeners = {};

    // 清空事件回调
    this.callbacks.clear();

    // 清空输入历史
    this.inputHistory = [];

    console.log("输入处理器已销毁");
  }
}
