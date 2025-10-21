/**
 * 俄罗斯方块 - 音效服务
 * 管理游戏音效、背景音乐和音频设置
 */

import { SOUND_EVENTS } from "../utils/constants.js";

export class SoundService {
  /**
   * 创建音效服务实例
   */
  constructor() {
    // 音频上下文
    this.audioContext = null;
    this.isAudioContextInitialized = false;

    // 音效配置
    this.config = {
      masterVolume: 0.8,
      musicVolume: 0.8,
      soundVolume: 0.8,
      musicEnabled: true,
      soundEnabled: true,
    };

    // 音效缓存
    this.soundCache = new Map();
    this.musicCache = new Map();

    // 当前播放状态
    this.currentMusic = null;
    this.musicSource = null;
    this.musicGain = null;

    // 音效队列和管理
    this.activeSounds = new Set();
    this.maxConcurrentSounds = 10;

    // 预设音效频率（用于程序生成音效）
    this.soundFrequencies = {
      [SOUND_EVENTS.MOVE]: 220,
      [SOUND_EVENTS.ROTATE]: 330,
      [SOUND_EVENTS.DROP]: 110,
      [SOUND_EVENTS.LINE_CLEAR]: 440,
      [SOUND_EVENTS.TETRIS]: 880,
      [SOUND_EVENTS.LEVEL_UP]: 660,
      [SOUND_EVENTS.GAME_OVER]: 165,
      [SOUND_EVENTS.PAUSE]: 275,
    };

    // 音效持续时间（毫秒）
    this.soundDurations = {
      [SOUND_EVENTS.MOVE]: 100,
      [SOUND_EVENTS.ROTATE]: 150,
      [SOUND_EVENTS.DROP]: 200,
      [SOUND_EVENTS.LINE_CLEAR]: 500,
      [SOUND_EVENTS.TETRIS]: 800,
      [SOUND_EVENTS.LEVEL_UP]: 1000,
      [SOUND_EVENTS.GAME_OVER]: 2000,
      [SOUND_EVENTS.PAUSE]: 300,
    };

    // 音乐播放列表 (暂时禁用)
    this.musicPlaylist = [
      // "tetris_theme_a.mp3",
      // "tetris_theme_b.mp3",
      // "tetris_theme_c.mp3",
    ];
    this.currentTrackIndex = 0;
    this.shuffleMode = false;
    this.repeatMode = "playlist"; // 'none', 'one', 'playlist'

    // 程序化音乐循环计时器
    this.musicLoopTimeout = null;
    this.testToneTimeout = null;

    // 活跃的音频振荡器列表
    this.activeOscillators = [];

    // 标记上一次是否由暂停触发（用于在重新开始时重启程序化音乐）
    this.wasMusicPaused = false;

    this.initialize();
  }

  /**
   * 初始化音效服务
   */
  async initialize() {
    try {
      // 检查Web Audio API支持
      if (!window.AudioContext && !window.webkitAudioContext) {
        console.warn("Web Audio API 不支持，音效功能将受限");
        return;
      }

      // 预生成程序音效
      await this.generateProgrammaticSounds();

      console.log("音效服务初始化完成");
    } catch (error) {
      console.error("音效服务初始化失败:", error);
    }
  }

  /**
   * 初始化音频上下文（需要用户交互后调用）
   */
  async initializeAudioContext() {
    if (this.isAudioContextInitialized) return;

    try {
      this.audioContext = new (window.AudioContext ||
        window.webkitAudioContext)();

      // 创建主音量控制
      this.masterGain = this.audioContext.createGain();
      this.masterGain.connect(this.audioContext.destination);
      this.masterGain.gain.value = this.config.masterVolume;

      // 创建音效和音乐的独立音量控制
      this.soundGain = this.audioContext.createGain();
      this.soundGain.connect(this.masterGain);
      this.soundGain.gain.value = this.config.soundVolume;

      this.musicGain = this.audioContext.createGain();
      this.musicGain.connect(this.masterGain);
      this.musicGain.gain.value = this.config.musicVolume;

      this.isAudioContextInitialized = true;
      console.log("音频上下文初始化完成");
    } catch (error) {
      console.error("音频上下文初始化失败:", error);
    }
  }

