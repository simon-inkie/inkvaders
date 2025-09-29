// Audio Manager for Space Inkvaders
// Handles all sound effects, music, and audio transitions

export interface AudioConfig {
  sfxVolume: number;
  musicVolume: number;
  enabled: boolean;
}

export class AudioManager {
  private scene: Phaser.Scene;
  private config: AudioConfig;

  // Audio references
  private currentMusic?: Phaser.Sound.BaseSound;
  private musicFadeTween?: Phaser.Tweens.Tween;

  // SFX cache for quick access
  private sfxCache: Map<string, Phaser.Sound.BaseSound> = new Map();

  // Wave music system
  private currentWave: number = 1;
  private waveMusic: string[] = ['wave_1', 'wave_2', 'wave_3', 'wave_4', 'wave_5'];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.config = {
      sfxVolume: 0.3,  // 20% default volume
      musicVolume: 0.9, // 90% default volume
      enabled: true
    };

    console.log('🔊 AudioManager initialized');
  }

  // ===== INITIALIZATION =====

  preloadAudio() {
    console.log('🎵 Preloading audio files...');

    const audioPath = 'assets/audio/';

    // Load all SFX
    const sfxFiles = [
      'player_shoot',
      'player_shoot2',
      'player_hit',
      'alien_destroy',
      'alien_shoot',
      'ufo_destroy',
      'weapon_pickup',
      'weapon_activate',
      'wave_complete',
      'wave_complete2',
      'game_over',
      'start',
      'explosion1',
      'explosion2',
      'something_appeared',
      'dundun'
    ];

    sfxFiles.forEach(sfx => {
      this.scene.load.audio(sfx, `${audioPath}${sfx}.mp3`);
    });

    // Load wave music (when available)
    this.waveMusic.forEach(track => {
      // Only load if file exists - graceful fallback
      this.scene.load.audio(track, `${audioPath}${track}.mp3`);
    });

    console.log(`🎵 Queued ${sfxFiles.length} SFX + ${this.waveMusic.length} music tracks for loading`);
  }

  initialize() {
    console.log('🔊 Initializing audio cache...');

    // Cache all SFX for quick access
    const sfxList = [
      'player_shoot', 'player_shoot2', 'player_hit', 'alien_destroy', 'alien_shoot', 'ufo_destroy',
      'weapon_pickup', 'weapon_activate', 'wave_complete', 'wave_complete2',
      'game_over', 'start', 'explosion1', 'explosion2', 'something_appeared', 'dundun'
    ];

    sfxList.forEach(sfx => {
      if (this.scene.cache.audio.exists(sfx)) {
        const sound = this.scene.sound.add(sfx, { volume: this.config.sfxVolume });
        this.sfxCache.set(sfx, sound);
      } else {
        console.warn(`🔇 Audio file missing: ${sfx}.mp3`);
      }
    });

    console.log(`🔊 Cached ${this.sfxCache.size} sound effects`);
  }

  // ===== SFX PLAYBACK =====

  playSFX(soundKey: string, options: { volume?: number; loop?: boolean } = {}) {
    if (!this.config.enabled) return;

    const sound = this.sfxCache.get(soundKey);
    if (sound) {
      const volume = (options.volume ?? 1) * this.config.sfxVolume;
      sound.play({ volume, loop: options.loop ?? false });
    } else {
      console.warn(`🔇 SFX not found: ${soundKey}`);
    }
  }

  stopSFX(soundKey: string) {
    const sound = this.sfxCache.get(soundKey);
    if (sound) {
      sound.stop();
    }
  }

  // ===== SPECIFIC GAME SOUNDS =====

  // Player actions
  playerShoot() { this.playSFX('player_shoot'); }
  playerShootSecondary() { this.playSFX('player_shoot2'); }
  playerHit() { this.playSFX('player_hit', { volume: 1.2 }); }

  // Enemy actions
  alienDestroy() {
    // Alternate between explosion sounds for variety
    const explosionSound = Math.random() < 0.5 ? 'explosion1' : 'explosion2';
    this.playSFX(explosionSound);
  }
  alienShoot() { this.playSFX('alien_shoot'); }
  ufoDestroy() { this.playSFX('ufo_destroy', { volume: 1.3 }); }

  // Weapon system
  weaponPickup() { this.playSFX('weapon_pickup', { volume: 1.1 }); }
  weaponActivate() { this.playSFX('weapon_activate'); }
  somethingAppeared() { this.playSFX('something_appeared', { volume: 1.2 }); }

  // Game events
  waveComplete() {
    // Use primary wave complete sound (could alternate later)
    this.playSFX('wave_complete', { volume: 1.3 });
  }
  gameOver() { this.playSFX('game_over', { volume: 1.4 }); }
  gameStart() { this.playSFX('start'); }

  // ===== MUSIC SYSTEM =====

  playWaveMusic(wave: number, volume?: number) {
    console.log(`🎵 playWaveMusic called: wave=${wave}, audio enabled=${this.config.enabled}`);

    if (!this.config.enabled) {
      console.log('🔇 Audio disabled, skipping wave music');
      return;
    }

    this.currentWave = wave;

    // Determine which track to play (cycle through 5 tracks)
    const trackIndex = (wave - 1) % this.waveMusic.length;
    const trackKey = this.waveMusic[trackIndex];

    console.log(`🎵 Playing wave ${wave} music: ${trackKey} (index ${trackIndex})`);

    // Check if the same track is already playing
    if (this.currentMusic && this.currentMusic.key === trackKey && this.currentMusic.isPlaying) {
      console.log(`🎵 Track ${trackKey} is already playing, not restarting`);
      return;
    }

    // Check if track exists
    const trackExists = this.scene.cache.audio.exists(trackKey);
    console.log(`🎵 Track ${trackKey} exists in cache: ${trackExists}`);

    if (!trackExists) {
      console.warn(`🔇 Wave music not found: ${trackKey}.mp3 - continuing without music`);
      // List available audio files for debugging
      const availableAudio = this.scene.cache.audio.entries.entries();
      console.log('Available audio files:', Array.from(availableAudio).map(([key]) => key));
      return;
    }

    // Stop current music immediately and start new track (no fade during cutscenes)
    if (this.currentMusic) {
      console.log(`🎵 Stopping current music and switching to ${trackKey}`);
      this.stopAllMusic();
    }

    // Start new track immediately
    this.startNewTrack(trackKey, volume);
  }


  private startNewTrack(trackKey: string, volume?: number) {
    console.log(`🎵 Starting new track: ${trackKey}`);

    this.currentMusic = this.scene.sound.add(trackKey, {
      volume: volume ? volume : this.config.musicVolume,
      loop: true
    });

    console.log(`🎵 Music object created, playing...`);
    this.currentMusic.play();

    console.log(`🎵 Music started, volume: ${this.currentMusic.volume}, target volume: ${this.config.musicVolume}`);
    console.log(`🎵 Music should now be playing at ${(this.config.musicVolume * 100).toFixed(0)}% volume!`);
  }

  // ===== CUTSCENE MUSIC =====

  startUFOCutsceneMusic() {
    console.log('🎵 Starting UFO cutscene music (dundun)');

    // Fade out any current music
    if (this.currentMusic) {
      this.fadeOutMusic(1000);
    }

    // Start dundun loop after fade
    this.scene.time.delayedCall(1000, () => {
      if (this.scene.cache.audio.exists('dundun')) {
        this.currentMusic = this.scene.sound.add('dundun', {
          volume: this.config.musicVolume * 0.8, // Slightly quieter for cutscene
          loop: true
        });
        this.currentMusic.play();
      }
    });
  }

  stopUFOCutsceneMusic() {
    console.log('🎵 Stopping UFO cutscene music');

    if (this.currentMusic) {
      this.fadeOutMusic(1500); // Longer fade for dramatic effect
    }
  }

  // ===== MUSIC CONTROL =====

  fadeOutMusic(duration: number = 2000, onComplete?: () => void) {
    console.log(`🎵 fadeOutMusic called: current music exists=${!!this.currentMusic}, duration=${duration}`);

    if (!this.currentMusic) {
      console.log(`🎵 No current music to fade out, calling onComplete immediately`);
      onComplete?.();
      return;
    }

    // Cancel any existing fade
    if (this.musicFadeTween) {
      console.log(`🎵 Destroying existing fade tween`);
      this.musicFadeTween.destroy();
    }

    console.log(`🎵 Starting fade out tween for current music`);
    this.musicFadeTween = this.scene.tweens.add({
      targets: this.currentMusic,
      volume: 0,
      duration,
      ease: 'Power2.easeInOut',
      onComplete: () => {
        console.log(`🎵 Fade out complete, stopping current music and calling onComplete`);
        if (this.currentMusic) {
          this.currentMusic.stop();
          this.currentMusic = undefined;
        }
        this.musicFadeTween = undefined;
        onComplete?.();
      }
    });
  }

  stopAllMusic() {
    if (this.currentMusic) {
      this.currentMusic.stop();
      this.currentMusic = undefined;
    }

    if (this.musicFadeTween) {
      this.musicFadeTween.destroy();
      this.musicFadeTween = undefined;
    }
  }

  // ===== VOLUME CONTROLS =====

  setSFXVolume(volume: number) {
    this.config.sfxVolume = Phaser.Math.Clamp(volume, 0, 1);
    console.log(`🔊 SFX volume: ${(this.config.sfxVolume * 100).toFixed(0)}%`);
  }

  setMusicVolume(volume: number) {
    this.config.musicVolume = Phaser.Math.Clamp(volume, 0, 1);

    if (this.currentMusic) {
      this.currentMusic.setVolume(this.config.musicVolume);
    }

    console.log(`🎵 Music volume: ${(this.config.musicVolume * 100).toFixed(0)}%`);
  }

  toggleAudio(): boolean {
    this.config.enabled = !this.config.enabled;

    if (!this.config.enabled) {
      this.stopAllMusic();
    }

    console.log(`🔊 Audio ${this.config.enabled ? 'enabled' : 'disabled'}`);
    return this.config.enabled;
  }

  // ===== UTILITY =====

  getConfig(): AudioConfig {
    return { ...this.config };
  }

  getCurrentWave(): number {
    return this.currentWave;
  }

  destroy() {
    console.log('🔊 Destroying AudioManager');

    this.stopAllMusic();
    this.sfxCache.clear();

    if (this.musicFadeTween) {
      this.musicFadeTween.destroy();
    }
  }
}

// Singleton instance
let instance: AudioManager | null = null;

export const getAudioManager = (): AudioManager => {
  if (!instance) {
    throw new Error('AudioManager not initialized! Call setAudioManager() first.');
  }
  return instance;
};

export const setAudioManager = (manager: AudioManager): void => {
  instance = manager;
};