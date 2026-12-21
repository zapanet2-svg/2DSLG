(() => {
  'use strict';

  /* =====================================================================
   * 1. 画像アセット設定（assets/tiles/ ・ assets/units/ に対応）
   *    画像を配置したら useExternal を true に切り替えてください。
   *    未指定 / 読み込み失敗時は内蔵ドット絵を自動でフォールバック使用します。
   * ===================================================================== */
  const ASSET_CONFIG = {
    useExternal: false,
    version: '1', // 画像更新時のキャッシュ回避用
    tiles: {
      plain:    'assets/tiles/plain.png',
      road:     'assets/tiles/road.png',
      forest:   'assets/tiles/forest.png',
      mountain: 'assets/tiles/mountain.png',
      river:    'assets/tiles/river.png',
      bridge:   'assets/tiles/bridge.png',
      town:     'assets/tiles/town.png',
      castle:   'assets/tiles/castle.png'
    },
    units: {
      player_king:     'assets/units/player_king.png',
      player_emperor:  'assets/units/player_emperor.png',
      player_fighter:  'assets/units/player_fighter.png',
      player_hero:     'assets/units/player_hero.png',
      player_cavalry:  'assets/units/player_cavalry.png',
      player_paladin:  'assets/units/player_paladin.png',
      player_archer:   'assets/units/player_archer.png',
      player_sniper:   'assets/units/player_sniper.png',
      player_mage:     'assets/units/player_mage.png',
      player_wizard:   'assets/units/player_wizard.png',
      player_flyer:    'assets/units/player_flyer.png',
      player_dragon:   'assets/units/player_dragon.png',

      enemy_king:      'assets/units/enemy_king.png',
      enemy_emperor:   'assets/units/enemy_emperor.png',
      enemy_fighter:   'assets/units/enemy_fighter.png',
      enemy_hero:      'assets/units/enemy_hero.png',
      enemy_cavalry:   'assets/units/enemy_cavalry.png',
      enemy_paladin:   'assets/units/enemy_paladin.png',
      enemy_archer:    'assets/units/enemy_archer.png',
      enemy_sniper:    'assets/units/enemy_sniper.png',
      enemy_mage:      'assets/units/enemy_mage.png',
      enemy_wizard:    'assets/units/enemy_wizard.png',
      enemy_flyer:     'assets/units/enemy_flyer.png',
      enemy_dragon:    'assets/units/enemy_dragon.png'
    }
  };

  /* =====================================================================
   * 2. 内蔵効果音エンジン（Web Audio API・外部音源不要・iPhone対応）
   * ===================================================================== */
  const SoundFX = {
    ctx: null,
    enabled: true,

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    tone(freq, dur, type = 'square', gainPeak = 0.08, delay = 0, slideTo = null) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.ctx) return;

      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },

    noise(dur, gainPeak = 0.09, delay = 0) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.ctx) return;

      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const gain = this.ctx.createGain();
      const t0 = this.ctx.currentTime + delay;
      gain.gain.setValueAtTime(gainPeak, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t0);
    },

    play(name) {
      if (!this.enabled) return;
      switch (name) {
        case 'select':
          this.tone(660, 0.055, 'square', 0.055);
          break;
        case 'confirm':
          this.tone(587, 0.05, 'square', 0.06);
          this.tone(880, 0.08, 'square', 0.06, 0.05);
          break;
        case 'cancel':
          this.tone(330, 0.07, 'triangle', 0.08, 0, 210);
          break;
        case 'move':
          this.tone(180, 0.045, 'triangle', 0.07, 0, 120);
          break;
        case 'attack':
          this.noise(0.11, 0.12);
          this.tone(170, 0.13, 'sawtooth', 0.09, 0, 55);
          break;
        case 'ko':
          this.noise(0.24, 0.14);
          this.tone(240, 0.28, 'sawtooth', 0.1, 0, 48);
          break;
        case 'capture':
          this.tone(523, 0.07, 'square', 0.06, 0);
          this.tone(659, 0.07, 'square', 0.06, 0.07);
          this.tone(784, 0.14, 'square', 0.065, 0.14);
          break;
        case 'recruit':
          this.tone(784, 0.06, 'square', 0.06, 0);
          this.tone(1047, 0.13, 'square', 0.06, 0.06);
          break;
        case 'levelup':
          this.tone(523, 0.07, 'square', 0.06, 0);
          this.tone(659, 0.07, 'square', 0.06, 0.07);
          this.tone(784, 0.07, 'square', 0.06, 0.14);
          this.tone(1047, 0.18, 'square', 0.07, 0.21);
          break;
        case 'promote':
          this.tone(440, 0.08, 'square', 0.065, 0);
          this.tone(554, 0.08, 'square', 0.065, 0.08);
          this.tone(659, 0.08, 'square', 0.065, 0.16);
          this.tone(880, 0.12, 'square', 0.07, 0.24);
          this.tone(1108, 0.24, 'square', 0.075, 0.36);
          break;
        case 'turn':
          this.tone(440, 0.08, 'triangle', 0.08, 0);
          this.tone(660, 0.14, 'triangle', 0.08, 0.08);
          break;
        case 'win':
          this.tone(523, 0.1, 'square', 0.065, 0);
          this.tone(659, 0.1, 'square', 0.065, 0.1);
          this.tone(784, 0.1, 'square', 0.065, 0.2);
          this.tone(1047, 0.34, 'square', 0.075, 0.3);
          break;
        case 'lose':
          this.tone(392, 0.14, 'sawtooth', 0.065, 0);
          this.tone(330, 0.14, 'sawtooth', 0.065, 0.14);
          this.tone(262, 0.34, 'sawtooth', 0.07, 0.28, 196);
          break;
      }
    }
  };

  const TILE_SIZE = 52;
  const MAP_COLS = 12;
  const MAP_ROWS = 12;

  /* =====================================================================
   * 3. 地形・相性・ユニット定義
   * ===================================================================== */
  const TERRAIN = {
    plain:    { id: 'plain',    name: '平地',   def: 0, moveCost: { foot: 1, cav: 1,  fly: 1 }, heal: 0, income: 0,  passable: true },
    road:     { id: 'road',     name: '街道',   def: 0, moveCost: { foot: 1, cav: 1,  fly: 1 }, heal: 0, income: 0,  passable: true },
    forest:   { id: 'forest',   name: '森',     def: 2, moveCost: { foot: 2, cav: 3,  fly: 1 }, heal: 0, income: 0,  passable: true },
    mountain: { id: 'mountain', name: '山',     def: 3, moveCost: { foot: 3, cav: 99, fly: 1 }, heal: 0, income: 0,  passable: true },
    river:    { id: 'river',    name: '川',     def: 0, moveCost: { foot: 99, cav: 99, fly: 1 }, heal: 0, income: 0, passable: false },
    bridge:   { id: 'bridge',   name: '橋',     def: 0, moveCost: { foot: 1, cav: 1,  fly: 1 }, heal: 0, income: 0,  passable: true },
    town:     { id: 'town',     name: '街',     def: 2, moveCost: { foot: 1, cav: 1,  fly: 1 }, heal: 4, income: 40, passable: true },
    castle:   { id: 'castle',   name: '城',     def: 3, moveCost: { foot: 1, cav: 1,  fly: 1 }, heal: 6, income: 60, passable: true }
  };

  // p=平地 r=街道 f=森 m=山 w=川 b=橋 t=街 c=城
  const STAGE1_LAYOUT = [
    'mmffpppppbtc',
    'mfppprrprtpc',
    'fppprpprpppm',
    'pppmpwwbwwtm',
    'pptpmwpppwwp',
    'pprrwwtppwfp',
    'pfwppptwrrpp',
    'pwwpppwwmtpp',
    'mtwwbwwmpppp',
    'mppprpprppfm',
    'cprtrrpppfpm',
    'ctbppppppffm'
  ];

  const CHAR_TO_TERRAIN = {
    p: 'plain', r: 'road', f: 'forest', m: 'mountain',
    w: 'river', b: 'bridge', t: 'town', c: 'castle'
  };

  const AFFINITY_LABEL = {
    king:    '王族',
    soldier: '歩兵',
    cavalry: '騎馬',
    archer:  '弓兵',
    mage:    '魔法',
    flyer:   '飛行'
  };

  const AFFINITY_TABLE = {
    king:    { soldier: 1.15, cavalry: 1.0,  archer: 1.1,  mage: 1.0,  flyer: 1.0,  king: 1.0 },
    soldier: { soldier: 1.0,  cavalry: 0.85, archer: 1.25, mage: 1.1,  flyer: 0.9,  king: 0.95 },
    cavalry: { soldier: 1.25, cavalry: 1.0,  archer: 1.2,  mage: 0.85, flyer: 0.85, king: 1.0 },
    archer:  { soldier: 1.0,  cavalry: 0.9,  archer: 1.0,  mage: 1.1,  flyer: 1.45, king: 0.95 },
    mage:    { soldier: 1.15, cavalry: 1.3,  archer: 1.0,  mage: 1.0,  flyer: 1.15, king: 1.0 },
    flyer:   { soldier: 1.2,  cavalry: 1.15, archer: 0.8,  mage: 1.25, flyer: 1.0,  king: 1.0 }
  };

  const UNIT_CLASSES = {
    king:     { name: 'キング',     type: 'king',    moveType: 'foot', sprite: 'king',     hp: 30, atk: 13, def: 6, move: 4, minRange: 1, maxRange: 1, cost: 0,   promoteAt: 3,    next: 'emperor' },
    emperor:  { name: 'ロード',     type: 'king',    moveType: 'foot', sprite: 'emperor',  hp: 38, atk: 17, def: 8, move: 5, minRange: 1, maxRange: 1, cost: 0,   promoteAt: null, next: null },
    fighter:  { name: 'ファイター', type: 'soldier', moveType: 'foot', sprite: 'fighter',  hp: 24, atk: 11, def: 5, move: 4, minRange: 1, maxRange: 1, cost: 80,  promoteAt: 3,    next: 'hero' },
    hero:     { name: 'ヒーロー',   type: 'soldier', moveType: 'foot', sprite: 'hero',     hp: 32, atk: 15, def: 7, move: 5, minRange: 1, maxRange: 1, cost: 0,   promoteAt: null, next: null },
    cavalry:  { name: 'ナイト',     type: 'cavalry', moveType: 'cav',  sprite: 'cavalry',  hp: 26, atk: 12, def: 5, move: 6, minRange: 1, maxRange: 1, cost: 130, promoteAt: 3,    next: 'paladin' },
    paladin:  { name: 'パラディン', type: 'cavalry', moveType: 'cav',  sprite: 'paladin',  hp: 35, atk: 16, def: 8, move: 6, minRange: 1, maxRange: 1, cost: 0,   promoteAt: null, next: null },
    archer:   { name: 'アーチャー', type: 'archer',  moveType: 'foot', sprite: 'archer',   hp: 20, atk: 11, def: 3, move: 4, minRange: 1, maxRange: 2, cost: 110, promoteAt: 3,    next: 'sniper' },
    sniper:   { name: 'スナイパー', type: 'archer',  moveType: 'foot', sprite: 'sniper',   hp: 27, atk: 15, def: 5, move: 4, minRange: 1, maxRange: 3, cost: 0,   promoteAt: null, next: null },
    mage:     { name: 'メイジ',     type: 'mage',    moveType: 'foot', sprite: 'mage',     hp: 19, atk: 13, def: 2, move: 4, minRange: 1, maxRange: 2, cost: 140, promoteAt: 3,    next: 'wizard' },
    wizard:   { name: 'ウィザード', type: 'mage',    moveType: 'foot', sprite: 'wizard',   hp: 26, atk: 17, def: 4, move: 4, minRange: 1, maxRange: 3, cost: 0,   promoteAt: null, next: null },
    flyer:    { name: 'ワイバーン', type: 'flyer',   moveType: 'fly',  sprite: 'flyer',    hp: 23, atk: 12, def: 4, move: 6, minRange: 1, maxRange: 1, cost: 170, promoteAt: 3,    next: 'dragon' },
    dragon:   { name: 'ドラゴン',   type: 'flyer',   moveType: 'fly',  sprite: 'dragon',   hp: 34, atk: 18, def: 7, move: 7, minRange: 1, maxRange: 1, cost: 0,   promoteAt: null, next: null }
  };

  const RECRUITABLE = ['fighter', 'archer', 'cavalry', 'mage', 'flyer'];

  /* =====================================================================
   * 4. 画像ローダー & 内蔵ドット絵ジェネレーター
   * ===================================================================== */
  const spriteCache = { tiles: {}, units: {} };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function loadImagePromise(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      const sep = src.includes('?') ? '&' : '?';
      img.src = ASSET_CONFIG.version ? `${src}${sep}v=${ASSET_CONFIG.version}` : src;
    });
  }

  function generateTileCanvas(id) {
    const c = makeCanvas(32, 32);
    const g = c.getContext('2d');

    if (id === 'plain') {
      g.fillStyle = '#4e9143';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#5ca44f';
      for (let i = 0; i < 14; i++) g.fillRect((i * 11) % 30, (i * 7) % 30, 2, 2);
      g.fillStyle = '#3f7c36';
      g.fillRect(5, 8, 2, 3);
      g.fillRect(21, 20, 2, 3);
    } else if (id === 'road') {
      g.fillStyle = '#4e9143';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#c5a572';
      g.fillRect(2, 2, 28, 28);
      g.fillStyle = '#b4925e';
      g.fillRect(6, 7, 4, 3);
      g.fillRect(19, 17, 5, 3);
      g.fillRect(10, 23, 3, 2);
    } else if (id === 'forest') {
      g.fillStyle = '#3d7835';
      g.fillRect(0, 0, 32, 32);
      const drawTree = (tx, ty) => {
        g.fillStyle = '#5b3a22'; g.fillRect(tx - 1, ty + 4, 3, 5);
        g.fillStyle = '#1f5426'; g.fillRect(tx - 6, ty - 2, 12, 7);
        g.fillStyle = '#2d7635'; g.fillRect(tx - 5, ty - 5, 10, 6);
        g.fillStyle = '#4ca447'; g.fillRect(tx - 3, ty - 7, 6, 4);
      };
      drawTree(9, 10); drawTree(22, 11); drawTree(15, 21);
    } else if (id === 'mountain') {
      g.fillStyle = '#597f45'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#6c665f';
      g.beginPath(); g.moveTo(2, 29); g.lineTo(14, 5); g.lineTo(24, 29); g.closePath(); g.fill();
      g.fillStyle = '#8b8378';
      g.beginPath(); g.moveTo(14, 5); g.lineTo(24, 29); g.lineTo(16, 29); g.closePath(); g.fill();
      g.fillStyle = '#7e766c';
      g.beginPath(); g.moveTo(14, 29); g.lineTo(23, 10); g.lineTo(31, 29); g.closePath(); g.fill();
      g.fillStyle = '#eee8dd';
      g.beginPath(); g.moveTo(14, 5); g.lineTo(10, 13); g.lineTo(18, 13); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(23, 10); g.lineTo(20, 16); g.lineTo(26, 16); g.closePath(); g.fill();
    } else if (id === 'river') {
      g.fillStyle = '#296fb3'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#4295dc';
      g.fillRect(3, 6, 10, 2); g.fillRect(16, 15, 11, 2); g.fillRect(6, 24, 12, 2);
      g.fillStyle = '#99d2ff';
      g.fillRect(5, 6, 4, 1); g.fillRect(19, 15, 4, 1);
    } else if (id === 'bridge') {
      g.fillStyle = '#296fb3'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#8f5d32'; g.fillRect(0, 6, 32, 20);
      g.fillStyle = '#b9824e';
      for (let x = 2; x < 32; x += 6) g.fillRect(x, 8, 4, 16);
      g.fillStyle = '#5a3619';
      g.fillRect(0, 5, 32, 2); g.fillRect(0, 25, 32, 2);
    } else if (id === 'town') {
      g.fillStyle = '#549647'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#d3b888'; g.fillRect(4, 21, 24, 8);
      g.fillStyle = '#e7dfcf'; g.fillRect(5, 15, 10, 9);
      g.fillStyle = '#b04838'; g.fillRect(4, 11, 12, 4);
      g.fillStyle = '#5a3a22'; g.fillRect(8, 19, 4, 5);
      g.fillStyle = '#efe8da'; g.fillRect(16, 12, 11, 12);
      g.fillStyle = '#c45240'; g.fillRect(15, 8, 13, 4);
      g.fillStyle = '#4f3320'; g.fillRect(20, 19, 3, 5);
      g.fillStyle = '#ffe285'; g.fillRect(18, 14, 3, 3);
    } else if (id === 'castle') {
      g.fillStyle = '#4e8a42'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#cfd4dc'; g.fillRect(3, 12, 26, 16);
      g.fillStyle = '#9aa2af'; g.fillRect(3, 24, 26, 4);
      for (let x = 3; x <= 25; x += 5) {
        g.fillStyle = '#e3e8f0'; g.fillRect(x, 9, 3, 4);
      }
      g.fillStyle = '#dde2ea'; g.fillRect(10, 4, 12, 18);
      g.fillStyle = '#3b64a6'; g.fillRect(9, 2, 14, 4);
      g.fillStyle = '#ffd166'; g.fillRect(15, 0, 2, 4);
      g.fillStyle = '#3b2517'; g.fillRect(12, 19, 8, 9);
      g.fillStyle = '#5c3c24'; g.fillRect(13, 20, 6, 7);
    }
    return c;
  }

  function generateUnitCanvas(spriteId, team) {
    const c = makeCanvas(32, 32);
    const g = c.getContext('2d');

    const primary = team === 'player' ? '#2c77e3' : '#cf3838';
    const light   = team === 'player' ? '#70b3ff' : '#ff7b7b';
    const dark    = team === 'player' ? '#173e7c' : '#731919';
    const gold    = '#ffd166';
    const skin    = '#ffd2ad';

    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(16, 27, 10, 4, 0, 0, Math.PI * 2); g.fill();

    const drawHumanBase = (armored = false) => {
      g.fillStyle = dark; g.fillRect(9, 13, 14, 12);
      g.fillStyle = armored ? '#d8dde6' : primary; g.fillRect(11, 13, 10, 10);
      g.fillStyle = armored ? primary : light; g.fillRect(12, 14, 8, 3);
      g.fillStyle = '#3a2d24'; g.fillRect(11, 23, 4, 4); g.fillRect(17, 23, 4, 4);
      g.fillStyle = skin; g.fillRect(11, 6, 10, 7);
      g.fillStyle = '#1b1b1b'; g.fillRect(13, 9, 2, 2); g.fillRect(17, 9, 2, 2);
    };

    if (spriteId === 'king' || spriteId === 'emperor') {
      drawHumanBase(spriteId === 'emperor');
      g.fillStyle = gold;
      g.fillRect(10, 3, 12, 4); g.fillRect(10, 1, 2, 3); g.fillRect(15, 0, 2, 4); g.fillRect(20, 1, 2, 3);
      g.fillStyle = '#ff4d6d'; g.fillRect(15, 4, 2, 2);
      g.fillStyle = '#e6eef8'; g.fillRect(23, 5, 3, 14);
      g.fillStyle = gold; g.fillRect(21, 17, 7, 2);
      if (spriteId === 'emperor') {
        g.strokeStyle = gold; g.lineWidth = 1; g.strokeRect(22, 4, 5, 16);
      }
    } else if (spriteId === 'fighter' || spriteId === 'hero') {
      drawHumanBase(spriteId === 'hero');
      g.fillStyle = spriteId === 'hero' ? gold : '#bcc5d1'; g.fillRect(10, 4, 12, 4);
      g.fillStyle = primary; g.fillRect(14, 1, 4, 4);
      g.fillStyle = primary; g.fillRect(5, 13, 6, 9);
      g.strokeStyle = gold; g.strokeRect(5.5, 13.5, 5, 8);
      g.fillStyle = '#eef4ff'; g.fillRect(23, 8, 3, 13);
      g.fillStyle = '#8b5e34'; g.fillRect(21, 18, 7, 2);
    } else if (spriteId === 'cavalry' || spriteId === 'paladin') {
      g.fillStyle = spriteId === 'paladin' ? '#eaeef5' : '#8d5b34';
      g.fillRect(6, 15, 19, 8); g.fillRect(20, 9, 6, 8);
      g.fillRect(7, 23, 3, 5); g.fillRect(12, 23, 3, 5); g.fillRect(18, 23, 3, 5); g.fillRect(22, 23, 3, 5);
      g.fillStyle = primary; g.fillRect(10, 15, 10, 5);
      g.fillStyle = spriteId === 'paladin' ? gold : '#d0d7e2'; g.fillRect(11, 7, 8, 9);
      g.fillStyle = skin; g.fillRect(12, 4, 6, 4);
      g.fillStyle = primary; g.fillRect(11, 2, 8, 3);
      g.fillStyle = '#f0f4ff'; g.fillRect(2, 10, 28, 2);
      g.fillStyle = gold; g.fillRect(26, 8, 4, 6);
    } else if (spriteId === 'archer' || spriteId === 'sniper') {
      drawHumanBase(false);
      g.fillStyle = spriteId === 'sniper' ? '#1c6d42' : '#2f824b'; g.fillRect(9, 4, 14, 4);
      g.fillStyle = gold; g.fillRect(9, 2, 5, 3);
      g.strokeStyle = '#9c6334'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(21, 15, 7, -Math.PI * 0.45, Math.PI * 0.45); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(22, 8); g.lineTo(22, 22); g.stroke();
    } else if (spriteId === 'mage' || spriteId === 'wizard') {
      drawHumanBase(false);
      g.fillStyle = dark;
      g.beginPath(); g.moveTo(7, 8); g.lineTo(16, 0); g.lineTo(25, 8); g.closePath(); g.fill();
      g.fillStyle = gold; g.fillRect(10, 6, 12, 2);
      g.fillStyle = '#8d5b34'; g.fillRect(23, 8, 2, 19);
      g.fillStyle = spriteId === 'wizard' ? '#ff9f1c' : '#6ef2ff';
      g.beginPath(); g.arc(24, 7, 3.5, 0, Math.PI * 2); g.fill();
    } else if (spriteId === 'flyer' || spriteId === 'dragon') {
      g.fillStyle = spriteId === 'dragon' ? '#b3362e' : primary;
      g.beginPath(); g.moveTo(16, 14); g.lineTo(2, 4); g.lineTo(4, 16); g.lineTo(12, 19); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(16, 14); g.lineTo(30, 4); g.lineTo(28, 16); g.lineTo(20, 19); g.closePath(); g.fill();
      g.fillStyle = spriteId === 'dragon' ? gold : light; g.fillRect(11, 10, 10, 13);
      g.fillStyle = dark; g.fillRect(12, 12, 8, 9);
      g.fillStyle = spriteId === 'dragon' ? '#e85d04' : primary; g.fillRect(11, 4, 10, 8);
      g.fillStyle = '#fff1a8'; g.fillRect(13, 7, 2, 2); g.fillRect(17, 7, 2, 2);
      g.fillStyle = dark; g.fillRect(14, 22, 4, 5);
    }
    return c;
  }

  async function initAssets() {
    for (const id of Object.keys(TERRAIN)) {
      if (ASSET_CONFIG.useExternal && ASSET_CONFIG.tiles[id]) {
        try {
          spriteCache.tiles[id] = await loadImagePromise(ASSET_CONFIG.tiles[id]);
          continue;
        } catch (e) {}
      }
      spriteCache.tiles[id] = generateTileCanvas(id);
    }

    for (const clsKey of Object.keys(UNIT_CLASSES)) {
      const sp = UNIT_CLASSES[clsKey].sprite;
      for (const team of ['player', 'enemy']) {
        const key = `${team}_${sp}`;
        if (ASSET_CONFIG.useExternal && ASSET_CONFIG.units[key]) {
          try {
            spriteCache.units[key] = await loadImagePromise(ASSET_CONFIG.units[key]);
            continue;
          } catch (e) {}
        }
        spriteCache.units[key] = generateUnitCanvas(sp, team);
      }
    }
  }

  /* =====================================================================
   * 5. ゲーム状態管理
   * ===================================================================== */
  const state = {
    turn: 1,
    phase: 'player',
    gold: 260,
    enemyGold: 180,
    tiles: [],
    units: [],
    nextUnitId: 1,

    // 選択・UI状態
    selectedUnitId: null,
    inspectedEnemyId: null,
    pendingTarget: null,
    rangeCache: null,
    bottomMode: 'units',     // 'units' | 'terrain'
    terrainInfoPos: null,    // { x, y }
    busy: false,
    gameOver: false,

    // カメラ
    camX: 0,
    camY: 0,
    targetCamX: 0,
    targetCamY: 0,
    viewW: 360,
    viewH: 480,

    // ダイアログ用
    confirmUnitId: null,
    recruitPos: null,

    // 歩行アニメ
    animUnit: null
  };

  /* DOM要素 */
  const mapWrap = document.getElementById('map-wrap');
  const mapCanvas = document.getElementById('map-canvas');
  const mctx = mapCanvas.getContext('2d');
  const battleModal = document.getElementById('battle-modal');
  const battleCanvas = document.getElementById('battle-canvas');
  const bctx = battleCanvas.getContext('2d');
  const battleLog = document.getElementById('battle-log');
  const actionToast = document.getElementById('action-toast');
  const infoPanel = document.getElementById('info-panel');
  const infoTitle = document.getElementById('info-title');
  const infoGrid = document.getElementById('info-grid');
  const infoSub = document.getElementById('info-sub');
  const bottomUnits = document.getElementById('bottom-units');
  const bottomTerrain = document.getElementById('bottom-terrain');
  const playerUnitBar = document.getElementById('player-unit-bar');
  const enemyUnitBar = document.getElementById('enemy-unit-bar');
  const terrainTitle = document.getElementById('terrain-title');
  const terrainGrid = document.getElementById('terrain-grid');
  const terrainSub = document.getElementById('terrain-sub');
  const soundBtn = document.getElementById('sound-btn');
  const endTurnBtn = document.getElementById('end-turn-btn');
  const confirmModal = document.getElementById('confirm-modal');
  const recruitModal = document.getElementById('recruit-modal');
  const bannerModal = document.getElementById('banner-modal');
  const phaseBanner = document.getElementById('phase-banner');
  const resultModal = document.getElementById('result-modal');

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const keyOf = (x, y) => `${x},${y}`;
  const inBounds = (x, y) => x >= 0 && y >= 0 && x < MAP_COLS && y < MAP_ROWS;
  const dist = (x1, y1, x2, y2) => Math.abs(x1 - x2) + Math.abs(y1 - y2);

  function getUnitAt(x, y) {
    return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
  }

  function getUnitById(id) {
    return state.units.find(u => u.hp > 0 && u.id === id) || null;
  }

  function createUnit(classId, team, x, y, acted = false) {
    const cls = UNIT_CLASSES[classId];
    return {
      id: state.nextUnitId++,
      classId,
      team,
      x, y,
      level: 1,
      exp: 0,
      maxHp: cls.hp,
      hp: cls.hp,
      atk: cls.atk,
      def: cls.def,
      move: cls.move,
      minRange: cls.minRange,
      maxRange: cls.maxRange,
      acted
    };
  }

  function initStage() {
    state.turn = 1;
    state.phase = 'player';
    state.gold = 260;
    state.enemyGold = 180;
    state.units = [];
    state.nextUnitId = 1;
    state.selectedUnitId = null;
    state.inspectedEnemyId = null;
    state.pendingTarget = null;
    state.rangeCache = null;
    state.bottomMode = 'units';
    state.terrainInfoPos = null;
    state.busy = false;
    state.gameOver = false;
    state.animUnit = null;

    hideAllModals();
    hideInfo();
    hideToast();
    applyBottomMode();

    state.tiles = [];
    for (let y = 0; y < MAP_ROWS; y++) {
      const row = [];
      for (let x = 0; x < MAP_COLS; x++) {
        const ch = STAGE1_LAYOUT[y][x];
        const type = CHAR_TO_TERRAIN[ch] || 'plain';
        let owner = null;
        if (x === 0 && y === 10) owner = 'player';
        if (x === 1 && y === 11) owner = 'player';
        if (x === 3 && y === 10) owner = 'player';
        if (x === 11 && y === 1) owner = 'enemy';
        if (x === 10 && y === 0) owner = 'enemy';
        if (x === 10 && y === 3) owner = 'enemy';
        row.push({ type, owner });
      }
      state.tiles.push(row);
    }

    // 自軍初期ユニット（城[0,10]はすぐ雇用もできるよう空ける）
    state.units.push(createUnit('king',    'player', 1, 10));
    state.units.push(createUnit('fighter', 'player', 2, 9));
    state.units.push(createUnit('archer',  'player', 1, 8));
    state.units.push(createUnit('cavalry', 'player', 3, 9));
    state.units.push(createUnit('flyer',   'player', 2, 7));

    // 敵軍初期ユニット
    state.units.push(createUnit('king',    'enemy', 10, 1));
    state.units.push(createUnit('fighter', 'enemy', 9, 2));
    state.units.push(createUnit('archer',  'enemy', 10, 3));
    state.units.push(createUnit('cavalry', 'enemy', 8, 2));
    state.units.push(createUnit('mage',    'enemy', 9, 4));

    resizeCanvas();
    focusCameraOn(1, 9, true);
    updateHUD();
    renderUnitBars();
  }

  function hideAllModals() {
    battleModal.classList.remove('show');
    confirmModal.classList.remove('show');
    recruitModal.classList.remove('show');
    bannerModal.classList.remove('show');
    resultModal.classList.remove('show');
  }

  function showToast(msg) {
    actionToast.textContent = msg;
    actionToast.classList.add('show');
  }
  function hideToast() {
    actionToast.classList.remove('show');
  }

  /* =====================================================================
   * 6. HUD・下部エリア（自軍/敵軍一覧 ⇔ 地形表示）
   * ===================================================================== */
  function calcIncome(team) {
    let sum = 0;
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        const t = state.tiles[y][x];
        if (t.owner === team) sum += TERRAIN[t.type].income;
      }
    }
    return sum;
  }

  function updateHUD() {
    document.getElementById('turn-text').textContent = `T${state.turn}`;
    const phaseEl = document.getElementById('phase-text');
    phaseEl.textContent = state.phase === 'player' ? '自軍' : '敵軍';
    phaseEl.className = state.phase === 'player' ? 'phase-player' : 'phase-enemy';

    document.getElementById('gold-text').textContent = state.gold;
    document.getElementById('income-text').textContent = `(+${calcIncome('player')})`;

    const pCount = state.units.filter(u => u.hp > 0 && u.team === 'player').length;
    const eCount = state.units.filter(u => u.hp > 0 && u.team === 'enemy').length;
    document.getElementById('unit-count-text').textContent = pCount;
    document.getElementById('enemy-count-text').textContent = eCount;

    endTurnBtn.disabled = state.phase !== 'player' || state.busy || state.gameOver;
  }

  function applyBottomMode() {
    if (state.bottomMode === 'terrain' && state.terrainInfoPos) {
      bottomUnits.classList.remove('active');
      bottomTerrain.classList.add('active');
      renderTerrainBottom(state.terrainInfoPos.x, state.terrainInfoPos.y);
    } else {
      state.bottomMode = 'units';
      bottomTerrain.classList.remove('active');
      bottomUnits.classList.add('active');
    }
  }

  function setTerrainBottom(x, y) {
    state.bottomMode = 'terrain';
    state.terrainInfoPos = { x, y };
    hideInfo();
    applyBottomMode();
  }

  function resetToUnitsBottom() {
    state.bottomMode = 'units';
    state.terrainInfoPos = null;
    applyBottomMode();
  }

  function renderTerrainBottom(x, y) {
    const tile = state.tiles[y][x];
    const tDef = TERRAIN[tile.type];
    const ownerTag = tile.owner === 'player'
      ? '<span class="team-tag team-player">自軍領</span>'
      : tile.owner === 'enemy'
      ? '<span class="team-tag team-enemy">敵軍領</span>'
      : (tile.type === 'town' || tile.type === 'castle')
      ? '<span class="team-tag team-neutral">中立</span>'
      : '';

    terrainTitle.innerHTML = `${tDef.name} ${ownerTag} <small style="color:#aeb6c7">(${x},${y})</small>`;
    terrainGrid.innerHTML = `
      <div class="info-cell"><span>防御</span><span>+${tDef.def}</span></div>
      <div class="info-cell"><span>回復</span><span>${tDef.heal > 0 ? '+' + tDef.heal : '-'}</span></div>
      <div class="info-cell"><span>収入</span><span>${tDef.income > 0 ? tDef.income + 'G' : '-'}</span></div>
      <div class="info-cell"><span>歩/騎</span><span>${tDef.moveCost.foot >= 99 ? '×' : tDef.moveCost.foot}/${tDef.moveCost.cav >= 99 ? '×' : tDef.moveCost.cav}</span></div>
    `;

    const canRecruit =
      tile.type === 'castle' &&
      tile.owner === 'player' &&
      !getUnitAt(x, y) &&
      state.phase === 'player' &&
      !state.busy;

    if (canRecruit) {
      terrainSub.innerHTML = `<span>地形をもう一度タップで一覧へ戻る</span><button class="info-btn" id="open-recruit-btn">雇用する</button>`;
      document.getElementById('open-recruit-btn').onclick = () => {
        SoundFX.play('confirm');
        openRecruitModal(x, y);
      };
    } else {
      const note = tDef.id === 'river'
        ? '飛行のみ通過可'
        : (tile.type === 'town' || tile.type === 'castle')
        ? '待機で占領可'
        : '移動コスト標準';
      terrainSub.innerHTML = `<span>${note}</span><span style="color:#aeb6c7">地形をもう一度タップで一覧へ</span>`;
    }
  }

  function createUnitMiniCard(u) {
    const cls = UNIT_CLASSES[u.classId];
    const div = document.createElement('div');
    div.className = `unit-mini ${u.team}`;
    if (u.id === state.selectedUnitId || u.id === state.inspectedEnemyId) {
      div.classList.add('selected');
    }
    if (u.acted && u.team === 'player') {
      div.classList.add('acted');
    }

    const c = makeCanvas(32, 32);
    const sp = spriteCache.units[`${u.team}_${cls.sprite}`];
    if (sp) c.getContext('2d').drawImage(sp, 0, 0, 32, 32);

    const lv = document.createElement('div');
    lv.className = 'unit-mini-lv';
    lv.textContent = `L${u.level}`;

    const name = document.createElement('div');
    name.className = 'unit-mini-name';
    name.textContent = cls.name;

    const hpWrap = document.createElement('div');
    hpWrap.className = 'unit-mini-hp';
    const hpBar = document.createElement('div');
    const ratio = Math.max(0, Math.min(1, u.hp / u.maxHp));
    hpBar.style.width = `${ratio * 100}%`;
    hpBar.style.background = ratio > 0.5 ? '#4ee47e' : ratio > 0.25 ? '#ffd166' : '#ff5c5c';
    hpWrap.appendChild(hpBar);

    div.appendChild(c);
    div.appendChild(lv);
    if (u.acted && u.team === 'player') {
      const done = document.createElement('div');
      done.className = 'unit-mini-done';
      done.textContent = '済';
      div.appendChild(done);
    }
    div.appendChild(name);
    div.appendChild(hpWrap);

    div.addEventListener('click', () => {
      SoundFX.unlock();
      if (state.phase !== 'player' || state.busy || state.gameOver) return;
      resetToUnitsBottom();
      focusCameraOn(u.x, u.y);
      onUnitTileTap(u, true);
    });

    return div;
  }

  function renderUnitBars() {
    playerUnitBar.innerHTML = '';
    enemyUnitBar.innerHTML = '';

    const players = state.units.filter(u => u.hp > 0 && u.team === 'player');
    const enemies = state.units.filter(u => u.hp > 0 && u.team === 'enemy');

    for (const u of players) playerUnitBar.appendChild(createUnitMiniCard(u));
    for (const u of enemies) enemyUnitBar.appendChild(createUnitMiniCard(u));
  }

  /* =====================================================================
   * 7. 移動可能範囲・移動不可地形・攻撃範囲計算
   * ===================================================================== */
  function getMoveCost(unit, x, y) {
    const cls = UNIT_CLASSES[unit.classId];
    const tDef = TERRAIN[state.tiles[y][x].type];
    return tDef.moveCost[cls.moveType] ?? 99;
  }

  function computeRanges(unit) {
    const reachable = new Map();
    const startKey = keyOf(unit.x, unit.y);
    const pq = [{ x: unit.x, y: unit.y, cost: 0, parent: null }];
    reachable.set(startKey, { x: unit.x, y: unit.y, cost: 0, parent: null });

    const dirs = [[1,0], [-1,0], [0,1], [0,-1]];

    while (pq.length > 0) {
      pq.sort((a, b) => a.cost - b.cost);
      const cur = pq.shift();
      const curInfo = reachable.get(keyOf(cur.x, cur.y));
      if (cur.cost > curInfo.cost) continue;

      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!inBounds(nx, ny)) continue;

        const mCost = getMoveCost(unit, nx, ny);
        if (mCost >= 99) continue;

        const occ = getUnitAt(nx, ny);
        if (occ && occ.team !== unit.team) continue;

        const nCost = cur.cost + mCost;
        if (nCost > unit.move) continue;

        const nKey = keyOf(nx, ny);
        const prev = reachable.get(nKey);
        if (!prev || nCost < prev.cost) {
          reachable.set(nKey, { x: nx, y: ny, cost: nCost, parent: keyOf(cur.x, cur.y) });
          pq.push({ x: nx, y: ny, cost: nCost, parent: keyOf(cur.x, cur.y) });
        }
      }
    }

    const stoppable = new Map();
    for (const [k, info] of reachable.entries()) {
      const occ = getUnitAt(info.x, info.y);
      if (!occ || occ.id === unit.id) {
        stoppable.set(k, info);
      }
    }

    // 移動可能距離内だが移動できない地形
    const blocked = new Set();
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        const d = dist(unit.x, unit.y, x, y);
        if (d > 0 && d <= unit.move) {
          const k = keyOf(x, y);
          if (!stoppable.has(k)) blocked.add(k);
        }
      }
    }

    // 攻撃可能範囲（到達可能マス＋射程距離）
    const attackTiles = new Set();
    const attackableEnemies = new Map();

    for (const info of stoppable.values()) {
      for (let y = 0; y < MAP_ROWS; y++) {
        for (let x = 0; x < MAP_COLS; x++) {
          const d = dist(info.x, info.y, x, y);
          if (d >= unit.minRange && d <= unit.maxRange) {
            attackTiles.add(keyOf(x, y));

            const occ = getUnitAt(x, y);
            if (occ && occ.team !== unit.team) {
              const existing = attackableEnemies.get(occ.id);
              const tDef = TERRAIN[state.tiles[info.y][info.x].type].def;
              const enemyCanCounter = d >= occ.minRange && d <= occ.maxRange;
              const score = tDef * 10 + (enemyCanCounter ? 0 : 30) - info.cost * 0.5;
              if (!existing || score > existing.score) {
                attackableEnemies.set(occ.id, { x: info.x, y: info.y, score, dist: d });
              }
            }
          }
        }
      }
    }

    return { reachable, stoppable, blocked, attackTiles, attackableEnemies };
  }

  function buildPath(reachable, toX, toY) {
    const path = [];
    let cur = reachable.get(keyOf(toX, toY));
    while (cur) {
      path.unshift({ x: cur.x, y: cur.y });
      cur = cur.parent ? reachable.get(cur.parent) : null;
    }
    return path;
  }

  /* =====================================================================
   * 8. ダメージ計算・ユニット情報パネル
   * ===================================================================== */
  function calcDamage(attacker, defender, attTile, defTile) {
    const aCls = UNIT_CLASSES[attacker.classId];
    const dCls = UNIT_CLASSES[defender.classId];
    const mult = (AFFINITY_TABLE[aCls.type] && AFFINITY_TABLE[aCls.type][dCls.type]) || 1.0;
    const defMult = aCls.type === 'mage' ? 0.45 : 0.7;
    const totalDef = (defender.def + TERRAIN[defTile.type].def) * defMult;
    const dmg = Math.max(1, Math.round((attacker.atk - totalDef) * mult));
    return { dmg, mult };
  }

  function showUnitInfo(u) {
    const cls = UNIT_CLASSES[u.classId];
    const tDef = TERRAIN[state.tiles[u.y][u.x].type];
    const teamClass = u.team === 'player' ? 'team-player' : 'team-enemy';
    const teamName = u.team === 'player' ? '自軍' : '敵軍';
    infoTitle.innerHTML = `<span class="team-tag ${teamClass}">${teamName}</span> ${cls.name} <small style="color:#ffd166">Lv.${u.level}</small>`;

    const rangeStr = u.minRange === u.maxRange ? `${u.maxRange}` : `${u.minRange}-${u.maxRange}`;
    infoGrid.innerHTML = `
      <div class="info-cell"><span>HP</span><span>${u.hp}/${u.maxHp}</span></div>
      <div class="info-cell"><span>攻撃</span><span>${u.atk}</span></div>
      <div class="info-cell"><span>守備</span><span>${u.def}</span></div>
      <div class="info-cell"><span>移動</span><span>${u.move}</span></div>
      <div class="info-cell"><span>射程</span><span>${rangeStr}</span></div>
      <div class="info-cell"><span>相性</span><span>${AFFINITY_LABEL[cls.type]}</span></div>
      <div class="info-cell"><span>EXP</span><span>${u.exp}/100</span></div>
      <div class="info-cell"><span>地形防</span><span>+${tDef.def}</span></div>
    `;

    const nextText = cls.next ? `Lv${cls.promoteAt}で${UNIT_CLASSES[cls.next].name}へCC` : '最上位クラス';
    const statusText = u.team === 'player' ? (u.acted ? '行動済み' : '未行動') : '敵ユニット';
    infoSub.innerHTML = `<span>${tDef.name}｜${nextText}</span><span style="color:#ffd166">${statusText}</span>`;
    infoPanel.classList.add('show');
  }

  function hideInfo() {
    infoPanel.classList.remove('show');
  }