  /**
   * 生成程序化音效
   */
  async generateProgrammaticSounds() {
    for (const [event, frequency] of Object.entries(this.soundFrequencies)) {
      const duration = this.soundDurations[event] / 1000; // 转换为秒
      const audioBuffer = this.generateTone(frequency, duration);
      this.soundCache.set(event, audioBuffer);
    }
  }

  /**
   * 生成音调
   * @param {number} frequency - 频率（Hz）
   * @param {number} duration - 持续时间（秒）
   * @param {string} waveType - 波形类型
   * @returns {AudioBuffer} 音频缓冲区
   */
  generateTone(frequency, duration, waveType = "square") {
    if (!this.audioContext) {
      // 创建离线音频上下文用于生成音效
      const offlineContext = new OfflineAudioContext(
        1,
        44100 * duration,
        44100
      );

      const oscillator = offlineContext.createOscillator();
      const gainNode = offlineContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(offlineContext.destination);

      oscillator.type = waveType;
      oscillator.frequency.value = frequency;

      // 添加音量包络（ADSR）
      const attackTime = 0.01;
      const decayTime = 0.1;
      const sustainLevel = 0.3;
      const releaseTime = 0.1;

      gainNode.gain.setValueAtTime(0, 0);
      gainNode.gain.linearRampToValueAtTime(1, attackTime);
      gainNode.gain.linearRampToValueAtTime(
        sustainLevel,
        attackTime + decayTime
      );
      gainNode.gain.setValueAtTime(sustainLevel, duration - releaseTime);
      gainNode.gain.linearRampToValueAtTime(0, duration);

      oscillator.start(0);
      oscillator.stop(duration);

      return offlineContext.startRendering();
    }

    return null;
  }

  /**
   * 播放音效
   * @param {string} event - 音效事件
   * @param {Object} options - 播放选项
   */
  async playSound(event, options = {}) {
    if (!this.config.soundEnabled || !this.isAudioContextInitialized) {
      return;
    }

    try {
      await this.initializeAudioContext();

      const audioBuffer = this.soundCache.get(event);
      if (!audioBuffer) {
        console.warn(`音效不存在: ${event}`);
        return;
      }

      // 检查并发音效数量
      if (this.activeSounds.size >= this.maxConcurrentSounds) {
        console.warn("达到最大并发音效数量，跳过播放");
        return;
      }

      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();

      // 解析音频缓冲区（如果是Promise）
      const buffer =
        audioBuffer instanceof Promise ? await audioBuffer : audioBuffer;
      source.buffer = buffer;

      // 设置音量
      const volume = options.volume !== undefined ? options.volume : 1.0;
      gainNode.gain.value = volume;

      // 连接音频图
      source.connect(gainNode);
      gainNode.connect(this.soundGain);

      // 播放音效
      source.start(0);

      // 管理活跃音效
      this.activeSounds.add(source);
      source.onended = () => {
        this.activeSounds.delete(source);
      };
    } catch (error) {
      console.error(`播放音效失败 [${event}]:`, error);
    }
  }

