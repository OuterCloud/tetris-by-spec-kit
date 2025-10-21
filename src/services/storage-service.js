/**
 * 俄罗斯方块 - 存储服务
 * 管理游戏数据的本地存储、云存储和数据持久化
 */

import { GAME_CONFIG } from "../utils/constants.js";

export class StorageService {
  /**
   * 创建存储服务实例
   */
  constructor() {
    // 存储配置
    this.config = {
      prefix: "tetris_",
      version: "1.0.0",
      maxBackups: 5,
      compression: false,
      encryption: false,
    };

    // 存储状态
    this.isAvailable = this.checkStorageAvailability();
    this.storageQuota = 0;
    this.usedStorage = 0;

    // 数据缓存
    this.cache = new Map();
    this.cacheExpiry = new Map();
    this.defaultCacheTime = 5 * 60 * 1000; // 5分钟

    // 自动保存配置
    this.autoSave = {
      enabled: true,
      interval: 30000, // 30秒
      lastSave: 0,
      timer: null,
    };

    // 数据结构定义
    this.dataSchemas = {
      settings: {
        version: "1.0",
        fields: [
          "volume",
          "musicEnabled",
          "soundEnabled",
          "keyBindings",
          "theme",
        ],
      },
      gameState: {
        version: "1.0",
        fields: [
          "score",
          "level",
          "lines",
          "board",
          "currentPiece",
          "nextPiece",
        ],
      },
      statistics: {
        version: "1.0",
        fields: [
          "gamesPlayed",
          "totalScore",
          "totalLines",
          "bestScore",
          "playTime",
        ],
      },
      achievements: {
        version: "1.0",
        fields: ["unlocked", "progress", "timestamps"],
      },
    };

    this.initialize();
  }

  /**
   * 初始化存储服务
   */
  async initialize() {
    if (!this.isAvailable) {
      console.warn("本地存储不可用，数据将无法持久化");
      return;
    }

    try {
      // 检查存储版本
      await this.checkVersion();

      // 获取存储配额信息
      await this.updateStorageInfo();

      // 清理过期缓存
      this.cleanExpiredCache();

      // 启动自动保存
      if (this.autoSave.enabled) {
        this.startAutoSave();
      }

      console.log("存储服务初始化完成");
    } catch (error) {
      console.error("存储服务初始化失败:", error);
    }
  }