/* =====================================================================
   * 9. 雇用メニュー
   * ===================================================================== */
  function openRecruitModal(x, y) {
    state.recruitPos = { x, y };
    document.getElementById('recruit-gold').textContent = state.gold;
    const listEl = document.getElementById('recruit-list');
    listEl.innerHTML = '';

    for (const cid of RECRUITABLE) {
      const cls = UNIT_CLASSES[cid];
      const item = document.createElement('div');
      item.className = 'recruit-item';
      if (state.gold < cls.cost) item.classList.add('disabled');

      const c = makeCanvas(32, 32);
      const sp = spriteCache.units[`player_${cls.sprite}`];
      if (sp) c.getContext('2d').drawImage(sp, 0, 0, 32, 32);

      const meta = document.createElement('div');
      meta.className = 'recruit-meta';
      const rangeStr = cls.minRange === cls.maxRange ? `${cls.maxRange}` : `${cls.minRange}-${cls.maxRange}`;
      meta.innerHTML = `<strong>${cls.name}</strong> <small>(${AFFINITY_LABEL[cls.type]})</small><br>HP:${cls.hp} 攻:${cls.atk} 守:${cls.def} 移:${cls.move} 射:${rangeStr}`;

      const cost = document.createElement('div');
      cost.className = 'recruit-cost';
      cost.textContent = `${cls.cost}G`;

      item.appendChild(c);
      item.appendChild(meta);
      item.appendChild(cost);

      item.addEventListener('click', () => {
        if (state.gold < cls.cost || !state.recruitPos) return;
        SoundFX.play('recruit');
        state.gold -= cls.cost;
        const u = createUnit(cid, 'player', state.recruitPos.x, state.recruitPos.y, true);
        state.units.push(u);
        recruitModal.classList.remove('show');
        state.recruitPos = null;
        resetToUnitsBottom();
        showToast(`${cls.name} を雇用しました（次ターンから行動可）`);
        updateHUD();
        renderUnitBars();
        showUnitInfo(u);
        checkAllPlayerActed();
      });

      listEl.appendChild(item);
    }

    recruitModal.classList.add('show');
  }

  /* =====================================================================
   * 10. 歩行アニメーション・占領・勝敗判定
   * ===================================================================== */
  async function animateMove(unit, path) {
    if (!path || path.length <= 1) return;
    state.animUnit = { unit, x: path[0].x, y: path[0].y, bounce: 0 };

    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      SoundFX.play('move');
      const duration = 125;
      const start = performance.now();
      while (true) {
        const t = Math.min(1, (performance.now() - start) / duration);
        state.animUnit.x = from.x + (to.x - from.x) * t;
        state.animUnit.y = from.y + (to.y - from.y) * t;
        state.animUnit.bounce = Math.sin(t * Math.PI) * 7;
        if (unit.team === 'enemy') {
          focusCameraOn(state.animUnit.x, state.animUnit.y, false);
        }
        if (t >= 1) break;
        await new Promise(r => requestAnimationFrame(r));
      }
    }

    const end = path[path.length - 1];
    unit.x = end.x;
    unit.y = end.y;
    state.animUnit = null;
  }

  function tryCapture(unit) {
    const tile = state.tiles[unit.y][unit.x];
    if ((tile.type === 'town' || tile.type === 'castle') && tile.owner !== unit.team) {
      const wasCastle = tile.type === 'castle';
      tile.owner = unit.team;
      SoundFX.play('capture');
      if (unit.team === 'player') {
        showToast(wasCastle ? '敵の城を占領した！' : '街を占領した！（毎ターン+40G）');
      } else {
        showToast(wasCastle ? '自軍の城が占領された！' : '街を敵に奪われた！');
      }
      return true;
    }
    return false;
  }

  function checkVictoryDefeat() {
    if (state.gameOver) return true;
    const pKing = state.units.find(u => u.hp > 0 && u.team === 'player' && (u.classId === 'king' || u.classId === 'emperor'));
    const eKing = state.units.find(u => u.hp > 0 && u.team === 'enemy' && (u.classId === 'king' || u.classId === 'emperor'));
    const pCount = state.units.filter(u => u.hp > 0 && u.team === 'player').length;
    const eCount = state.units.filter(u => u.hp > 0 && u.team === 'enemy').length;
    const pCastleOwner = state.tiles[10][0].owner;
    const eCastleOwner = state.tiles[1][11].owner;

    if (eCastleOwner === 'player' || !eKing || eCount === 0) {
      state.gameOver = true;
      SoundFX.play('win');
      document.getElementById('result-title').textContent = '🎉 ステージクリア！';
      document.getElementById('result-text').textContent = `${state.turn}ターンで勝利しました！`;
      resultModal.classList.add('show');
      return true;
    }
    if (pCastleOwner === 'enemy' || !pKing || pCount === 0) {
      state.gameOver = true;
      SoundFX.play('lose');
      document.getElementById('result-title').textContent = '💀 敗北…';
      document.getElementById('result-text').textContent = `自軍が倒れました（${state.turn}ターン）`;
      resultModal.classList.add('show');
      return true;
    }
    return false;
  }

  /* =====================================================================
   * 11. 戦闘シーンオーバーレイ（オート1回ずつ攻撃・EXP・クラスチェンジ）
   * ===================================================================== */
  function drawBattleScene(scene) {
    const W = battleCanvas.width;
    const H = battleCanvas.height;
    const g = bctx;

    const sky = g.createLinearGradient(0, 0, 0, H * 0.65);
    sky.addColorStop(0, '#1e355e');
    sky.addColorStop(1, '#5d8ec7');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    g.fillStyle = '#334d6e';
    g.beginPath();
    g.moveTo(0, 175); g.lineTo(95, 105); g.lineTo(190, 175);
    g.lineTo(290, 95); g.lineTo(410, 175); g.lineTo(W, 130); g.lineTo(W, H); g.lineTo(0, H);
    g.closePath();
    g.fill();

    const terrainBg = (type) => {
      if (type === 'forest') return '#2e6f31';
      if (type === 'mountain') return '#6e665a';
      if (type === 'castle') return '#767f90';
      if (type === 'town') return '#8e7c5b';
      if (type === 'road' || type === 'bridge') return '#a98956';
      if (type === 'river') return '#2c71b0';
      return '#4d9240';
    };

    g.fillStyle = terrainBg(scene.leftTile);
    g.fillRect(0, 170, W / 2, H - 170);
    g.fillStyle = terrainBg(scene.rightTile);
    g.fillRect(W / 2, 170, W / 2, H - 170);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(W / 2 - 1, 170, 2, H - 170);

    const drawFighter = (u, baseX, baseY, facingRight, offsetX, shake, flash) => {
      const cls = UNIT_CLASSES[u.classId];
      const sp = spriteCache.units[`${u.team}_${cls.sprite}`];
      const sx = baseX + offsetX + (shake ? (Math.random() - 0.5) * 14 : 0);
      const sy = baseY;

      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath();
      g.ellipse(sx, sy + 8, 36, 10, 0, 0, Math.PI * 2);
      g.fill();

      if (sp) {
        g.save();
        g.translate(sx, sy - 42);
        if (!facingRight) g.scale(-1, 1);
        g.imageSmoothingEnabled = false;
        g.drawImage(sp, -46, -46, 92, 92);
        if (flash) {
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = 'rgba(255,255,255,0.75)';
          g.fillRect(-46, -46, 92, 92);
        }
        g.restore();
      }
    };

    const drawHudCard = (u, hpDisp, tileType, x, alignRight) => {
      const cls = UNIT_CLASSES[u.classId];
      g.fillStyle = 'rgba(12, 18, 34, 0.85)';
      g.fillRect(x, 12, 198, 62);
      g.strokeStyle = u.team === 'player' ? '#58a6ff' : '#ff6b6b';
      g.lineWidth = 2;
      g.strokeRect(x, 12, 198, 62);

      g.fillStyle = '#fff';
      g.font = 'bold 16px sans-serif';
      g.textAlign = alignRight ? 'right' : 'left';
      const tx = alignRight ? x + 188 : x + 10;
      g.fillText(`${cls.name} Lv.${u.level}`, tx, 33);

      g.font = 'bold 12px sans-serif';
      g.fillStyle = '#d4e2ff';
      g.fillText(`${TERRAIN[tileType].name} 防+${TERRAIN[tileType].def}  HP ${Math.max(0, Math.round(hpDisp))}/${u.maxHp}`, tx, 50);

      const bx = x + 10, bw = 178;
      g.fillStyle = '#2c1212';
      g.fillRect(bx, 58, bw, 9);
      const r = Math.max(0, Math.min(1, hpDisp / u.maxHp));
      g.fillStyle = r > 0.5 ? '#4ee47e' : r > 0.25 ? '#ffd166' : '#ff5c5c';
      g.fillRect(bx, 58, bw * r, 9);
    };

    const leftIsAttacker = scene.attacker.team === 'player';
    const leftU = leftIsAttacker ? scene.attacker : scene.defender;
    const rightU = leftIsAttacker ? scene.defender : scene.attacker;
    const leftHp = leftIsAttacker ? scene.attHp : scene.defHp;
    const rightHp = leftIsAttacker ? scene.defHp : scene.attHp;

    drawFighter(leftU, 125, 224, true, scene.leftOffset, scene.leftShake, scene.leftFlash);
    drawFighter(rightU, 355, 224, false, scene.rightOffset, scene.rightShake, scene.rightFlash);

    drawHudCard(leftU, leftHp, scene.leftTile, 12, false);
    drawHudCard(rightU, rightHp, scene.rightTile, W - 210, true);

    if (scene.popup) {
      g.font = '900 38px sans-serif';
      g.textAlign = 'center';
      g.strokeStyle = '#000';
      g.lineWidth = 6;
      g.strokeText(scene.popup.text, scene.popup.x, scene.popup.y);
      g.fillStyle = scene.popup.color || '#ffe66d';
      g.fillText(scene.popup.text, scene.popup.x, scene.popup.y);
    }
  }

  async function animateStrike(scene, isLeftAttacking, targetDmg, targetIsAttacker) {
    const start = performance.now();
    while (true) {
      const t = Math.min(1, (performance.now() - start) / 180);
      const off = Math.sin(t * Math.PI * 0.5) * 65;
      scene.leftOffset = isLeftAttacking ? off : 0;
      scene.rightOffset = isLeftAttacking ? 0 : -off;
      drawBattleScene(scene);
      if (t >= 1) break;
      await new Promise(r => requestAnimationFrame(r));
    }

    SoundFX.play('attack');
    const oldHp = targetIsAttacker ? scene.attHp : scene.defHp;
    const newHp = Math.max(0, oldHp - targetDmg);
    const hitX = isLeftAttacking ? 355 : 125;

    const hitStart = performance.now();
    while (true) {
      const t = Math.min(1, (performance.now() - hitStart) / 380);
      const hpNow = oldHp + (newHp - oldHp) * Math.min(1, t * 1.4);
      if (targetIsAttacker) scene.attHp = hpNow; else scene.defHp = hpNow;
      scene.leftShake = !isLeftAttacking && t < 0.6;
      scene.rightShake = isLeftAttacking && t < 0.6;
      scene.leftFlash = !isLeftAttacking && t < 0.25;
      scene.rightFlash = isLeftAttacking && t < 0.25;
      scene.leftOffset = isLeftAttacking ? 65 * (1 - t) : 0;
      scene.rightOffset = isLeftAttacking ? 0 : -65 * (1 - t);
      scene.popup = { text: `-${targetDmg}`, x: hitX, y: 145 - t * 28, color: '#ffe66d' };
      drawBattleScene(scene);
      if (t >= 1) break;
      await new Promise(r => requestAnimationFrame(r));
    }

    scene.leftShake = false;
    scene.rightShake = false;
    scene.leftFlash = false;
    scene.rightFlash = false;
    scene.leftOffset = 0;
    scene.rightOffset = 0;
    scene.popup = null;
    drawBattleScene(scene);
  }

  async function gainExpAndCheckPromote(unit, amount) {
    if (unit.hp <= 0 || unit.team !== 'player') return;
    unit.exp += amount;
    if (unit.exp < 100) return;

    unit.exp -= 100;
    unit.level += 1;
    unit.maxHp += 3;
    unit.hp = Math.min(unit.maxHp, unit.hp + 3);
    unit.atk += 2;
    unit.def += 1;

    const cls = UNIT_CLASSES[unit.classId];
    SoundFX.play('levelup');
    battleLog.textContent = `${cls.name} は Lv.${unit.level} に上がった！`;
    await sleep(900);

    if (cls.next && cls.promoteAt && unit.level >= cls.promoteAt) {
      const oldName = cls.name;
      const nextCls = UNIT_CLASSES[cls.next];
      unit.classId = cls.next;
      unit.maxHp += 5;
      unit.hp = Math.min(unit.maxHp, unit.hp + 5);
      unit.atk += 2;
      unit.def += 2;
      unit.move = nextCls.move;
      unit.minRange = nextCls.minRange;
      unit.maxRange = nextCls.maxRange;
      SoundFX.play('promote');
      battleLog.textContent = `✨ ${oldName} は ${nextCls.name} にクラスチェンジした！`;
      await sleep(1150);
    }
  }

  async function runBattle(attacker, defender) {
    const attTile = state.tiles[attacker.y][attacker.x];
    const defTile = state.tiles[defender.y][defender.x];
    const d = dist(attacker.x, attacker.y, defender.x, defender.y);
    const canCounter = d >= defender.minRange && d <= defender.maxRange;

    const leftIsAttacker = attacker.team === 'player';
    const scene = {
      attacker, defender,
      leftTile: leftIsAttacker ? attTile.type : defTile.type,
      rightTile: leftIsAttacker ? defTile.type : attTile.type,
      attHp: attacker.hp,
      defHp: defender.hp,
      leftOffset: 0, rightOffset: 0,
      leftShake: false, rightShake: false,
      leftFlash: false, rightFlash: false,
      popup: null
    };

    battleModal.classList.add('show');
    drawBattleScene(scene);

    // 先攻攻撃
    const strike1 = calcDamage(attacker, defender, attTile, defTile);
    const affText1 = strike1.mult >= 1.15 ? '（相性有利！）' : strike1.mult <= 0.85 ? '（相性不利…）' : '';
    battleLog.textContent = `${UNIT_CLASSES[attacker.classId].name} の攻撃！ ${strike1.dmg}ダメージ${affText1}`;
    await sleep(340);
    await animateStrike(scene, leftIsAttacker, strike1.dmg, false);
    defender.hp = Math.max(0, defender.hp - strike1.dmg);
    if (defender.hp <= 0) SoundFX.play('ko');
    await sleep(260);

    // 反撃
    if (defender.hp > 0 && canCounter) {
      const strike2 = calcDamage(defender, attacker, defTile, attTile);
      const affText2 = strike2.mult >= 1.15 ? '（相性有利！）' : strike2.mult <= 0.85 ? '（相性不利…）' : '';
      battleLog.textContent = `${UNIT_CLASSES[defender.classId].name} の反撃！ ${strike2.dmg}ダメージ${affText2}`;
      await sleep(320);
      await animateStrike(scene, !leftIsAttacker, strike2.dmg, true);
      attacker.hp = Math.max(0, attacker.hp - strike2.dmg);
      if (attacker.hp <= 0) SoundFX.play('ko');
      await sleep(280);
    } else if (defender.hp <= 0) {
      battleLog.textContent = `${UNIT_CLASSES[defender.classId].name} を撃破！`;
      await sleep(600);
    } else {
      battleLog.textContent = `${UNIT_CLASSES[defender.classId].name} は反撃できない！`;
      await sleep(500);
    }

    if (attacker.team === 'player' && attacker.hp > 0) {
      await gainExpAndCheckPromote(attacker, defender.hp <= 0 ? 60 : 35);
    } else if (defender.team === 'player' && defender.hp > 0) {
      await gainExpAndCheckPromote(defender, attacker.hp <= 0 ? 60 : 35);
    }

    state.units = state.units.filter(u => u.hp > 0);

    await sleep(240);
    battleModal.classList.remove('show');
  }

  /* =====================================================================
   * 12. プレイヤー操作ロジック（選択バグ修正・2タップ確定・地形表示切替）
   * ===================================================================== */
  function clearSelection() {
    state.selectedUnitId = null;
    state.inspectedEnemyId = null;
    state.pendingTarget = null;
    state.rangeCache = null;
    hideToast();
    renderUnitBars();
  }

  function selectUnit(u) {
    state.selectedUnitId = u.id;
    state.inspectedEnemyId = null;
    state.pendingTarget = null;
    state.rangeCache = computeRanges(u);
    resetToUnitsBottom();
    showUnitInfo(u);
    showToast(`${UNIT_CLASSES[u.classId].name} 選択中｜移動・攻撃先を2回タップで確定`);
    renderUnitBars();
  }

  function onUnitTileTap(u, fromBar = false) {
    if (state.phase !== 'player' || state.busy || state.gameOver) return;

    const selected = state.selectedUnitId ? getUnitById(state.selectedUnitId) : null;
    if (state.bottomMode === 'terrain') {
      resetToUnitsBottom();
    }

    // 自軍ユニットをタップ
    if (u.team === 'player') {
      if (!fromBar && selected && selected.id === u.id && !u.acted) {
        // 仮選択中にもう一度同じキャラをタップしたときは、待機確認ではなく仮選択解除を優先
        if (state.pendingTarget) {
          state.pendingTarget = null;
          SoundFX.play('cancel');
          showToast(`${UNIT_CLASSES[u.classId].name} 選択中｜移動・攻撃先を2回タップで確定`);
          showUnitInfo(u);
          return;
        }
        SoundFX.play('select');
        state.confirmUnitId = u.id;
        document.getElementById('confirm-title').textContent = `${UNIT_CLASSES[u.classId].name}`;
        document.getElementById('confirm-text').textContent = 'このユニットを行動済みにしますか？';
        confirmModal.classList.add('show');
        return;
      }

      if (u.acted) {
        SoundFX.play('select');
        state.selectedUnitId = null;
        state.inspectedEnemyId = null;
        state.pendingTarget = null;
        state.rangeCache = null;
        showUnitInfo(u);
        showToast(`${UNIT_CLASSES[u.classId].name} は行動済みです`);
        renderUnitBars();
        return;
      }

      SoundFX.play('select');
      selectUnit(u);
      return;
    }

    // 敵ユニットをタップ
    if (selected && !selected.acted && state.rangeCache) {
      const atkInfo = state.rangeCache.attackableEnemies.get(u.id);
      if (atkInfo) {
        if (state.pendingTarget && state.pendingTarget.type === 'attack' && state.pendingTarget.enemyId === u.id) {
          SoundFX.play('confirm');
          executePlayerAttack(selected, u, state.pendingTarget);
          return;
        }
        SoundFX.play('select');
        const path = buildPath(state.rangeCache.reachable, atkInfo.x, atkInfo.y);
        state.inspectedEnemyId = u.id;
        state.pendingTarget = {
          type: 'attack',
          x: u.x, y: u.y,
          destX: atkInfo.x, destY: atkInfo.y,
          enemyId: u.id,
          path
        };
        const pred1 = calcDamage(selected, u, state.tiles[atkInfo.y][atkInfo.x], state.tiles[u.y][u.x]);
        const d = dist(atkInfo.x, atkInfo.y, u.x, u.y);
        const canCounter = d >= u.minRange && d <= u.maxRange;
        const pred2 = canCounter ? calcDamage(u, selected, state.tiles[u.y][u.x], state.tiles[atkInfo.y][atkInfo.x]).dmg : 0;
        showToast(`再タップで攻撃！ 予ダメ:${pred1.dmg} / 反撃:${canCounter ? pred2 : 'なし'}`);
        showUnitInfo(u);
        renderUnitBars();
        return;
      }
    }

    // 攻撃範囲外の敵ユニットを閲覧
    SoundFX.play('select');
    state.selectedUnitId = null;
    state.pendingTarget = null;
    state.rangeCache = null;
    state.inspectedEnemyId = u.id;
    hideToast();
    showUnitInfo(u);
    renderUnitBars();
  }

  function handleMapTap(x, y) {
    SoundFX.unlock();
    if (state.phase !== 'player' || state.busy || state.gameOver) return;
    if (!inBounds(x, y)) return;

    const unit = getUnitAt(x, y);
    if (unit) {
      onUnitTileTap(unit, false);
      return;
    }

    const selected = state.selectedUnitId ? getUnitById(state.selectedUnitId) : null;
    if (selected && !selected.acted && state.rangeCache) {
      const k = keyOf(x, y);
      if (state.rangeCache.stoppable.has(k) && !(x === selected.x && y === selected.y)) {
        if (state.pendingTarget && state.pendingTarget.type === 'move' && state.pendingTarget.x === x && state.pendingTarget.y === y) {
          SoundFX.play('confirm');
          executePlayerMove(selected, state.pendingTarget);
          return;
        }
        SoundFX.play('select');
        const path = buildPath(state.rangeCache.reachable, x, y);
        state.inspectedEnemyId = null;
        state.pendingTarget = {
          type: 'move',
          x, y, destX: x, destY: y,
          path
        };
        const tDef = TERRAIN[state.tiles[y][x].type];
        showToast(`${tDef.name}へ移動（もう1回タップで確定）`);
        showUnitInfo(selected);
        renderUnitBars();
        return;
      }
    }

    // マップの地形をタップ → 既に地形表示中ならキャンセルしてユニット一覧表示へ戻る
    if (state.bottomMode === 'terrain') {
      SoundFX.play('cancel');
      clearSelection();
      hideInfo();
      resetToUnitsBottom();
      return;
    }

    // ユニット一覧表示中に地形をタップ → 下部を地形表示へ切り替え
    SoundFX.play('select');
    clearSelection();
    hideInfo();
    setTerrainBottom(x, y);
  }

  async function executePlayerMove(unit, target) {
    state.busy = true;
    clearSelection();
    hideInfo();
    resetToUnitsBottom();
    await animateMove(unit, target.path);
    tryCapture(unit);
    unit.acted = true;
    state.busy = false;
    updateHUD();
    renderUnitBars();
    if (!checkVictoryDefeat()) {
      checkAllPlayerActed();
    }
  }

  async function executePlayerAttack(unit, enemy, target) {
    state.busy = true;
    clearSelection();
    hideInfo();
    resetToUnitsBottom();
    if (target.path && target.path.length > 1) {
      await animateMove(unit, target.path);
      tryCapture(unit);
    }
    await runBattle(unit, enemy);
    if (unit.hp > 0) unit.acted = true;
    state.busy = false;
    updateHUD();
    renderUnitBars();
    if (!checkVictoryDefeat()) {
      checkAllPlayerActed();
    }
  }

  function checkAllPlayerActed() {
    if (state.phase !== 'player' || state.gameOver || state.busy) return;
    const unacted = state.units.some(u => u.hp > 0 && u.team === 'player' && !u.acted);
    if (!unacted) {
      setTimeout(() => {
        if (state.phase === 'player' && !state.gameOver && !state.busy) {
          startEnemyPhase();
        }
      }, 450);
    }
  }

  /* =====================================================================
   * 13. ターン進行・敵フェイズAI
   * ===================================================================== */
  async function showPhaseBanner(text, isEnemy = false) {
    SoundFX.play('turn');
    phaseBanner.textContent = text;
    phaseBanner.className = isEnemy ? 'enemy' : '';
    bannerModal.classList.add('show');
    await sleep(900);
    bannerModal.classList.remove('show');
  }

  function healUnitsOnOwnedTiles(team) {
    for (const u of state.units) {
      if (u.hp <= 0 || u.team !== team) continue;
      const t = state.tiles[u.y][u.x];
      if (t.owner === team) {
        const heal = TERRAIN[t.type].heal;
        if (heal > 0 && u.hp < u.maxHp) {
          u.hp = Math.min(u.maxHp, u.hp + heal);
        }
      }
    }
  }

  async function startEnemyPhase() {
    if (state.gameOver || state.busy) return;
    state.busy = true;
    state.phase = 'enemy';
    clearSelection();
    hideInfo();
    resetToUnitsBottom();
    updateHUD();

    await showPhaseBanner('ENEMY PHASE', true);

    state.enemyGold += calcIncome('enemy');
    healUnitsOnOwnedTiles('enemy');
    for (const u of state.units) {
      if (u.team === 'enemy') u.acted = false;
    }

    const eCastlePos = { x: 11, y: 1 };
    if (state.tiles[eCastlePos.y][eCastlePos.x].owner === 'enemy' && !getUnitAt(eCastlePos.x, eCastlePos.y)) {
      const options = ['fighter', 'archer', 'cavalry'].filter(cid => state.enemyGold >= UNIT_CLASSES[cid].cost);
      if (options.length > 0 && state.units.filter(u => u.team === 'enemy').length < 7) {
        const pick = options[Math.floor(Math.random() * options.length)];
        state.enemyGold -= UNIT_CLASSES[pick].cost;
        state.units.push(createUnit(pick, 'enemy', eCastlePos.x, eCastlePos.y, true));
        SoundFX.play('recruit');
        focusCameraOn(eCastlePos.x, eCastlePos.y);
        showToast(`敵が ${UNIT_CLASSES[pick].name} を雇用した`);
        renderUnitBars();
        await sleep(650);
      }
    }

    const enemyIds = state.units.filter(u => u.hp > 0 && u.team === 'enemy').map(u => u.id);
    for (const eid of enemyIds) {
      if (state.gameOver) break;
      const eu = getUnitById(eid);
      if (!eu || eu.acted) continue;

      focusCameraOn(eu.x, eu.y);
      await sleep(340);

      const ranges = computeRanges(eu);

      let bestAttack = null;
      for (const [playerId, info] of ranges.attackableEnemies.entries()) {
        const pu = getUnitById(playerId);
        if (!pu) continue;
        const strike = calcDamage(eu, pu, state.tiles[info.y][info.x], state.tiles[pu.y][pu.x]);
        const canCounter = info.dist >= pu.minRange && info.dist <= pu.maxRange;
        const counter = canCounter ? calcDamage(pu, eu, state.tiles[pu.y][pu.x], state.tiles[info.y][info.x]).dmg : 0;
        const killBonus = strike.dmg >= pu.hp ? 40 : 0;
        const score = strike.dmg * 2.2 - counter * 1.1 + killBonus + TERRAIN[state.tiles[info.y][info.x].type].def * 3;
        if (!bestAttack || score > bestAttack.score) {
          bestAttack = { pu, info, score };
        }
      }

      if (bestAttack) {
        const path = buildPath(ranges.reachable, bestAttack.info.x, bestAttack.info.y);
        if (path.length > 1) {
          await animateMove(eu, path);
          tryCapture(eu);
        }
        focusCameraOn(bestAttack.pu.x, bestAttack.pu.y);
        await sleep(220);
        await runBattle(eu, bestAttack.pu);
      } else {
        const goals = [];
        for (const pu of state.units) {
          if (pu.hp > 0 && pu.team === 'player') goals.push({ x: pu.x, y: pu.y, w: 1 });
        }
        for (let y = 0; y < MAP_ROWS; y++) {
          for (let x = 0; x < MAP_COLS; x++) {
            const t = state.tiles[y][x];
            if ((t.type === 'town' || t.type === 'castle') && t.owner !== 'enemy') {
              goals.push({ x, y, w: t.type === 'castle' ? 0.7 : 0.9 });
            }
          }
        }

        let bestTile = null;
        let bestDist = Infinity;
        for (const info of ranges.stoppable.values()) {
          let minD = Infinity;
          for (const g of goals) {
            const d = dist(info.x, info.y, g.x, g.y) * g.w;
            if (d < minD) minD = d;
          }
          const tie = minD - TERRAIN[state.tiles[info.y][info.x].type].def * 0.05;
          if (tie < bestDist) {
            bestDist = tie;
            bestTile = info;
          }
        }

        if (bestTile && (bestTile.x !== eu.x || bestTile.y !== eu.y)) {
          const path = buildPath(ranges.reachable, bestTile.x, bestTile.y);
          await animateMove(eu, path);
          tryCapture(eu);
        }
      }

      if (eu.hp > 0) eu.acted = true;
      updateHUD();
      renderUnitBars();
      if (checkVictoryDefeat()) {
        state.busy = false;
        return;
      }
      await sleep(220);
    }

    // 自軍ターン開始
    state.turn += 1;
    state.phase = 'player';
    const inc = calcIncome('player');
    state.gold += inc;
    healUnitsOnOwnedTiles('player');
    for (const u of state.units) {
      if (u.team === 'player') u.acted = false;
    }

    updateHUD();
    renderUnitBars();
    await showPhaseBanner(`TURN ${state.turn}  PLAYER PHASE`, false);
    showToast(`収入 +${inc}G を獲得！`);

    const pKing = state.units.find(u => u.hp > 0 && u.team === 'player' && (u.classId === 'king' || u.classId === 'emperor'));
    if (pKing) focusCameraOn(pKing.x, pKing.y);

    state.busy = false;
    updateHUD();
  }

  /* =====================================================================
   * 14. カメラ制御 & タッチ／マウス入力（座標ズレ修正済み）
   * ===================================================================== */
  function clampCamera() {
    const mapW = MAP_COLS * TILE_SIZE;
    const mapH = MAP_ROWS * TILE_SIZE;
    if (mapW <= state.viewW) {
      state.targetCamX = (mapW - state.viewW) / 2;
      state.camX = state.targetCamX;
    } else {
      state.targetCamX = Math.max(0, Math.min(mapW - state.viewW, state.targetCamX));
      state.camX = Math.max(0, Math.min(mapW - state.viewW, state.camX));
    }
    if (mapH <= state.viewH) {
      state.targetCamY = (mapH - state.viewH) / 2;
      state.camY = state.targetCamY;
    } else {
      state.targetCamY = Math.max(0, Math.min(mapH - state.viewH, state.targetCamY));
      state.camY = Math.max(0, Math.min(mapH - state.viewH, state.camY));
    }
  }

  function focusCameraOn(tx, ty, instant = false) {
    state.targetCamX = tx * TILE_SIZE + TILE_SIZE / 2 - state.viewW / 2;
    state.targetCamY = ty * TILE_SIZE + TILE_SIZE / 2 - state.viewH / 2;
    if (instant) {
      state.camX = state.targetCamX;
      state.camY = state.targetCamY;
    }
    clampCamera();
  }

  function resizeCanvas() {
    const rect = mapWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.viewW = Math.max(200, Math.round(rect.width));
    state.viewH = Math.max(200, Math.round(rect.height));
    mapCanvas.width = Math.round(state.viewW * dpr);
    mapCanvas.height = Math.round(state.viewH * dpr);
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    clampCamera();
  }

  // iPhone Safariのアドレスバー伸縮にも追従
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => resizeCanvas());
    ro.observe(mapWrap);
  }

  const TAP_THRESHOLD = 14;
  const pointerState = {
    down: false,
    id: null,
    startX: 0, startY: 0,
    lastX: 0, lastY: 0,
    moved: false
  };

  mapCanvas.addEventListener('pointerdown', e => {
    SoundFX.unlock();
    if (pointerState.down) return;
    pointerState.down = true;
    pointerState.id = e.pointerId;
    pointerState.startX = e.clientX;
    pointerState.startY = e.clientY;
    pointerState.lastX = e.clientX;
    pointerState.lastY = e.clientY;
    pointerState.moved = false;
    try {
      mapCanvas.setPointerCapture(e.pointerId);
    } catch (_) {}
  });

  mapCanvas.addEventListener('pointermove', e => {
    if (!pointerState.down || e.pointerId !== pointerState.id) return;
    const dx = e.clientX - pointerState.lastX;
    const dy = e.clientY - pointerState.lastY;
    if (Math.hypot(e.clientX - pointerState.startX, e.clientY - pointerState.startY) > TAP_THRESHOLD) {
      pointerState.moved = true;
    }
    if (pointerState.moved) {
      state.targetCamX -= dx;
      state.targetCamY -= dy;
      state.camX -= dx;
      state.camY -= dy;
      clampCamera();
    }
    pointerState.lastX = e.clientX;
    pointerState.lastY = e.clientY;
  });

  function screenToTile(clientX, clientY) {
    const rect = mapCanvas.getBoundingClientRect();
    const scaleX = state.viewW / Math.max(1, rect.width);
    const scaleY = state.viewH / Math.max(1, rect.height);
    const sx = (clientX - rect.left) * scaleX;
    const sy = (clientY - rect.top) * scaleY;
    const camX = Math.round(state.camX);
    const camY = Math.round(state.camY);
    return {
      x: Math.floor((sx + camX) / TILE_SIZE),
      y: Math.floor((sy + camY) / TILE_SIZE)
    };
  }

  const endPointer = e => {
    if (!pointerState.down || e.pointerId !== pointerState.id) return;
    const wasTap = !pointerState.moved;
    const upX = e.clientX;
    const upY = e.clientY;
    pointerState.down = false;
    pointerState.id = null;
    try {
      if (mapCanvas.hasPointerCapture && mapCanvas.hasPointerCapture(e.pointerId)) {
        mapCanvas.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}

    if (wasTap) {
      const tile = screenToTile(upX, upY);
      handleMapTap(tile.x, tile.y);
    }
  };
  mapCanvas.addEventListener('pointerup', endPointer);
  mapCanvas.addEventListener('pointercancel', endPointer);

  /* =====================================================================
   * 15. マップ描画ループ
   * ===================================================================== */
  function drawHatchTile(g, px, py, size) {
    g.save();
    g.fillStyle = 'rgba(42, 32, 62, 0.56)';
    g.fillRect(px, py, size, size);
    g.beginPath();
    g.rect(px, py, size, size);
    g.clip();
    g.strokeStyle = 'rgba(200, 185, 230, 0.42)';
    g.lineWidth = 2;
    for (let i = -size; i < size * 2; i += 10) {
      g.beginPath();
      g.moveTo(px + i, py);
      g.lineTo(px + i - size, py + size);
      g.stroke();
    }
    g.restore();
  }

  function renderMap(now) {
    state.camX += (state.targetCamX - state.camX) * 0.18;
    state.camY += (state.targetCamY - state.camY) * 0.18;
    clampCamera();

    const g = mctx;
    g.clearRect(0, 0, state.viewW, state.viewH);
    g.save();
    g.translate(-Math.round(state.camX), -Math.round(state.camY));
    g.imageSmoothingEnabled = false;

    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);

    // 1. 地形タイル
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        const tile = state.tiles[y][x];
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const img = spriteCache.tiles[tile.type];
        if (img) g.drawImage(img, px, py, TILE_SIZE, TILE_SIZE);

        if ((tile.type === 'town' || tile.type === 'castle') && tile.owner) {
          g.fillStyle = tile.owner === 'player' ? '#2c82ff' : '#e03e3e';
          g.fillRect(px + 4, py + 4, 12, 8);
          g.fillStyle = '#fff';
          g.fillRect(px + 3, py + 3, 2, 16);
          g.strokeStyle = '#ffd166';
          g.lineWidth = 1;
          g.strokeRect(px + 4, py + 4, 12, 8);
        }

        g.strokeStyle = 'rgba(0,0,0,0.22)';
        g.lineWidth = 1;
        g.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      }
    }

    // 地形表示中のハイライト枠
    if (state.bottomMode === 'terrain' && state.terrainInfoPos) {
      const { x, y } = state.terrainInfoPos;
      g.strokeStyle = '#ffd166';
      g.lineWidth = 3;
      g.strokeRect(x * TILE_SIZE + 2, y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }

    // 2. 範囲ハイライト
    if (state.rangeCache && state.selectedUnitId && !state.busy) {
      const r = state.rangeCache;

      for (const k of r.attackTiles) {
        if (r.stoppable.has(k)) continue;
        const [x, y] = k.split(',').map(Number);
        const px = x * TILE_SIZE, py = y * TILE_SIZE;
        g.fillStyle = 'rgba(255, 68, 68, 0.25)';
        g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        g.strokeStyle = 'rgba(255, 110, 110, 0.55)';
        g.lineWidth = 1.5;
        g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }

      for (const k of r.blocked) {
        const [x, y] = k.split(',').map(Number);
        drawHatchTile(g, x * TILE_SIZE + 1, y * TILE_SIZE + 1, TILE_SIZE - 2);
      }

      for (const info of r.stoppable.values()) {
        const px = info.x * TILE_SIZE, py = info.y * TILE_SIZE;
        g.fillStyle = `rgba(54, 158, 255, ${0.30 + pulse * 0.12})`;
        g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        g.strokeStyle = 'rgba(130, 210, 255, 0.85)';
        g.lineWidth = 1.5;
        g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }

      for (const eid of r.attackableEnemies.keys()) {
        const eu = getUnitById(eid);
        if (!eu) continue;
        const px = eu.x * TILE_SIZE, py = eu.y * TILE_SIZE;
        g.fillStyle = `rgba(255, 50, 50, ${0.34 + pulse * 0.2})`;
        g.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        g.strokeStyle = '#ffeb3b';
        g.lineWidth = 2.5;
        g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }

    // 3. 仮選択ルート矢印・ターゲット枠
    if (state.pendingTarget && state.pendingTarget.path && state.pendingTarget.path.length > 0) {
      const pt = state.pendingTarget;
      if (pt.path.length > 1) {
        g.strokeStyle = pt.type === 'attack' ? '#ffd166' : '#7ef9ff';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        pt.path.forEach((p, i) => {
          const cx = p.x * TILE_SIZE + TILE_SIZE / 2;
          const cy = p.y * TILE_SIZE + TILE_SIZE / 2;
          if (i === 0) g.moveTo(cx, cy); else g.lineTo(cx, cy);
        });
        g.stroke();
      }
      const dpx = pt.destX * TILE_SIZE, dpy = pt.destY * TILE_SIZE;
      g.strokeStyle = '#7ef9ff';
      g.lineWidth = 3;
      g.strokeRect(dpx + 3, dpy + 3, TILE_SIZE - 6, TILE_SIZE - 6);

      if (pt.type === 'attack') {
        const epx = pt.x * TILE_SIZE, epy = pt.y * TILE_SIZE;
        g.strokeStyle = '#ff3b3b';
        g.lineWidth = 4;
        g.strokeRect(epx + 2, epy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    }

    // 4. ユニット描画
    for (const u of state.units) {
      if (u.hp <= 0) continue;
      const isAnim = state.animUnit && state.animUnit.unit.id === u.id;
      const ux = isAnim ? state.animUnit.x : u.x;
      const uy = isAnim ? state.animUnit.y : u.y;
      const bounce = isAnim ? state.animUnit.bounce : 0;

      const px = ux * TILE_SIZE;
      const py = uy * TILE_SIZE;

      if (u.id === state.selectedUnitId || u.id === state.inspectedEnemyId) {
        g.strokeStyle = u.team === 'player' ? '#ffd166' : '#ff8c8c';
        g.lineWidth = 3;
        g.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }

      const cls = UNIT_CLASSES[u.classId];
      const sp = spriteCache.units[`${u.team}_${cls.sprite}`];
      g.save();
      if (u.acted && u.team === 'player' && !isAnim) {
        g.globalAlpha = 0.62;
        g.filter = 'grayscale(70%)';
      }
      if (sp) g.drawImage(sp, px + 3, py + 2 - bounce, TILE_SIZE - 6, TILE_SIZE - 6);
      g.restore();

      const hpRatio = Math.max(0, Math.min(1, u.hp / u.maxHp));
      g.fillStyle = 'rgba(0,0,0,0.75)';
      g.fillRect(px + 6, py + TILE_SIZE - 8, TILE_SIZE - 12, 5);
      g.fillStyle = hpRatio > 0.5 ? '#4ee47e' : hpRatio > 0.25 ? '#ffd166' : '#ff5c5c';
      g.fillRect(px + 7, py + TILE_SIZE - 7, (TILE_SIZE - 14) * hpRatio, 3);

      g.fillStyle = 'rgba(0,0,0,0.7)';
      g.fillRect(px + 2, py + TILE_SIZE - 20, 16, 11);
      g.fillStyle = '#ffd166';
      g.font = 'bold 9px sans-serif';
      g.textAlign = 'center';
      g.fillText(`L${u.level}`, px + 10, py + TILE_SIZE - 11);

      if (u.acted && u.team === 'player' && !isAnim) {
        g.fillStyle = 'rgba(18, 22, 32, 0.85)';
        g.fillRect(px + TILE_SIZE - 16, py + 3, 14, 13);
        g.fillStyle = '#ddd';
        g.font = 'bold 10px sans-serif';
        g.textAlign = 'center';
        g.fillText('済', px + TILE_SIZE - 9, py + 13);
      }
    }

    g.restore();
    requestAnimationFrame(renderMap);
  }

  /* =====================================================================
   * 16. UIボタンイベント
   * ===================================================================== */
  soundBtn.addEventListener('click', () => {
    SoundFX.enabled = !SoundFX.enabled;
    soundBtn.textContent = SoundFX.enabled ? '🔊' : '🔇';
    soundBtn.classList.toggle('muted', !SoundFX.enabled);
    if (SoundFX.enabled) SoundFX.play('select');
  });

  document.getElementById('info-close-btn').addEventListener('click', () => {
    SoundFX.play('cancel');
    hideInfo();
    clearSelection();
  });

  document.getElementById('terrain-close-btn').addEventListener('click', () => {
    SoundFX.play('cancel');
    resetToUnitsBottom();
  });

  endTurnBtn.addEventListener('click', () => {
    SoundFX.unlock();
    if (state.phase === 'player' && !state.busy && !state.gameOver) {
      SoundFX.play('confirm');
      startEnemyPhase();
    }
  });

  document.getElementById('confirm-no').addEventListener('click', () => {
    SoundFX.play('cancel');
    confirmModal.classList.remove('show');
    state.confirmUnitId = null;
  });

  document.getElementById('confirm-yes').addEventListener('click', () => {
    confirmModal.classList.remove('show');
    const u = state.confirmUnitId ? getUnitById(state.confirmUnitId) : null;
    state.confirmUnitId = null;
    if (u && !u.acted && state.phase === 'player') {
      SoundFX.play('confirm');
      tryCapture(u);
      u.acted = true;
      clearSelection();
      updateHUD();
      renderUnitBars();
      showUnitInfo(u);
      checkAllPlayerActed();
    }
  });

  document.getElementById('recruit-cancel').addEventListener('click', () => {
    SoundFX.play('cancel');
    recruitModal.classList.remove('show');
    state.recruitPos = null;
  });

  document.getElementById('retry-btn').addEventListener('click', () => {
    SoundFX.play('confirm');
    initStage();
  });

  window.addEventListener('resize', resizeCanvas);

  /* =====================================================================
   * 17. 起動（タイトル画面なしでいきなりステージ1自軍ターン開始）
   * ===================================================================== */
  (async function boot() {
    await initAssets();
    initStage();
    requestAnimationFrame(renderMap);
  })();
})();
