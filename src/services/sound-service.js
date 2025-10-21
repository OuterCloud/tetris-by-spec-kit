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
      masterVolume: 0.7,
      musicVolume: 0.6,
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
          console.warn(`无法加载音乐文件: ${musicName}`);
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
    if (this.musicSource) {
      try {
        this.musicSource.stop();
      } catch (error) {
        // 音源可能已经停止
      }
      this.musicSource = null;
      this.currentMusic = null;
    }
  }

  /**
   * 暂停背景音乐
   */
  pauseMusic() {
    if (this.musicGain) {
      this.musicGain.gain.setValueAtTime(0, this.audioContext.currentTime);
    }
  }

  /**
   * 恢复背景音乐
   */
  resumeMusic() {
    if (this.musicGain) {
      this.musicGain.gain.setValueAtTime(
        this.config.musicVolume,
        this.audioContext.currentTime
      );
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
   * 销毁音效服务
   */
  destroy() {
    // 停止所有音频
    this.stopAllSounds();
    this.stopMusic();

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