  /**
   * 检查本地存储可用性
   * @returns {boolean} 是否可用
   */
  checkStorageAvailability() {
    try {
      const testKey = "__test__";
      localStorage.setItem(testKey, "test");
      localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * 检查和处理数据版本
   */
  async checkVersion() {
    const currentVersion = this.getItem("version");

    if (!currentVersion) {
      // 首次使用，保存当前版本
      this.setItem("version", this.config.version);
    } else if (currentVersion !== this.config.version) {
      // 版本不匹配，进行数据迁移
      await this.migrateData(currentVersion, this.config.version);
    }
  }

  /**
   * 数据迁移
   * @param {string} fromVersion - 源版本
   * @param {string} toVersion - 目标版本
   */
  async migrateData(fromVersion, toVersion) {
    console.log(`数据迁移: ${fromVersion} -> ${toVersion}`);

    try {
      // 备份现有数据
      await this.createBackup(`migration_${fromVersion}_${Date.now()}`);

      // 执行迁移逻辑（此处可扩展具体的迁移规则）
      switch (fromVersion) {
        case "0.9.0":
          await this.migrateFrom090();
          break;
        default:
          console.warn("未知版本，跳过迁移");
      }

      // 更新版本号
      this.setItem("version", toVersion);
    } catch (error) {
      console.error("数据迁移失败:", error);
      throw error;
    }
  }

  /**
   * 从0.9.0版本迁移数据
   */
  async migrateFrom090() {
    // 示例迁移逻辑
    const oldSettings = this.getItem("settings");
    if (oldSettings && !oldSettings.theme) {
      oldSettings.theme = "default";
      this.setItem("settings", oldSettings);
    }
  }

  /**
   * 保存游戏设置
   * @param {Object} settings - 设置对象
   * @returns {boolean} 是否保存成功
   */
  async saveSettings(settings) {
    return this.setItem(GAME_CONFIG.STORAGE_KEYS.SETTINGS, settings);
  }

  /**
   * 加载游戏设置
   * @returns {Object|null} 设置对象
   */
  async loadSettings() {
    const settings = this.getItem(GAME_CONFIG.STORAGE_KEYS.SETTINGS);

    // 返回默认设置如果没有保存的设置
    if (!settings) {
      return this.getDefaultSettings();
    }

    // 合并默认设置以确保所有字段都存在
    return { ...this.getDefaultSettings(), ...settings };
  }

  /**
   * 获取默认设置
   * @returns {Object} 默认设置对象
   */
  getDefaultSettings() {
    return {
      volume: 0.7,
      musicEnabled: true,
      soundEnabled: true,
      theme: "default",
      keyBindings: {
        moveLeft: ["ArrowLeft", "KeyA"],
        moveRight: ["ArrowRight", "KeyD"],
        softDrop: ["ArrowDown", "KeyS"],
        hardDrop: ["Space"],
        rotate: ["ArrowUp", "KeyW"],
        pause: ["KeyP", "Escape"],
        restart: ["KeyR"],
        hold: ["KeyC"],
      },
      graphics: {
        showGrid: true,
        showGhost: true,
        animations: true,
        particles: true,
      },
      gameplay: {
        autoRepeat: true,
        autoRepeatDelay: 300,
        autoRepeatRate: 50,
      },
    };
  }

  /**
   * 保存游戏状态
   * @param {GameState} gameState - 游戏状态
   * @returns {boolean} 是否保存成功
   */
  async saveGameState(gameState) {
    try {
      const stateData = {
        timestamp: Date.now(),
        data: gameState.toJSON(),
      };

      return this.setItem("currentGame", stateData);
    } catch (error) {
      console.error("保存游戏状态失败:", error);
      return false;
    }
  }

  /**
   * 加载游戏状态
   * @returns {Object|null} 游戏状态数据
   */
  async loadGameState() {
    try {
      const stateData = this.getItem("currentGame");
      if (!stateData) {
        return null;
      }

      // 检查数据是否过期（24小时）
      const maxAge = 24 * 60 * 60 * 1000;
      if (Date.now() - stateData.timestamp > maxAge) {
        this.removeItem("currentGame");
        return null;
      }

      return stateData.data;
    } catch (error) {
      console.error("加载游戏状态失败:", error);
      return null;
    }
  }

  /**
   * 保存统计数据
   * @param {Object} statistics - 统计数据
   * @returns {boolean} 是否保存成功
   */
  async saveStatistics(statistics) {
    return this.setItem(GAME_CONFIG.STORAGE_KEYS.STATISTICS, statistics);
  }

  /**
   * 加载统计数据
   * @returns {Object} 统计数据
   */
  async loadStatistics() {
    const stats = this.getItem(GAME_CONFIG.STORAGE_KEYS.STATISTICS);

    if (!stats) {
      return this.getDefaultStatistics();
    }

    return { ...this.getDefaultStatistics(), ...stats };
  }

  /**
   * 获取默认统计数据
   * @returns {Object} 默认统计数据
   */
  getDefaultStatistics() {
    return {
      gamesPlayed: 0,
      totalScore: 0,
      highScore: 0,
      totalLines: 0,
      totalTime: 0,
      averageScore: 0,
      lineClears: {
        single: 0,
        double: 0,
        triple: 0,
        tetris: 0,
      },
      pieceStats: {
        I: 0,
        O: 0,
        T: 0,
        S: 0,
        Z: 0,
        J: 0,
        L: 0,
      },
      achievements: [],
      firstPlayDate: Date.now(),
      lastPlayDate: Date.now(),
    };
  }

  /**
   * 更新最高分
   * @param {number} score - 新分数
   * @returns {boolean} 是否为新记录
   */
  async updateHighScore(score) {
    const currentHighScore =
      this.getItem(GAME_CONFIG.STORAGE_KEYS.HIGH_SCORE) || 0;

    if (score > currentHighScore) {
      this.setItem(GAME_CONFIG.STORAGE_KEYS.HIGH_SCORE, score);

      // 同时更新统计数据
      const stats = await this.loadStatistics();
      stats.highScore = score;
      await this.saveStatistics(stats);

      return true;
    }

    return false;
  }

  /**
   * 获取最高分
   * @returns {number} 最高分
   */
  getHighScore() {
    return this.getItem(GAME_CONFIG.STORAGE_KEYS.HIGH_SCORE) || 0;
  }

  /**
   * 保存成就数据
   * @param {Object} achievements - 成就数据
   * @returns {boolean} 是否保存成功
   */
  async saveAchievements(achievements) {
    return this.setItem("achievements", achievements);
  }

  /**
   * 加载成就数据
   * @returns {Object} 成就数据
   */
  async loadAchievements() {
    return (
      this.getItem("achievements") || {
        unlocked: [],
        progress: {},
        timestamps: {},
      }
    );
  }

  /**
   * 创建数据备份
   * @param {string} backupName - 备份名称
   * @returns {boolean} 是否创建成功
   */
  async createBackup(backupName = null) {
    try {
      const timestamp = Date.now();
      const name = backupName || `backup_${timestamp}`;

      // 收集所有游戏数据
      const backupData = {
        timestamp,
        version: this.config.version,
        data: {
          settings: await this.loadSettings(),
          statistics: await this.loadStatistics(),
          achievements: await this.loadAchievements(),
          highScore: this.getHighScore(),
        },
      };

      // 保存备份
      this.setItem(`backup_${name}`, backupData);

      // 管理备份数量
      await this.cleanOldBackups();

      return true;
    } catch (error) {
      console.error("创建备份失败:", error);
      return false;
    }
  }

  /**
   * 恢复数据备份
   * @param {string} backupName - 备份名称
   * @returns {boolean} 是否恢复成功
   */
  async restoreBackup(backupName) {
    try {
      const backupData = this.getItem(`backup_${backupName}`);
      if (!backupData) {
        throw new Error("备份不存在");
      }

      // 恢复数据
      await this.saveSettings(backupData.data.settings);
      await this.saveStatistics(backupData.data.statistics);
      await this.saveAchievements(backupData.data.achievements);
      this.setItem(
        GAME_CONFIG.STORAGE_KEYS.HIGH_SCORE,
        backupData.data.highScore
      );

      return true;
    } catch (error) {
      console.error("恢复备份失败:", error);
      return false;
    }
  }

  /**
   * 获取所有备份
   * @returns {Array} 备份列表
   */
  getAllBackups() {
    const backups = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.config.prefix + "backup_")) {
        const backupName = key.replace(this.config.prefix + "backup_", "");
        const backupData = this.getItem(`backup_${backupName}`);

        if (backupData) {
          backups.push({
            name: backupName,
            timestamp: backupData.timestamp,
            version: backupData.version,
            size: JSON.stringify(backupData).length,
          });
        }
      }
    }

