/**
 * 俄罗斯方块 - 分数系统类
 * 管理游戏分数计算、等级提升和记录保存
 */

import {
  GAME_CONFIG,
  calculateScore,
  shouldLevelUp,
} from "../utils/constants.js";

export class ScoreSystem {
  /**
   * 创建分数系统实例
   */
  constructor() {
    // 基础分数数据
    this.score = 0;
    this.highScore = 0;

    // 分数来源统计
    this.scoreBreakdown = {
      lineClear: 0, // 行消除得分
      softDrop: 0, // 软降得分
      hardDrop: 0, // 硬降得分
      levelBonus: 0, // 等级奖励
      total: 0, // 总分
    };

    // 行消除统计
    this.lineStats = {
      total: 0, // 总消除行数
      single: 0, // 单行消除次数
      double: 0, // 双行消除次数
      triple: 0, // 三行消除次数
      tetris: 0, // 四行消除次数
      consecutive: 0, // 连续消除次数
      maxConsecutive: 0, // 最大连续消除
    };

    // 连击系统
    this.combo = {
      current: 0, // 当前连击数
      max: 0, // 最大连击数
      multiplier: 1.0, // 连击倍数
      lastClearTime: 0, // 上次消除时间
    };

    // 等级系统
    this.level = 1;
    this.nextLevelLines = GAME_CONFIG.LINES_PER_LEVEL;

    // 成就和里程碑
    this.achievements = new Set();
    this.milestones = {
      first100k: false,
      first500k: false,
      first1m: false,
      level10: false,
      level15: false,
      tetris100: false,
    };

    // 评分系统
    this.efficiency = {
      blocksPerMinute: 0,
      linesPerMinute: 0,
      accuracy: 100, // 放置准确度
      totalPlacements: 0,
      optimalPlacements: 0,
    };

    this.initialize();
  }

  /**
   * 初始化分数系统
   */
  initialize() {
    // 从本地存储加载最高分
    this.loadHighScore();
    this.emit("scoreSystemInitialized");
  }

  /**
   * 重置分数系统到初始状态
   */
  reset() {
    this.score = 0;
    this.level = 1;
    this.nextLevelLines = GAME_CONFIG.LINES_PER_LEVEL;

    this.scoreBreakdown = {
      lineClear: 0,
      softDrop: 0,
      hardDrop: 0,
      levelBonus: 0,
      total: 0,
    };

    this.lineStats = {
      total: 0,
      single: 0,
      double: 0,
      triple: 0,
      tetris: 0,
      consecutive: 0,
      maxConsecutive: 0,
    };

    this.combo = {
      current: 0,
      max: 0,
      multiplier: 1.0,
      lastClearTime: 0,
    };

    this.efficiency = {
      blocksPerMinute: 0,
      linesPerMinute: 0,
      accuracy: 100,
      totalPlacements: 0,
      optimalPlacements: 0,
    };

    this.emit("scoreReset");
  }

  /**
   * 添加行消除得分
   * @param {number} linesCleared - 消除的行数
   * @param {number} currentLevel - 当前等级
   * @returns {number} 获得的分数
   */
  addLineClearPoints(linesCleared, currentLevel) {
    if (linesCleared <= 0 || linesCleared > 4) {
      return 0;
    }

    // 基础分数计算
    const basePoints = GAME_CONFIG.POINTS_PER_LINE[linesCleared];
    const levelMultiplier = currentLevel;
    const comboMultiplier = this.getComboMultiplier();

    // 计算最终得分
    const earnedPoints = Math.floor(
      basePoints * levelMultiplier * comboMultiplier
    );

    // 更新分数
    this.score += earnedPoints;
    this.scoreBreakdown.lineClear += earnedPoints;
    this.scoreBreakdown.total = this.score;

    // 更新行消除统计
    this.updateLineStats(linesCleared);

    // 更新连击
    this.updateCombo(linesCleared);

    // 检查成就
    this.checkAchievements();

    this.emit("lineClearScored", {
      lines: linesCleared,
      basePoints,
      levelMultiplier,
      comboMultiplier,
      earnedPoints,
      totalScore: this.score,
    });

    return earnedPoints;
  }

  /**
   * 添加软降得分
   * @param {number} distance - 软降距离
   * @returns {number} 获得的分数
   */
  addSoftDropPoints(distance) {
    const points = distance * GAME_CONFIG.SOFT_DROP_POINTS;
    this.score += points;
    this.scoreBreakdown.softDrop += points;
    this.scoreBreakdown.total = this.score;

    this.emit("softDropScored", { distance, points, totalScore: this.score });
    return points;
  }

  /**
   * 添加硬降得分
   * @param {number} distance - 硬降距离
   * @returns {number} 获得的分数
   */
  addHardDropPoints(distance) {
    const points = distance * GAME_CONFIG.HARD_DROP_POINTS;
    this.score += points;
    this.scoreBreakdown.hardDrop += points;
    this.scoreBreakdown.total = this.score;

    this.emit("hardDropScored", { distance, points, totalScore: this.score });
    return points;
  }