  /**
   * 加载音频文件
   * @param {string} url - 音频文件URL
   * @returns {Promise<AudioBuffer>} 音频缓冲区
   */
  async loadAudioFile(url) {
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();

      if (!this.audioContext) {
        await this.initializeAudioContext();
      }

      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
      return audioBuffer;
    } catch (error) {
      console.error(`加载音频文件失败 [${url}]:`, error);
      return null;
    }
  }

  /**
   * 播放背景音乐
   * @param {string} musicName - 音乐名称
   * @param {Object} options - 播放选项
   */
  async playMusic(musicName, options = {}) {
    console.log(`🎵 尝试播放音乐: ${musicName}`);

    if (!this.config.musicEnabled) {
      console.log("🔇 音乐功能已禁用");
      return;
    }

    // 如果播放列表为空，不播放任何音乐
    if (this.musicPlaylist.length === 0) {
      console.log("🎵 音乐播放列表为空，跳过音乐播放");
      return;
    }

    try {
      await this.initializeAudioContext();

      // 停止当前音乐
      this.stopMusic();

      // 加载音乐文件（如果未缓存）
      let audioBuffer = this.musicCache.get(musicName);
      if (!audioBuffer) {
        audioBuffer = await this.loadAudioFile(
          `assets/audio/music/${musicName}`
        );
        if (audioBuffer) {
          this.musicCache.set(musicName, audioBuffer);
        } else {
          console.log(`无法加载音乐文件: ${musicName}，使用程序化背景音乐`);
          this.playGeneratedMusic();
          return;
        }
      }

      // 创建音频源和音量控制
      this.musicSource = this.audioContext.createBufferSource();
      this.musicSource.buffer = audioBuffer;
      this.musicSource.loop = options.loop !== false; // 默认循环播放

      // 连接到音乐音量控制
      this.musicSource.connect(this.musicGain);

      // 播放音乐
      this.musicSource.start(0);
      this.currentMusic = musicName;

      // 设置音乐结束回调
      this.musicSource.onended = () => {
        this.handleMusicEnded();
      };
    } catch (error) {
      console.error(`播放音乐失败 [${musicName}]:`, error);
    }
  }

  /**
   * 停止背景音乐
   */
  stopMusic() {
    // 停止音频源
    if (this.musicSource) {
      try {
        this.musicSource.stop();
      } catch (error) {
        // 音源可能已经停止
      }
      this.musicSource = null;
    }

    // 停止所有活跃的振荡器（程序化音乐）
    this.activeOscillators.forEach((oscillator) => {
      try {
        oscillator.stop();
      } catch (error) {
        // 振荡器可能已经停止
      }
    });
    this.activeOscillators = [];

    // 清除程序化音乐循环计时器
    if (this.musicLoopTimeout) {
      clearTimeout(this.musicLoopTimeout);
      this.musicLoopTimeout = null;
    }

    // 清除测试音调计时器
    if (this.testToneTimeout) {
      clearTimeout(this.testToneTimeout);
      this.testToneTimeout = null;
    }

    // 重置当前音乐状态
    this.currentMusic = null;

    // 清除暂停标记
    this.wasMusicPaused = false;

    console.log("🔇 背景音乐已停止");
  }
  /**
   * 暂停背景音乐
   */
  pauseMusic() {
    if (!this.isAudioContextInitialized) return;

    // 标记为由暂停触发
    this.wasMusicPaused = true;

    if (this.musicGain && this.audioContext) {
      try {
        this.musicGain.gain.setValueAtTime(0, this.audioContext.currentTime);
      } catch (e) {
        // defensive - ignore
      }
    }
  }

  /**
   * 恢复背景音乐
   */
  async resumeMusic() {
    if (!this.isAudioContextInitialized) return;

    try {
      // 确保音频上下文处于运行状态
      if (this.audioContext && this.audioContext.state === "suspended") {
        await this.audioContext.resume();
      }

      if (this.musicGain && this.audioContext) {
        try {
          this.musicGain.gain.setValueAtTime(
            this.config.musicVolume,
            this.audioContext.currentTime
          );
        } catch (e) {
          // defensive
        }
      }

      // 如果此前是通过暂停而不是完全停止音乐，或者当前没有音乐，则尝试重新播放程序化音乐
      if (
        (this.currentMusic === null || this.wasMusicPaused) &&
        this.config.musicEnabled
      ) {
        console.log("🎵 恢复时重新开始或继续背景音乐");
        // 清除暂停标记，playGeneratedMusic 会自行处理重复播放的保护
        this.wasMusicPaused = false;
        await this.playGeneratedMusic();
      }
    } catch (error) {
      console.warn("恢复背景音乐失败:", error);
    }
  }

  /**
   * 处理音乐结束事件
   */
  handleMusicEnded() {
    if (this.repeatMode === "one") {
      // 重复当前曲目
      this.playMusic(this.currentMusic);
    } else if (this.repeatMode === "playlist") {
      // 播放下一首
      this.playNextTrack();
    }
    // 'none' 模式下不做任何操作
  }

  /**
   * 播放下一首音乐
   */
  playNextTrack() {
    if (this.musicPlaylist.length === 0) return;

    if (this.shuffleMode) {
      // 随机播放
      this.currentTrackIndex = Math.floor(
        Math.random() * this.musicPlaylist.length
      );
    } else {
      // 顺序播放
      this.currentTrackIndex =
        (this.currentTrackIndex + 1) % this.musicPlaylist.length;
    }

    const nextTrack = this.musicPlaylist[this.currentTrackIndex];
    this.playMusic(nextTrack);
  }

  /**
   * 播放上一首音乐
   */
  playPreviousTrack() {
    if (this.musicPlaylist.length === 0) return;

    if (this.shuffleMode) {
      // 随机播放
      this.currentTrackIndex = Math.floor(
        Math.random() * this.musicPlaylist.length
      );
    } else {
      // 顺序播放
      this.currentTrackIndex =
        (this.currentTrackIndex - 1 + this.musicPlaylist.length) %
        this.musicPlaylist.length;
    }

    const previousTrack = this.musicPlaylist[this.currentTrackIndex];
    this.playMusic(previousTrack);
  }

  /**
   * 设置主音量
   * @param {number} volume - 音量 (0-1)
   */
  setMasterVolume(volume) {
    this.config.masterVolume = Math.max(0, Math.min(1, volume));

    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(
        this.config.masterVolume,
        this.audioContext.currentTime
      );
    }
  }

  /**
   * 设置音效音量
   * @param {number} volume - 音量 (0-1)
   */
  setSoundVolume(volume) {
    this.config.soundVolume = Math.max(0, Math.min(1, volume));

    if (this.soundGain) {
      this.soundGain.gain.setValueAtTime(
        this.config.soundVolume,
        this.audioContext.currentTime
      );
    }
  }

  /**
   * 设置音乐音量
   * @param {number} volume - 音量 (0-1)
   */
  setMusicVolume(volume) {
    this.config.musicVolume = Math.max(0, Math.min(1, volume));

    if (this.musicGain) {
      this.musicGain.gain.setValueAtTime(
        this.config.musicVolume,
        this.audioContext.currentTime
      );
    }
  }

  /**
   * 启用/禁用音效
   * @param {boolean} enabled - 是否启用
   */
  setSoundEnabled(enabled) {
    this.config.soundEnabled = enabled;

    if (!enabled) {
      // 停止所有音效
      this.stopAllSounds();
    }
  }

  /**
   * 启用/禁用音乐
   * @param {boolean} enabled - 是否启用
   */
  setMusicEnabled(enabled) {
    this.config.musicEnabled = enabled;

    if (!enabled) {
      this.stopMusic();
    }
  }

  /**
   * 停止所有音效
   */
  stopAllSounds() {
    for (const source of this.activeSounds) {
      try {
        source.stop();
      } catch (error) {
        // 音源可能已经停止
      }
    }
    this.activeSounds.clear();
  }

  /**
   * 设置重复模式
   * @param {string} mode - 重复模式 ('none', 'one', 'playlist')
   */
  setRepeatMode(mode) {
    if (["none", "one", "playlist"].includes(mode)) {
      this.repeatMode = mode;
    }
  }

  /**
   * 设置随机播放
   * @param {boolean} enabled - 是否启用随机播放
   */
  setShuffleMode(enabled) {
    this.shuffleMode = enabled;
  }

  /**
   * 预加载音频资源
   * @param {Array<string>} soundList - 音效列表
   * @param {Array<string>} musicList - 音乐列表
   */
  async preloadAudio(soundList = [], musicList = []) {
    const loadPromises = [];

    // 预加载音效
    for (const soundName of soundList) {
      if (!this.soundCache.has(soundName)) {
        const promise = this.loadAudioFile(
          `assets/audio/sounds/${soundName}`
        ).then((buffer) => {
          if (buffer) {
            this.soundCache.set(soundName, buffer);
          }
        });
        loadPromises.push(promise);
      }
    }

    // 预加载音乐
    for (const musicName of musicList) {
      if (!this.musicCache.has(musicName)) {
        const promise = this.loadAudioFile(
          `assets/audio/music/${musicName}`
        ).then((buffer) => {
          if (buffer) {
            this.musicCache.set(musicName, buffer);
          }
        });
        loadPromises.push(promise);
      }
    }

    try {
      await Promise.all(loadPromises);
      console.log("音频资源预加载完成");
    } catch (error) {
      console.error("音频资源预加载失败:", error);
    }
  }

  /**
   * 创建音效组合（用于复杂音效）
   * @param {Array} soundEvents - 音效事件数组
   * @param {Array} delays - 延迟数组（毫秒）
   */
  async playComboSound(soundEvents, delays = []) {
    for (let i = 0; i < soundEvents.length; i++) {
      const delay = delays[i] || 0;

      setTimeout(() => {
        this.playSound(soundEvents[i]);
      }, delay);
    }
  }

  /**
   * 应用音频效果
   * @param {AudioNode} source - 音频源
   * @param {Object} effects - 效果配置
   * @returns {AudioNode} 处理后的音频节点
   */
  applyAudioEffects(source, effects = {}) {
    let currentNode = source;

    // 混响效果
    if (effects.reverb) {
      const convolver = this.audioContext.createConvolver();
      convolver.buffer = this.createReverbImpulse(
        effects.reverb.roomSize,
        effects.reverb.decay
      );
      currentNode.connect(convolver);
      currentNode = convolver;
    }

    // 低通滤波器
    if (effects.lowpass) {
      const filter = this.audioContext.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = effects.lowpass.frequency;
      filter.Q.value = effects.lowpass.resonance || 1;
      currentNode.connect(filter);
      currentNode = filter;
    }

    // 延迟效果
    if (effects.delay) {
      const delay = this.audioContext.createDelay();
      const feedback = this.audioContext.createGain();
      const wetGain = this.audioContext.createGain();

      delay.delayTime.value = effects.delay.time;
      feedback.gain.value = effects.delay.feedback;
      wetGain.gain.value = effects.delay.wet;

      currentNode.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wetGain);

      currentNode = wetGain;
    }

    return currentNode;
  }

  /**
   * 创建混响脉冲响应
   * @param {number} roomSize - 房间大小
   * @param {number} decay - 衰减时间
   * @returns {AudioBuffer} 脉冲响应缓冲区
   */
  createReverbImpulse(roomSize, decay) {
    const length = this.audioContext.sampleRate * decay;
    const impulse = this.audioContext.createBuffer(
      2,
      length,
      this.audioContext.sampleRate
    );

    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const n = length - i;
        channelData[i] =
          (Math.random() * 2 - 1) * Math.pow(n / length, decay) * roomSize;
      }
    }

    return impulse;
  }

  /**
   * 获取音频配置
   * @returns {Object} 当前音频配置
   */
  getConfig() {
    return { ...this.config };
  }

  /**
   * 设置音频配置
   * @param {Object} newConfig - 新配置
   */
  setConfig(newConfig) {
    const oldConfig = { ...this.config };
    this.config = { ...this.config, ...newConfig };

    // 应用配置变更
    if (oldConfig.masterVolume !== this.config.masterVolume) {
      this.setMasterVolume(this.config.masterVolume);
    }
    if (oldConfig.soundVolume !== this.config.soundVolume) {
      this.setSoundVolume(this.config.soundVolume);
    }
    if (oldConfig.musicVolume !== this.config.musicVolume) {
      this.setMusicVolume(this.config.musicVolume);
    }
    if (oldConfig.soundEnabled !== this.config.soundEnabled) {
      this.setSoundEnabled(this.config.soundEnabled);
    }
    if (oldConfig.musicEnabled !== this.config.musicEnabled) {
      this.setMusicEnabled(this.config.musicEnabled);
    }
  }

  /**
   * 获取音频状态信息
   * @returns {Object} 音频状态
   */
  getStatus() {
    return {
      isInitialized: this.isAudioContextInitialized,
      currentMusic: this.currentMusic,
      activeSounds: this.activeSounds.size,
      soundCacheSize: this.soundCache.size,
      musicCacheSize: this.musicCache.size,
      config: this.getConfig(),
    };
  }

  /**
   * 播放程序化生成的背景音乐
   */
  async playGeneratedMusic() {
    if (!this.config.musicEnabled) {
      return;
    }

    // 防止重复播放
    if (this.currentMusic === "generated") {
      console.log("🎵 程序化音乐已在播放中，跳过重复播放");
      return;
    }

    try {
      // 确保音频上下文已初始化
      await this.initializeAudioContext();

      if (!this.audioContext) {
        console.warn("音频上下文初始化失败，无法播放程序化音乐");
        return;
      }

      // 先停止所有音乐
      this.stopMusic();

      // 确保 musicGain 存在并恢复到配置的音量（处理 pause 将 gain 设置为 0 的情况）
      if (this.musicGain && this.audioContext) {
        try {
          // 如果 audioContext 暂停，先恢复
          if (this.audioContext.state === "suspended") {
            await this.audioContext.resume();
            console.log("音频上下文已在 playGeneratedMusic 中恢复");
          }
          this.musicGain.gain.setValueAtTime(
            this.config.musicVolume,
            this.audioContext.currentTime
          );
        } catch (e) {
          console.warn("恢复 musicGain 时出错:", e);
        }
      }
      console.log("🎵 开始播放程序化背景音乐");

      // 设置状态
      this.currentMusic = "generated";

      // 先播放一个测试音调
      this.playTestTone();

      // 延迟播放主旋律
      this.testToneTimeout = setTimeout(() => {
        if (this.currentMusic === "generated") {
          this.playTetrisStyleMusic();
        }
      }, 500);
    } catch (error) {
      console.error("播放程序化音乐失败:", error);
    }
  }

  /**
   * 播放俄罗斯方块风格的背景音乐
   */
  playTetrisStyleMusic() {
    if (!this.config.musicEnabled || this.currentMusic !== "generated") {
      console.log("音乐已禁用或当前音乐不是程序化音乐");
      return;
    }

    if (!this.audioContext) {
      console.error("音频上下文未初始化，无法播放程序化音乐");
      return;
    }

    // 检查音频上下文状态
    if (this.audioContext.state === "suspended") {
      console.log("音频上下文被暂停，尝试恢复...");
      this.audioContext
        .resume()
        .then(() => {
          console.log("音频上下文已恢复");
          this.playTetrisStyleMusic();
        })
        .catch((error) => {
          console.error("恢复音频上下文失败:", error);
        });
      return;
    }

    const context = this.audioContext;
    const now = context.currentTime;

    console.log(
      "🎵 播放程序化音乐，当前时间:",
      now,
      "音频状态:",
      context.state
    );

    // 完整的俄罗斯方块主题旋律 (Korobeiniki - 完整版)
    const melodyA = [
      // A段主旋律 - 第一部分
      { note: 659.25, duration: 0.5 }, // E5
      { note: 493.88, duration: 0.25 }, // B4
      { note: 523.25, duration: 0.25 }, // C5
      { note: 587.33, duration: 0.5 }, // D5
      { note: 523.25, duration: 0.25 }, // C5
      { note: 493.88, duration: 0.25 }, // B4
      { note: 440.0, duration: 0.5 }, // A4
      { note: 440.0, duration: 0.25 }, // A4
      { note: 523.25, duration: 0.25 }, // C5
      { note: 659.25, duration: 0.5 }, // E5
      { note: 587.33, duration: 0.25 }, // D5
      { note: 523.25, duration: 0.25 }, // C5
      { note: 493.88, duration: 0.75 }, // B4
      { note: 523.25, duration: 0.25 }, // C5
      { note: 587.33, duration: 0.5 }, // D5
      { note: 659.25, duration: 0.5 }, // E5
      { note: 523.25, duration: 0.5 }, // C5
      { note: 440.0, duration: 0.5 }, // A4
      { note: 440.0, duration: 1.0 }, // A4
      { note: 0, duration: 0.25 }, // 休止符

      // A段主旋律 - 第二部分
      { note: 587.33, duration: 0.75 }, // D5
      { note: 698.46, duration: 0.25 }, // F5
      { note: 880.0, duration: 0.5 }, // A5
      { note: 783.99, duration: 0.25 }, // G5
      { note: 698.46, duration: 0.25 }, // F5
      { note: 659.25, duration: 0.75 }, // E5
      { note: 523.25, duration: 0.25 }, // C5
      { note: 659.25, duration: 0.5 }, // E5
      { note: 587.33, duration: 0.25 }, // D5
      { note: 523.25, duration: 0.25 }, // C5
      { note: 493.88, duration: 0.5 }, // B4
      { note: 493.88, duration: 0.25 }, // B4
      { note: 523.25, duration: 0.25 }, // C5
      { note: 587.33, duration: 0.5 }, // D5
      { note: 659.25, duration: 0.5 }, // E5
      { note: 523.25, duration: 0.5 }, // C5
      { note: 440.0, duration: 0.5 }, // A4
      { note: 440.0, duration: 1.0 }, // A4
      { note: 0, duration: 0.5 }, // 休止符
    ];

    const melodyB = [
      // B段副旋律
      { note: 659.25, duration: 0.5 }, // E5
      { note: 523.25, duration: 0.5 }, // C5
      { note: 587.33, duration: 0.5 }, // D5
      { note: 493.88, duration: 0.5 }, // B4
      { note: 523.25, duration: 0.5 }, // C5
      { note: 440.0, duration: 0.5 }, // A4
      { note: 415.3, duration: 0.5 }, // G#4
      { note: 440.0, duration: 1.0 }, // A4
      { note: 0, duration: 0.25 }, // 休止符

      { note: 659.25, duration: 0.5 }, // E5
      { note: 523.25, duration: 0.5 }, // C5
      { note: 587.33, duration: 0.5 }, // D5
      { note: 493.88, duration: 0.5 }, // B4
      { note: 523.25, duration: 0.25 }, // C5
      { note: 659.25, duration: 0.25 }, // E5
      { note: 880.0, duration: 0.75 }, // A5
      { note: 783.99, duration: 0.25 }, // G5
      { note: 659.25, duration: 1.0 }, // E5
      { note: 0, duration: 0.5 }, // 休止符
    ];

    // 创建完整的旋律序列：A-A-B-A
    const fullMelody = [
      ...melodyA, // 第一遍A段
      ...melodyA, // 第二遍A段
      ...melodyB, // B段
      ...melodyA, // 第三遍A段
    ];

    let currentTime = now;

    // 播放完整旋律
    fullMelody.forEach(({ note, duration }, index) => {
      if (note > 0) {
        // 跳过休止符
        // 主旋律 (提高音量)
        this.playTone(note, currentTime, duration, 0.5);

        // 添加八度低音和声 (提高音量)
        if (note > 200) {
          // 避免过低的频率
          this.playTone(note / 2, currentTime, duration, 0.2);
        }

        // 添加五度和声 (提高音量)
        if (index % 4 === 0) {
          // 每4个音符添加一次和声
          this.playTone(note * 1.5, currentTime, duration, 0.15);
        }

        if (index < 10) {
          // 只显示前10个音符的日志，避免控制台刷屏
          console.log(
            `播放音符 ${
              index + 1
            }: ${note}Hz, 开始时间: ${currentTime}, 持续: ${duration}s`
          );
        }
      }
      currentTime += duration;
    });

    // 计算总时长并设置循环
    const totalDuration = fullMelody.reduce(
      (sum, note) => sum + note.duration,
      0
    );

    // 设置循环播放
    this.musicLoopTimeout = setTimeout(() => {
      if (this.currentMusic === "generated" && this.config.musicEnabled) {
        this.playTetrisStyleMusic();
      }
    }, totalDuration * 1000);
  }

  /**
   * 播放测试音调
   */
  playTestTone() {
    if (!this.audioContext) return;

    const context = this.audioContext;
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(440, context.currentTime); // A4

    gainNode.gain.setValueAtTime(0.3, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      context.currentTime + 0.5
    );

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    oscillator.start(context.currentTime);
    oscillator.stop(context.currentTime + 0.5);

    console.log("🔊 播放测试音调: 440Hz");
  }

  /**
   * 播放单个音调
   * @param {number} frequency - 频率 (Hz)
   * @param {number} startTime - 开始时间
   * @param {number} duration - 持续时间 (秒)
   * @param {number} volume - 音量 (0-1)
   * @param {string} waveform - 波形类型
   */
  playTone(frequency, startTime, duration, volume = 0.1, waveform = "square") {
    if (!this.audioContext) {
      return;
    }

    const context = this.audioContext;

    // 创建振荡器和增益节点
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    // 设置波形 (根据频率选择合适的波形)
    if (frequency < 300) {
      oscillator.type = "triangle"; // 低音用三角波
    } else if (frequency > 800) {
      oscillator.type = "sawtooth"; // 高音用锯齿波
    } else {
      oscillator.type = "square"; // 中音用方波
    }
    oscillator.frequency.setValueAtTime(frequency, startTime);

    // 设置音量包络 (快速攻击，缓慢衰减)
    const finalVolume =
      volume * this.config.musicVolume * this.config.masterVolume;
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(finalVolume, startTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(
      finalVolume * 0.7,
      startTime + duration * 0.7
    );
    gainNode.gain.exponentialRampToValueAtTime(
      0.001,
      startTime + duration - 0.02
    );
    gainNode.gain.setValueAtTime(0, startTime + duration);

    // 连接音频节点
    oscillator.connect(gainNode);

    // 直接连接到目标输出（避免musicGain可能的问题）
    if (this.musicGain) {
      gainNode.connect(this.musicGain);
    } else {
      gainNode.connect(context.destination);
    }

    // 开始和停止播放
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);

    // 将振荡器添加到活跃列表中
    this.activeOscillators.push(oscillator);

    // 在振荡器结束后从活跃列表中移除
    oscillator.onended = () => {
      const index = this.activeOscillators.indexOf(oscillator);
      if (index > -1) {
        this.activeOscillators.splice(index, 1);
      }
    };

    // 只在调试时显示日志
    if (Math.random() < 0.1) {
      // 只显示10%的音符日志
      console.log(
        `音符播放: ${frequency}Hz, 音量: ${finalVolume}, 活跃振荡器数: ${this.activeOscillators.length}`
      );
    }
  }

  /**
   * 销毁音效服务
   */
  destroy() {
    // 停止所有音频
    this.stopAllSounds();
    this.stopMusic();

    // 清除循环计时器
    if (this.musicLoopTimeout) {
      clearTimeout(this.musicLoopTimeout);
      this.musicLoopTimeout = null;
    }

    // 关闭音频上下文
    if (this.audioContext) {
      this.audioContext.close();
    }

    // 清空缓存
    this.soundCache.clear();
    this.musicCache.clear();
    this.activeSounds.clear();

    console.log("音效服务已销毁");
  }
}