    return backups.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * 清理旧备份
   */
  async cleanOldBackups() {
    const backups = this.getAllBackups();

    if (backups.length > this.config.maxBackups) {
      const toDelete = backups.slice(this.config.maxBackups);

      for (const backup of toDelete) {
        this.removeItem(`backup_${backup.name}`);
      }
    }
  }

  /**
   * 基础存储操作 - 设置项目
   * @param {string} key - 键
   * @param {*} value - 值
   * @returns {boolean} 是否成功
   */
  setItem(key, value) {
    if (!this.isAvailable) return false;

    try {
      const serializedValue = JSON.stringify({
        data: value,
        timestamp: Date.now(),
        version: this.config.version,
      });

      localStorage.setItem(this.config.prefix + key, serializedValue);

      // 更新缓存
      this.cache.set(key, value);
      this.cacheExpiry.set(key, Date.now() + this.defaultCacheTime);

      return true;
    } catch (error) {
      console.error("设置存储项目失败:", error);
      return false;
    }
  }

  /**
   * 基础存储操作 - 获取项目
   * @param {string} key - 键
   * @returns {*} 值
   */
  getItem(key) {
    if (!this.isAvailable) return null;

    // 检查缓存
    if (this.cache.has(key)) {
      const expiry = this.cacheExpiry.get(key);
      if (expiry && Date.now() < expiry) {
        return this.cache.get(key);
      } else {
        // 缓存过期，清除
        this.cache.delete(key);
        this.cacheExpiry.delete(key);
      }
    }

    try {
      const item = localStorage.getItem(this.config.prefix + key);
      if (!item) return null;

      const parsed = JSON.parse(item);
      const value = parsed.data;

      // 更新缓存
      this.cache.set(key, value);
      this.cacheExpiry.set(key, Date.now() + this.defaultCacheTime);

      return value;
    } catch (error) {
      console.error("获取存储项目失败:", error);
      return null;
    }
  }