  /**
   * 添加等级奖励分数
   * @param {number} newLevel - 新等级
   * @returns {number} 获得的奖励分数
   */
  addLevelBonus(newLevel) {
    const bonus = newLevel * 1000; // 每级1000分奖励
    this.score += bonus;
    this.scoreBreakdown.levelBonus += bonus;
    this.scoreBreakdown.total = this.score;

    this.emit("levelBonusScored", {
      level: newLevel,
      bonus,
      totalScore: this.score,
    });
    return bonus;
  }

  /**
   * 更新行消除统计
   * @param {number} linesCleared - 消除的行数
   */
  updateLineStats(linesCleared) {
    this.lineStats.total += linesCleared;

    switch (linesCleared) {
      case 1:
        this.lineStats.single++;
        break;
      case 2:
        this.lineStats.double++;
        break;
      case 3:
        this.lineStats.triple++;
        break;
      case 4:
        this.lineStats.tetris++;
        break;
    }

    // 更新连续消除
    this.lineStats.consecutive++;
    this.lineStats.maxConsecutive = Math.max(
      this.lineStats.maxConsecutive,
      this.lineStats.consecutive
    );
  }

  /**
   * 重置连续消除计数（当没有消除行时调用）
   */
  resetConsecutiveLines() {
    this.lineStats.consecutive = 0;
  }

  /**
   * 更新连击系统
   * @param {number} linesCleared - 消除的行数
   */
  updateCombo(linesCleared) {
    this.combo.current++;
    this.combo.max = Math.max(this.combo.max, this.combo.current);
    this.combo.lastClearTime = Date.now();

    // 更新连击倍数（每10连击增加0.1倍数，最大2.0倍）
    this.combo.multiplier = Math.min(
      2.0,
      1.0 + Math.floor(this.combo.current / 10) * 0.1
    );
  }

  /**
   * 重置连击（当一段时间没有消除行时调用）
   */
  resetCombo() {
    this.combo.current = 0;
    this.combo.multiplier = 1.0;
  }

  /**
   * 获取当前连击倍数
   * @returns {number} 连击倍数
   */
  getComboMultiplier() {
    // 如果超过5秒没有消除，重置连击
    if (Date.now() - this.combo.lastClearTime > 5000) {
      this.resetCombo();
    }
    return this.combo.multiplier;
  }

  /**
   * 更新效率统计
   * @param {number} gameTime - 游戏时长（毫秒）
   * @param {number} totalBlocks - 总方块数
   */
  updateEfficiency(gameTime, totalBlocks) {
    const minutes = gameTime / 60000; // 转换为分钟

    if (minutes > 0) {
      this.efficiency.blocksPerMinute = Math.round(totalBlocks / minutes);
      this.efficiency.linesPerMinute = Math.round(
        this.lineStats.total / minutes
      );
    }

    // 计算放置准确度（简化版本）
    if (this.efficiency.totalPlacements > 0) {
      this.efficiency.accuracy = Math.round(
        (this.efficiency.optimalPlacements / this.efficiency.totalPlacements) *
          100
      );
    }
  }

  /**
   * 记录方块放置
   * @param {boolean} isOptimal - 是否为最优放置
   */
  recordPlacement(isOptimal = true) {
    this.efficiency.totalPlacements++;
    if (isOptimal) {
      this.efficiency.optimalPlacements++;
    }
  }

  /**
   * 检查成就
   */
  checkAchievements() {
    const achievements = [];

    // 分数里程碑
    if (this.score >= 100000 && !this.milestones.first100k) {
      this.milestones.first100k = true;
      achievements.push("FIRST_100K");
    }

    if (this.score >= 500000 && !this.milestones.first500k) {
      this.milestones.first500k = true;
      achievements.push("FIRST_500K");
    }

    if (this.score >= 1000000 && !this.milestones.first1m) {
      this.milestones.first1m = true;
      achievements.push("FIRST_1M");
    }

    // 等级里程碑
    if (this.level >= 10 && !this.milestones.level10) {
      this.milestones.level10 = true;
      achievements.push("LEVEL_10");
    }

    if (this.level >= 15 && !this.milestones.level15) {
      this.milestones.level15 = true;
      achievements.push("LEVEL_15");
    }

    // Tetris里程碑
    if (this.lineStats.tetris >= 100 && !this.milestones.tetris100) {
      this.milestones.tetris100 = true;
      achievements.push("TETRIS_100");
    }

    // 添加新成就到集合
    for (const achievement of achievements) {
      this.achievements.add(achievement);
      this.emit("achievementUnlocked", achievement);
    }
  }