  /**
   * 基础存储操作 - 移除项目
   * @param {string} key - 键
   * @returns {boolean} 是否成功
   */
  removeItem(key) {
    if (!this.isAvailable) return false;

    try {
      localStorage.removeItem(this.config.prefix + key);

      // 清除缓存
      this.cache.delete(key);
      this.cacheExpiry.delete(key);

      return true;
    } catch (error) {
      console.error("移除存储项目失败:", error);
      return false;
    }
  }

  /**
   * 清空所有游戏数据
   * @returns {boolean} 是否成功
   */
  clearAllData() {
    if (!this.isAvailable) return false;

    try {
      // 获取所有相关键
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(this.config.prefix)) {
          keys.push(key);
        }
      }

      // 删除所有相关数据
      keys.forEach((key) => localStorage.removeItem(key));

      // 清空缓存
      this.cache.clear();
      this.cacheExpiry.clear();

      return true;
    } catch (error) {
      console.error("清空数据失败:", error);
      return false;
    }
  }

  /**
   * 清理过期缓存
   */
  cleanExpiredCache() {
    const now = Date.now();

    for (const [key, expiry] of this.cacheExpiry.entries()) {
      if (now >= expiry) {
        this.cache.delete(key);
        this.cacheExpiry.delete(key);
      }
    }
  }

  /**
   * 启动自动保存
   */
  startAutoSave() {
    if (this.autoSave.timer) {
      clearInterval(this.autoSave.timer);
    }

    this.autoSave.timer = setInterval(() => {
      this.autoSave.lastSave = Date.now();
      // 这里可以触发自动保存事件
      console.log("自动保存检查...");
    }, this.autoSave.interval);
  }

  /**
   * 停止自动保存
   */
  stopAutoSave() {
    if (this.autoSave.timer) {
      clearInterval(this.autoSave.timer);
      this.autoSave.timer = null;
    }
  }

  /**
   * 更新存储信息
   */
  async updateStorageInfo() {
    if ("storage" in navigator && "estimate" in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        this.storageQuota = estimate.quota || 0;
        this.usedStorage = estimate.usage || 0;
      } catch (error) {
        console.warn("无法获取存储配额信息:", error);
      }
    }
  }

  /**
   * 获取存储信息
   * @returns {Object} 存储信息
   */
  getStorageInfo() {
    return {
      available: this.isAvailable,
      quota: this.storageQuota,
      used: this.usedStorage,
      remaining: this.storageQuota - this.usedStorage,
      cacheSize: this.cache.size,
      autoSaveEnabled: this.autoSave.enabled,
    };
  }

  /**
   * 导出所有数据
   * @returns {Object} 导出的数据
   */
  async exportData() {
    return {
      version: this.config.version,
      timestamp: Date.now(),
      settings: await this.loadSettings(),
      statistics: await this.loadStatistics(),
      achievements: await this.loadAchievements(),
      highScore: this.getHighScore(),
    };
  }

  /**
   * 导入数据
   * @param {Object} data - 要导入的数据
   * @returns {boolean} 是否成功
   */
  async importData(data) {
    try {
      // 验证数据格式
      if (!data.version || !data.timestamp) {
        throw new Error("无效的数据格式");
      }

      // 创建备份
      await this.createBackup(`import_backup_${Date.now()}`);

      // 导入数据
      if (data.settings) await this.saveSettings(data.settings);
      if (data.statistics) await this.saveStatistics(data.statistics);
      if (data.achievements) await this.saveAchievements(data.achievements);
      if (data.highScore)
        this.setItem(GAME_CONFIG.STORAGE_KEYS.HIGH_SCORE, data.highScore);

      return true;
    } catch (error) {
      console.error("导入数据失败:", error);
      return false;
    }
  }

  /**
   * 销毁存储服务
   */
  destroy() {
    this.stopAutoSave();
    this.cache.clear();
    this.cacheExpiry.clear();
    console.log("存储服务已销毁");
  }
}