  /**
   * 更新最高分
   */
  updateHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.saveHighScore();
      this.emit("newHighScore", this.highScore);
      return true;
    }
    return false;
  }

  /**
   * 从本地存储加载最高分
   */
  loadHighScore() {
    try {
      const saved = localStorage.getItem(GAME_CONFIG.STORAGE_KEYS.HIGH_SCORE);
      if (saved) {
        this.highScore = parseInt(saved, 10) || 0;
      }
    } catch (error) {
      console.warn("无法加载最高分:", error);
    }
  }

  /**
   * 保存最高分到本地存储
   */
  saveHighScore() {
    try {
      localStorage.setItem(
        GAME_CONFIG.STORAGE_KEYS.HIGH_SCORE,
        this.highScore.toString()
      );
    } catch (error) {
      console.warn("无法保存最高分:", error);
    }
  }

  /**
   * 获取当前分数
   * @returns {number} 当前分数
   */
  getScore() {
    return this.score;
  }

  /**
   * 获取最高分
   * @returns {number} 最高分
   */
  getHighScore() {
    return this.highScore;
  }

  /**
   * 获取分数详细信息
   * @returns {Object} 分数详细信息
   */
  getScoreDetails() {
    return {
      current: this.score,
      high: this.highScore,
      breakdown: { ...this.scoreBreakdown },
      lines: { ...this.lineStats },
      combo: { ...this.combo },
      efficiency: { ...this.efficiency },
      achievements: Array.from(this.achievements),
      milestones: { ...this.milestones },
    };
  }

  /**
   * 获取等级信息
   * @returns {Object} 等级信息
   */
  getLevelInfo() {
    return {
      current: this.level,
      nextLevelLines: this.nextLevelLines,
      progress:
        (this.lineStats.total % GAME_CONFIG.LINES_PER_LEVEL) /
        GAME_CONFIG.LINES_PER_LEVEL,
    };
  }

  /**
   * 计算游戏结束时的最终分数
   * @param {number} gameTime - 游戏时长
   * @param {number} totalBlocks - 总方块数
   * @returns {Object} 最终分数报告
   */
  calculateFinalScore(gameTime, totalBlocks) {
    // 更新效率统计
    this.updateEfficiency(gameTime, totalBlocks);

    // 检查并更新最高分
    const isNewHighScore = this.updateHighScore();

    // 计算评级
    const rating = this.calculateRating();

    return {
      finalScore: this.score,
      isNewHighScore,
      rating,
      breakdown: this.scoreBreakdown,
      statistics: {
        lines: this.lineStats,
        combo: this.combo,
        efficiency: this.efficiency,
      },
      achievements: Array.from(this.achievements),
    };
  }

  /**
   * 计算游戏评级
   * @returns {string} 评级等级
   */
  calculateRating() {
    const score = this.score;
    const efficiency = this.efficiency.accuracy;
    const tetrisRate =
      (this.lineStats.tetris / Math.max(1, this.lineStats.total / 4)) * 100;

    // 综合评分
    const totalRating =
      (score / 10000) * 0.4 + efficiency * 0.3 + tetrisRate * 0.3;

    if (totalRating >= 90) return "S";
    if (totalRating >= 80) return "A";
    if (totalRating >= 70) return "B";
    if (totalRating >= 60) return "C";
    if (totalRating >= 50) return "D";
    return "E";
  }

  /**
   * 事件系统占位符
   */
  emit(event, data) {
    // 这里可以集成到游戏的事件系统中
    console.log(`[ScoreSystem] ${event}:`, data);
  }

  /**
   * 转换为JSON字符串
   * @returns {string} JSON字符串
   */
  toJSON() {
    return JSON.stringify({
      score: this.score,
      highScore: this.highScore,
      scoreBreakdown: this.scoreBreakdown,
      lineStats: this.lineStats,
      combo: this.combo,
      level: this.level,
      nextLevelLines: this.nextLevelLines,
      achievements: Array.from(this.achievements),
      milestones: this.milestones,
      efficiency: this.efficiency,
    });
  }

  /**
   * 从JSON字符串创建实例
   * @param {string} json - JSON字符串
   * @returns {ScoreSystem} 分数系统实例
   */
  static fromJSON(json) {
    const data = JSON.parse(json);
    const scoreSystem = new ScoreSystem();

    scoreSystem.score = data.score || 0;
    scoreSystem.highScore = data.highScore || 0;
    scoreSystem.scoreBreakdown =
      data.scoreBreakdown || scoreSystem.scoreBreakdown;
    scoreSystem.lineStats = data.lineStats || scoreSystem.lineStats;
    scoreSystem.combo = data.combo || scoreSystem.combo;
    scoreSystem.level = data.level || 1;
    scoreSystem.nextLevelLines =
      data.nextLevelLines || GAME_CONFIG.LINES_PER_LEVEL;
    scoreSystem.milestones = data.milestones || scoreSystem.milestones;
    scoreSystem.efficiency = data.efficiency || scoreSystem.efficiency;

    if (data.achievements) {
      scoreSystem.achievements = new Set(data.achievements);
    }

    return scoreSystem;
  }
}
