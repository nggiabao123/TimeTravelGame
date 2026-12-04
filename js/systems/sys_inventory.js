/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/systems/sys_inventory.js - CORE CLASS, INVENTORY, WEAPONS, RELICS & PET
 * ============================================================================
 */

window.Game = window.Game || {};

// ============================================================================
// 1. CẤU HÌNH NHÂN VẬT TIÊU CHUẨN
// ============================================================================
Game.charactersConfig = {
    time_traveler: {
        id: 'time_traveler',
        name: 'Kẻ Du Hành Thời Không',
        title: 'Bậc Thầy Không Gian',
        role: 'Cận Chiến / Cơ Động',
        avatar: '⚔️',
        description: 'Cân bằng giữa tấn công cơ động, tạo khiên chắn và kiểm soát nhịp độ trận đấu.',
        spriteColor: '#2563eb',
        accentColor: '#38bdf8',
        radius: 20,
        baseHp: 100,
        baseShield: 50,
        baseSpeed: 240,
        hpRegen: 2.5,
        shieldRegenRate: 0.05,
        ccResistance: 0.10,
        skills: [
            { id: 'attack', name: 'Trảm Thời Không', cd: 0, maxCd: 0.42, color: '#f39c12', icon: '⚔️', type: 'WEAPON_DRIVEN' },
            { id: 'dash', name: 'Tốc Biến Thời Không', cd: 0, maxCd: 4.5, color: '#00f2fe', icon: '⚡', type: 'RECT_DASH', range: 240 },
            { id: 'storm', name: 'Vòng Xoáy Hỗn Độn', cd: 0, maxCd: 10.0, color: '#ff0844', icon: '🌀', type: 'AOE_SELF', aoeRadius: 250 },
            { id: 'freeze', name: 'Ngưng Đọng Thời Gian', cd: 0, maxCd: 20.0, color: '#a855f7', icon: '⏳', type: 'FULL_SCREEN' }
        ]
    },
    shadow_assassin: {
        id: 'shadow_assassin',
        name: 'Nữ Sát Thủ Bóng Đêm',
        title: 'Bóng Ma Tốc Độ',
        role: 'Sát Thủ / Tốc Độ Cao',
        avatar: '🗡️',
        description: 'Tốc chạy cực cao, chí mạng khủng nhưng lượng máu và khiên mỏng.',
        spriteColor: '#6d28d9',
        accentColor: '#f43f5e',
        radius: 17,
        baseHp: 80,
        baseShield: 35,
        baseSpeed: 295,
        hpRegen: 1.5,
        shieldRegenRate: 0.085,
        ccResistance: 0.15,
        skills: [
            { id: 'attack', name: 'Chém Quang Ảnh', cd: 0, maxCd: 0.30, color: '#00f2fe', icon: '🗡️', type: 'WEAPON_DRIVEN' },
            { id: 'blink', name: 'Bộ Pháp Vô Ảnh', cd: 0, maxCd: 3.5, color: '#ec4899', icon: '🚀', type: 'RECT_DASH', range: 280 },
            { id: 'shuriken', name: 'Phi Đao Ma Quái', cd: 0, maxCd: 7.0, color: '#f59e0b', icon: '☄️', type: 'SECTOR', range: 410, arc: Math.PI * 0.65 },
            { id: 'overdrive', name: 'Án Tử Hư Vô', cd: 0, maxCd: 18.0, color: '#f43f5e', icon: '🌌', type: 'FULL_SCREEN' }
        ]
    },
    iron_juggernaut: {
        id: 'iron_juggernaut',
        name: 'Hộ Vệ Tinh Vân',
        title: 'Pháo Đài Bất Hoại',
        role: 'Đỡ Đòn / Hồi Phục Cao',
        avatar: '🛡️',
        description: 'Máu và giáp cực lớn, kháng khống chế cao, áp đảo cận chiến diện rộng.',
        spriteColor: '#78350f',
        accentColor: '#f59e0b',
        radius: 24,
        baseHp: 175,
        baseShield: 110,
        baseSpeed: 205,
        hpRegen: 4.5,
        shieldRegenRate: 0.06,
        ccResistance: 0.65,
        skills: [
            { id: 'attack', name: 'Búa Chấn Động', cd: 0, maxCd: 0.46, color: '#f59e0b', icon: '🔨', type: 'WEAPON_DRIVEN' },
            { id: 'warp', name: 'Khiên Đột Kích', cd: 0, maxCd: 5.0, color: '#eab308', icon: '🛡️', type: 'RECT_DASH', range: 230 },
            { id: 'singularity', name: 'Địa Chấn Hủy Diệt', cd: 0, maxCd: 9.5, color: '#ea580c', icon: '🌋', type: 'AOE_SELF', aoeRadius: 260 },
            { id: 'abyss', name: 'Pháo Đài Bất Diệt', cd: 0, maxCd: 22.0, color: '#3b82f6', icon: '🌟', type: 'FULL_SCREEN' }
        ]
    }
};

// ============================================================================
// 2. KHỞI TẠO BỘ TRẠNG THÁI TIÊU CHUẨN (STATE STRUCTS)
// ============================================================================
const DEFAULT_CHARACTER_STATS = {
    time_traveler: { level: 1, exp: 0, maxExp: 100, bonusDamage: 0, bonusHp: 0, bonusShield: 0, bonusSpeed: 0 },
    shadow_assassin: { level: 1, exp: 0, maxExp: 100, bonusDamage: 0, bonusHp: 0, bonusShield: 0, bonusSpeed: 0 },
    iron_juggernaut: { level: 1, exp: 0, maxExp: 100, bonusDamage: 0, bonusHp: 0, bonusShield: 0, bonusSpeed: 0 }
};

const DEFAULT_GAME_STATE = {
    timeline: 'PRESENT',
    gold: 200,
    level: 1,
    exp: 0,
    maxExp: 100,
    potentialPoints: 0,
    rage: 0,
    maxRage: 100,
    chronoFreezeTimer: 0,
    loopLevel: 1,
    timeShards: 0,
    timeShiftCooldown: 0,
    timeShiftMaxCd: 4.0,
    potionCooldown: 0,
    bonusMaxShield: 0,
    bonusSpeed: 0,
    bonusMaxHp: 0,
    isPaused: false,
    minimapExpanded: false,
    adminUnlocked: false,
    adminNoCd: false,
    hasSeed: false,
    isTreePlanted: false,
    chestOiled: false,
    chestOpened: false,
    unlockedWaypoints: [true, false, false],
    currentWeapon: 'iron_sword',
    ownedWeapons: ['iron_sword'],
    weaponLevels: {
        iron_sword: 0,
        cyber_sword: 0,
        laser_gun: 0,
        void_scythe: 0,
        chrono_cannon: 0
    },
    // ĐỒNG BỘ CHÍNH XÁC 10 HIỆU ỨNG VŨ KHÍ TƯƠNG ỨNG VỚI GIAO DIỆN NÂNG CẤP
    weaponEffectLevels: {
        poison: 0,
        burn: 0,
        freeze: 0,
        chain_lightning: 0,
        armor_break: 0,
        gravity_stun: 0,
        dark_drain: 0,
        reactive_blast: 0,
        crit_sniper: 0,
        sonic_wave: 0
    },
    upgradeLevels: {
        hp: 0,
        speed: 0,
        damage: 0
    },
    equippedRelics: [], // Tối đa 4 Cổ Vật đang trang bị
    ownedRelics: [],    // Danh sách toàn bộ Cổ Vật đang sở hữu (Kho Balo)
    hasPet: false,
    petEvolutionLevel: 0,
    petShieldCooldown: 0,
    secondChanceAvailable: true,
    lastStandCooldown: 0,
    lastEmergencyReliefTimestamp: 0,
    achievements: [],
    currentTitle: 'Kẻ Du Hành Tân Thủ',
    usedGiftcodes: [],
    godMode: false,
    unlockedCharacters: ['time_traveler', 'shadow_assassin', 'iron_juggernaut'],
    selectedCharacter: 'time_traveler',
    characterStats: JSON.parse(JSON.stringify(DEFAULT_CHARACTER_STATS))
};

const DEFAULT_PLAYER_STATE = {
    x: 1920,
    y: 1920,
    vx: 0,
    vy: 0,
    angle: 0,
    speed: 240,
    hp: 100,
    maxHp: 100,
    radius: 20,
    baseDamageBonus: 0,
    shield: 50,
    maxShield: 50,
    shieldCooldown: 0,
    dashTime: 0,
    hitStopTimer: 0,
    screenShake: 0,
    characterId: 'time_traveler',
    ccResistance: 0.10,
    hpRegen: 2.5,
    shieldRegenRate: 0.05,
    skills: []
};

Game.state = Object.assign({}, DEFAULT_GAME_STATE, Game.state || {});
Game.player = Object.assign({}, DEFAULT_PLAYER_STATE, Game.player || {});
Game.camera = Game.camera || { x: 0, y: 0, width: 800, height: 600, zoom: 1.0 };

// ============================================================================
// 3. AUDIO ENGINE VỚI THROTTLING CHỐNG DROP FPS
// ============================================================================
Game.Audio = {
    ctx: null,
    muted: false,
    _lastPlayTimestamps: {},
    AUDIO_THROTTLE_MS: 75,

    getContext: function () {
        if (this.muted) return null;
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    },

    canPlaySound: function (soundKey) {
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        const last = this._lastPlayTimestamps[soundKey] || 0;
        if (now - last < this.AUDIO_THROTTLE_MS) return false;
        this._lastPlayTimestamps[soundKey] = now;
        return true;
    },

    playSlash: function () {
        if (!this.canPlaySound('slash')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
    },

    playLaser: function () {
        if (!this.canPlaySound('laser')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
    },

    playExplosion: function () {
        if (!this.canPlaySound('explosion')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const bufferSize = Math.floor(ctx.sampleRate * 0.35);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.1));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, now);
        filter.frequency.exponentialRampToValueAtTime(60, now + 0.34);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.35);
    },

    playCoin: function () {
        if (!this.canPlaySound('coin')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(987.77, now);
        osc.frequency.setValueAtTime(1318.51, now + 0.07);
        gain.gain.setValueAtTime(0.20, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    },

    playTimeShift: function () {
        if (!this.canPlaySound('timeShift')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(220, now);
        osc1.frequency.exponentialRampToValueAtTime(880, now + 0.28);
        osc1.frequency.exponentialRampToValueAtTime(440, now + 0.45);
        osc2.frequency.setValueAtTime(110, now);
        osc2.frequency.exponentialRampToValueAtTime(660, now + 0.45);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.46);
        osc2.stop(now + 0.46);
    },

    playRewind: function () {
        if (!this.canPlaySound('rewind')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.30);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.55);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.58);
    },

    playShieldPulse: function () {
        if (!this.canPlaySound('shieldPulse')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.25);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.32);
    },

    playLevelUp: function () {
        if (!this.canPlaySound('levelUp')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            const startTime = now + idx * 0.08;
            osc.frequency.setValueAtTime(freq, startTime);
            gain.gain.setValueAtTime(0.22, startTime);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.26);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(startTime);
            osc.stop(startTime + 0.26);
        });
    },

    playFreeze: function () {
        if (!this.canPlaySound('freeze')) return;
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.55);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.56);
    }
};

// ============================================================================
// 4. FLOATING TEXT POOLING (ZERO ALLOCATION RUNTIME)
// ============================================================================
Game.FloatingTextPool = {
    MAX_TEXTS: 30,
    pool: [],

    init: function () {
        this.pool = [];
        for (let i = 0; i < this.MAX_TEXTS; i++) {
            this.pool.push({
                active: false,
                x: 0,
                y: 0,
                vy: -35,
                text: '',
                color: '#ffffff',
                alpha: 1.0,
                life: 0,
                maxLife: 0.85
            });
        }
    },

    spawn: function (x, y, text, color = '#ffffff') {
        if (this.pool.length === 0) this.init();

        let item = this.pool.find(t => !t.active);
        if (!item) {
            let maxLifeVal = -1;
            for (let i = 0; i < this.pool.length; i++) {
                if (this.pool[i].life > maxLifeVal) {
                    maxLifeVal = this.pool[i].life;
                    item = this.pool[i];
                }
            }
        }

        if (item) {
            item.active = true;
            item.x = x + (Math.random() * 16 - 8);
            item.y = y;
            item.vy = -45 - Math.random() * 20;
            item.text = String(text);
            item.color = color;
            item.alpha = 1.0;
            item.life = 0;
            item.maxLife = 0.85;
        }
    },

    update: function (dt) {
        for (let i = 0; i < this.pool.length; i++) {
            const item = this.pool[i];
            if (!item.active) continue;

            item.life += dt;
            if (item.life >= item.maxLife) {
                item.active = false;
                continue;
            }

            item.y += item.vy * dt;
            item.vy += 20 * dt;
            item.alpha = Math.max(0, 1 - (item.life / item.maxLife));
        }
    },

    render: function (ctx, camera) {
        if (!ctx) return;
        const camX = (camera && camera.x) ? camera.x : 0;
        const camY = (camera && camera.y) ? camera.y : 0;

        let hasActive = false;
        for (let i = 0; i < this.pool.length; i++) {
            if (this.pool[i].active) {
                hasActive = true;
                break;
            }
        }
        if (!hasActive) return;

        ctx.save();
        ctx.font = 'bold 15px "Segoe UI", Roboto, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < this.pool.length; i++) {
            const item = this.pool[i];
            if (!item.active) continue;

            const screenX = item.x - camX;
            const screenY = item.y - camY;

            ctx.globalAlpha = item.alpha;
            ctx.fillStyle = '#000000';
            ctx.fillText(item.text, screenX + 1, screenY + 1);

            ctx.fillStyle = item.color;
            ctx.fillText(item.text, screenX, screenY);
        }

        ctx.restore();
    }
};
Game.FloatingTextPool.init();

// ============================================================================
// 5. KỸ NĂNG QUAY NGƯỢC THỜI GIAN & HỒI SINH LƯỢNG TỬ
// ============================================================================
Game.ChronoRewind = {
    BUFFER_SECONDS: 5.0,
    SAMPLE_RATE: 60,
    maxCapacity: 300,
    buffer: [],
    head: 0,
    totalRecorded: 0,
    rewindCooldown: 0,
    maxCooldown: 12.0,

    init: function () {
        this.maxCapacity = Math.round(this.BUFFER_SECONDS * this.SAMPLE_RATE);
        this.buffer = new Array(this.maxCapacity);
        for (let i = 0; i < this.maxCapacity; i++) {
            this.buffer[i] = {
                x: 1920,
                y: 1920,
                hp: 100,
                shield: 50,
                rage: 0,
                timeline: 'PRESENT',
                valid: false
            };
        }
        this.head = 0;
        this.totalRecorded = 0;
        this.rewindCooldown = 0;
    },

    recordSnapshot: function (dt) {
        if (!Game.player || Game.state.isPaused) return;

        if (this.rewindCooldown > 0) {
            this.rewindCooldown = Math.max(0, this.rewindCooldown - dt);
        }

        const slot = this.buffer[this.head];
        slot.x = Game.player.x;
        slot.y = Game.player.y;
        slot.hp = Game.player.hp;
        slot.shield = Game.player.shield;
        slot.rage = Game.state.rage || 0;
        slot.timeline = Game.state.timeline || 'PRESENT';
        slot.valid = true;

        this.head = (this.head + 1) % this.maxCapacity;
        if (this.totalRecorded < this.maxCapacity) {
            this.totalRecorded++;
        }
    },

    activate: function () {
        if (this.rewindCooldown > 0) {
            Game.Systems.notify(`Quay Ngược Hồi Chiêu: ${this.rewindCooldown.toFixed(1)}s`, '#f87171');
            return false;
        }
        if (this.totalRecorded < 15) {
            Game.Systems.notify('Chưa đủ dữ liệu thời gian để quay ngược!', '#94a3b8');
            return false;
        }

        const targetIndex = (this.head - this.totalRecorded + this.maxCapacity) % this.maxCapacity;
        const targetSnapshot = this.buffer[targetIndex];

        if (!targetSnapshot || !targetSnapshot.valid) {
            Game.Systems.notify('Dòng thời gian bị gián đoạn!', '#ef4444');
            return false;
        }

        let maxRecordedHp = Game.player.hp;
        let maxRecordedShield = Game.player.shield;
        for (let i = 0; i < this.totalRecorded; i++) {
            const snap = this.buffer[i];
            if (snap && snap.valid) {
                if (snap.hp > maxRecordedHp) maxRecordedHp = snap.hp;
                if (snap.shield > maxRecordedShield) maxRecordedShield = snap.shield;
            }
        }

        Game.player.x = targetSnapshot.x;
        Game.player.y = targetSnapshot.y;
        Game.player.vx = 0;
        Game.player.vy = 0;
        Game.player.hp = Math.min(Game.player.maxHp, Math.max(Game.player.hp, maxRecordedHp));
        Game.player.shield = Math.min(Game.player.maxShield, Math.max(Game.player.shield, maxRecordedShield));

        this.rewindCooldown = this.maxCooldown;
        this.totalRecorded = 0;

        if (Game.Audio && typeof Game.Audio.playRewind === 'function') {
            Game.Audio.playRewind();
        }

        const flashEl = document.getElementById('time-flash');
        if (flashEl) {
            flashEl.classList.remove('flash-active');
            void flashEl.offsetWidth;
            flashEl.classList.add('flash-active');
            setTimeout(() => flashEl.classList.remove('flash-active'), 450);
        }

        Game.Systems.notify('⏳ QUAY NGƯỢC THỜI GIAN 5 GIÂY!', '#38bdf8');
        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 20, 'CHRONO REWIND 5s!', '#38bdf8');

        if (Game.World && typeof Game.World.ensureSafePlayerPosition === 'function') {
            Game.World.ensureSafePlayerPosition();
        }

        Game.Systems.updateUI();
        return true;
    },

    triggerSecondChance: function () {
        if (!Game.state.secondChanceAvailable) return false;

        const targetIndex = (this.head - this.totalRecorded + this.maxCapacity) % this.maxCapacity;
        const targetSnapshot = this.buffer[targetIndex] || { x: 1920, y: 1920 };

        Game.state.secondChanceAvailable = false;

        Game.player.x = targetSnapshot.x || 1920;
        Game.player.y = targetSnapshot.y || 1920;
        Game.player.vx = 0;
        Game.player.vy = 0;
        Game.player.hp = Math.round(Game.player.maxHp * 0.50);
        Game.player.shield = Game.player.maxShield;

        this.totalRecorded = 0;
        this.rewindCooldown = this.maxCooldown;

        if (Game.Audio && typeof Game.Audio.playRewind === 'function') {
            Game.Audio.playRewind();
        }
        if (Game.Audio && typeof Game.Audio.playShieldPulse === 'function') {
            Game.Audio.playShieldPulse();
        }

        const flashEl = document.getElementById('time-flash');
        if (flashEl) {
            flashEl.classList.remove('flash-active');
            void flashEl.offsetWidth;
            flashEl.classList.add('flash-active');
            setTimeout(() => flashEl.classList.remove('flash-active'), 600);
        }

        Game.Systems.notify('⚡ HỒI SINH LƯỢNG TỬ KÍCH HOẠT! (50% HP Tối Đa)', '#ffd740');
        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 45, '✨ SECOND CHANCE!', '#ffd740');

        if (Game.World && typeof Game.World.ensureSafePlayerPosition === 'function') {
            Game.World.ensureSafePlayerPosition();
        }

        Game.Systems.updateUI();
        Game.Systems.saveGame();
        return true;
    }
};
Game.ChronoRewind.init();

// ============================================================================
// 6. CLASS CHÍNH: GameSystems (KHO ĐỒ, TRANG BỊ, VŨ KHÍ, RELICS, PET LOOT)
// ============================================================================
class GameSystems {
    constructor() {
        this.quests = [];
        this.sideQuestCounter = 0;
        this.activeSideQuest = null;
        this.goldClickTimestamps = [];
        this._autoSaveInterval = null;

        this.waypointsConfig = [
            { index: 0, name: 'Trụ Khởi Nguyên', shortName: 'Khởi Nguyên', x: 1920, y: 1920 },
            { index: 1, name: 'Bờ Vực Thẳm', shortName: 'Vực Thẳm', x: 1850, y: 1680 },
            { index: 2, name: 'Điện Thờ Boss', shortName: 'Điện Boss', x: 1920, y: 1320 }
        ];

        this.weaponsConfig = {
            iron_sword: { id: 'iron_sword', name: 'Kiếm Sắt', icon: '⚔️', price: 0, baseEnhanceCost: 100, futureOnly: false },
            cyber_sword: { id: 'cyber_sword', name: 'Kiếm Điện Tử', icon: '🗡️', price: 300, baseEnhanceCost: 200, futureOnly: true },
            laser_gun: { id: 'laser_gun', name: 'Súng Quang Tuyến', icon: '🔫', price: 600, baseEnhanceCost: 350, futureOnly: true },
            void_scythe: { id: 'void_scythe', name: 'Lưỡi Hái Hư Không', icon: '🌙', price: 1200, baseEnhanceCost: 600, futureOnly: true },
            chrono_cannon: { id: 'chrono_cannon', name: 'Pháo Năng Lượng Thời Không', icon: '☄️', price: 2500, baseEnhanceCost: 1000, futureOnly: true }
        };

        // 10 CỔ VẬT CHUẨN HÓA VỚI THUỘC TÍNH domId ÁNH XẠ CHÍNH XÁC NÚT BẤM TRÊN DOM
        this.relicsConfig = {
            relic_magnet: {
                id: 'relic_magnet',
                domId: 'loot_magnet',
                name: 'Nam Châm Hút Vật Phẩm',
                icon: '🧲',
                price: 650,
                desc: 'Mở rộng bán kính hút Vàng & Ngọc từ 120px lên 450px.'
            },
            relic_greed: {
                id: 'relic_greed',
                domId: 'greed_relic',
                name: 'Ngọc Nhân Đôi Thu Hoạch',
                icon: '💰',
                price: 800,
                desc: '25% xác suất nhân đôi toàn bộ Vàng và EXP nhận được khi hạ quái.'
            },
            relic_aero_boots: {
                id: 'relic_aero_boots',
                domId: 'aero_boots',
                name: 'Giày Lướt Phản Lực',
                icon: '🥾',
                price: 750,
                desc: '+25% Tốc độ di chuyển và để lại vệt lửa làm chậm quái truy đuổi.'
            },
            relic_regen_ring: {
                id: 'relic_regen_ring',
                domId: 'regen_ring',
                name: 'Nhẫn Hồi Phục Sinh Mệnh',
                icon: '💍',
                price: 850,
                desc: 'Hồi phục 2% Máu tối đa mỗi giây liên tục ngay cả trong giao tranh.'
            },
            relic_frost_heart: {
                id: 'relic_frost_heart',
                domId: 'frost_heart',
                name: 'Trái Tim Băng Giá',
                icon: '❄️',
                price: 900,
                desc: 'Khi nhận sát thương nặng, đóng băng toàn bộ quái xung quanh 2 giây.'
            },
            relic_last_stand: {
                id: 'relic_last_stand',
                domId: 'last_stand_pendant',
                name: 'Mặt Dây Chuyền Bất Khuất',
                icon: '🛡️',
                price: 1100,
                desc: 'Máu dưới 25% tự kích hoạt Khiên Ảo bằng 50% HP tối đa trong 5s (Hồi chiêu 60s).'
            },
            relic_sniper_scope: {
                id: 'relic_sniper_scope',
                domId: 'sniper_scope',
                name: 'Kính Hồng Ngoại Cảnh Báo',
                icon: '🎯',
                price: 700,
                desc: 'Mở rộng góc ngắm tia súng và báo động đỏ quỹ đạo bắn tỉa của quái vật trước 0.65s.'
            },
            relic_quantum_battery: {
                id: 'relic_quantum_battery',
                domId: 'quantum_battery',
                name: 'Bộ Lưu Trữ Lượng Tử',
                icon: '🔋',
                price: 1200,
                desc: 'Mở rộng dung lượng Nộ lên 200 điểm, cho phép tung Chiêu Cuối 2 lần liên tiếp.'
            },
            relic_blood_claws: {
                id: 'relic_blood_claws',
                domId: 'blood_claws',
                name: 'Móng Vuốt Ma Cà Rồng',
                icon: '🩸',
                price: 950,
                desc: 'Hút 10% sát thương đòn cận chiến thành Máu và gây hiệu ứng Chảy Máu liên tục.'
            },
            relic_haste_matrix: {
                id: 'relic_haste_matrix',
                domId: 'haste_matrix',
                name: 'Lõi Gia Tốc Hồi Chiêu',
                icon: '⚡',
                price: 850,
                desc: 'Giảm 20% thời gian hồi chiêu của 3 kỹ năng cơ bản.'
            }
        };

        // 10 HIỆU ỨNG VŨ KHÍ CÂN BẰNG & ĐỒNG BỘ 100% VỚI INDEX.HTML
        this.weaponEffectsConfig = {
            poison: { id: 'poison', name: 'Độc Dược Ăn Mòn', icon: '🧪', baseCost: 150, maxLevel: 5, desc: 'Gây sát thương độc ăn mòn kéo dài trên mỗi đòn đánh' },
            burn: { id: 'burn', name: 'Thiêu Đốt Hỏa Ngục', icon: '🔥', baseCost: 200, maxLevel: 5, desc: 'Đốt cháy mục tiêu và phát nổ thiêu đốt xung quanh' },
            freeze: { id: 'freeze', name: 'Băng Hàn Cực Độ', icon: '❄️', baseCost: 250, maxLevel: 5, desc: 'Làm chậm tốc độ và giảm tần suất công kích của quái' },
            chain_lightning: { id: 'chain_lightning', name: 'Tia Sét Liên Hoàn', icon: '⚡', baseCost: 350, maxLevel: 5, desc: 'Phóng tia sét nảy qua chuỗi mục tiêu xung quanh' },
            armor_break: { id: 'armor_break', name: 'Phá Giáp Trọng Lực', icon: '🔨', baseCost: 220, maxLevel: 5, desc: 'Giảm 30% giáp tự nhiên của quái và boss' },
            gravity_stun: { id: 'gravity_stun', name: 'Chấn Động Đơ Cứng', icon: '💫', baseCost: 320, maxLevel: 5, desc: 'Xác suất làm choáng quái vật trong tích tắc' },
            dark_drain: { id: 'dark_drain', name: 'Hút Huyết Hư Không', icon: '🩸', baseCost: 300, maxLevel: 5, desc: 'Hồi phục một phần máu theo tỉ lệ sát thương gây ra' },
            reactive_blast: { id: 'reactive_blast', name: 'Nổ Tung Phản Kích', icon: '💥', baseCost: 380, maxLevel: 5, desc: 'Quái bị tiêu diệt sẽ phát nổ gây sát thương diện rộng' },
            crit_sniper: { id: 'crit_sniper', name: 'Chí Mạng Tuyệt Đối', icon: '🎯', baseCost: 280, maxLevel: 5, desc: 'Gia tăng tỉ lệ và sát thương đòn chí mạng' },
            sonic_wave: { id: 'sonic_wave', name: 'Sóng Siêu Âm Hủy Diệt', icon: '🌊', baseCost: 400, maxLevel: 5, desc: 'Tỏa sóng xung kích đẩy lùi quái và tăng phạm vi sát thương' }
        };

        this.upgradesConfig = {
            hp: { baseCost: 100, amount: 25, shieldBonus: 5, label: '+25 Máu Tối Đa' },
            speed: { baseCost: 120, amount: 15, label: '+15 Tốc Độ Chạy' },
            damage: { baseCost: 150, amount: 6, label: '+6 Sát Thương Cơ Bản' },
            heal: { baseCost: 50, amount: 100, label: 'Bình Hồi Phục' }
        };
    }

    // BẢNG ÁNH XẠ ĐẢO 2 CHIỀU ĐẢM BẢO KHÔNG BAO GIỜ LỆCH KEY CỔ VẬT
    _resolveRelicKey(rawKey) {
        if (!rawKey) return '';
        const map = {
            'loot_magnet': 'relic_magnet',
            'relic_magnet': 'relic_magnet',
            'greed_relic': 'relic_greed',
            'relic_greed': 'relic_greed',
            'aero_boots': 'relic_aero_boots',
            'relic_aero_boots': 'relic_aero_boots',
            'regen_ring': 'relic_regen_ring',
            'relic_regen_ring': 'relic_regen_ring',
            'frost_heart': 'relic_frost_heart',
            'relic_frost_heart': 'relic_frost_heart',
            'last_stand_pendant': 'relic_last_stand',
            'relic_last_stand': 'relic_last_stand',
            'sniper_scope': 'relic_sniper_scope',
            'relic_sniper_scope': 'relic_sniper_scope',
            'quantum_battery': 'relic_quantum_battery',
            'relic_quantum_battery': 'relic_quantum_battery',
            'blood_claws': 'relic_blood_claws',
            'relic_blood_claws': 'relic_blood_claws',
            'haste_matrix': 'relic_haste_matrix',
            'relic_haste_matrix': 'relic_haste_matrix'
        };
        if (map[rawKey]) return map[rawKey];
        if (this.relicsConfig[rawKey]) return rawKey;
        const candidate = 'relic_' + rawKey;
        if (this.relicsConfig[candidate]) return candidate;
        return rawKey;
    }

    /**
     * Kiểm tra người chơi có đang trang bị Cổ Vật trong 4 ô Balo hay không.
     * Tự động chuẩn hóa ID và hỗ trợ cả key cũ lẫn canonical key.
     */
    hasEquippedRelic(rawRelicId) {
        if (!rawRelicId || !window.Game || !window.Game.state) {
            return false;
        }

        const equipped = window.Game.state.equippedRelics;
        if (!Array.isArray(equipped) || equipped.length === 0) {
            return false;
        }

        const targetCanonical = (typeof this._resolveRelicKey === 'function')
            ? this._resolveRelicKey(rawRelicId)
            : rawRelicId;

        for (let i = 0; i < equipped.length; i++) {
            const item = equipped[i];
            if (!item) continue;
            if (item === rawRelicId) return true;

            const itemCanonical = (typeof this._resolveRelicKey === 'function')
                ? this._resolveRelicKey(item)
                : item;

            if (itemCanonical === targetCanonical || item === targetCanonical || itemCanonical === rawRelicId) {
                return true;
            }
        }

        return false;
    }

    _syncCombatSkillsets() {
        if (!window.Game.Combat) return;
        window.Game.Combat.characterSkillsets = {
            time_traveler: Game.charactersConfig.time_traveler.skills,
            shadow_assassin: Game.charactersConfig.shadow_assassin.skills,
            iron_juggernaut: Game.charactersConfig.iron_juggernaut.skills
        };
        if (typeof window.Game.Combat.attack !== 'function') {
            window.Game.Combat.attack = function () {
                this.useSkill(0, { manualAim: false });
            };
        }
        if (typeof window.Game.Combat.spawnFloatingText !== 'function') {
            window.Game.Combat.spawnFloatingText = function (x, y, text, color) {
                Game.FloatingTextPool.spawn(x, y, text, color);
            };
        }
    }

    _ensureCharacterStateIntegrity() {
        const state = Game.state;
        if (!Array.isArray(state.unlockedCharacters) || state.unlockedCharacters.length === 0) {
            state.unlockedCharacters = ['time_traveler', 'shadow_assassin', 'iron_juggernaut'];
        }
        ['time_traveler', 'shadow_assassin', 'iron_juggernaut'].forEach(id => {
            if (!state.unlockedCharacters.includes(id)) {
                state.unlockedCharacters.push(id);
            }
        });

        if (!state.selectedCharacter || !Game.charactersConfig[state.selectedCharacter]) {
            state.selectedCharacter = 'time_traveler';
        }
        if (!state.characterStats || typeof state.characterStats !== 'object') {
            state.characterStats = JSON.parse(JSON.stringify(DEFAULT_CHARACTER_STATS));
        }
        Object.keys(Game.charactersConfig).forEach(charId => {
            if (!state.characterStats[charId] || typeof state.characterStats[charId] !== 'object') {
                state.characterStats[charId] = {
                    level: state.level || 1,
                    exp: state.exp || 0,
                    maxExp: state.maxExp || 100,
                    bonusDamage: 0,
                    bonusHp: 0,
                    bonusShield: 0,
                    bonusSpeed: 0
                };
            }
        });

        if (!state.weaponEffectLevels || typeof state.weaponEffectLevels !== 'object') {
            state.weaponEffectLevels = Object.assign({}, DEFAULT_GAME_STATE.weaponEffectLevels);
        }
    }

    selectCharacter(charId) {
        if (!Game.charactersConfig[charId]) return false;
        this._ensureCharacterStateIntegrity();

        const hpRatio = Game.player.maxHp > 0 ? Math.min(1, Math.max(0.2, Game.player.hp / Game.player.maxHp)) : 1;
        const shieldRatio = Game.player.maxShield > 0 ? Math.min(1, Math.max(0, Game.player.shield / Game.player.maxShield)) : 1;

        Game.state.selectedCharacter = charId;
        this.applyCharacterStats(charId);

        Game.player.hp = Math.max(1, Math.round(Game.player.maxHp * hpRatio));
        Game.player.shield = Math.round(Game.player.maxShield * shieldRatio);

        if (Game.World && typeof Game.World.ensureSafePlayerPosition === 'function') {
            Game.World.ensureSafePlayerPosition();
        }

        if (Game.Audio && typeof Game.Audio.playTimeShift === 'function') {
            Game.Audio.playTimeShift();
        }
        this.notify(`Đã chọn: ${Game.charactersConfig[charId].name}!`, '#4ade80');
        if (typeof this.syncAdminInputs === 'function') {
            this.syncAdminInputs();
        }
        this.saveGame();

        if (Game.UI && typeof Game.UI.renderCharacters === 'function') {
            Game.UI.renderCharacters();
        }

        if (Game.UI && typeof Game.UI.toggleCharModal === 'function') {
            Game.UI.toggleCharModal(false);
        } else {
            const charModal = document.getElementById('char-modal') || document.getElementById('character-modal');
            if (charModal) {
                charModal.classList.add('hidden');
                charModal.style.display = 'none';
            }
        }

        if (Game.Controls && typeof Game.Controls.releaseAllInputs === 'function') {
            Game.Controls.releaseAllInputs();
        } else if (Game.Controls) {
            Game.Controls.keys = {};
            Game.Controls.touchMove = { active: false, dx: 0, dy: 0 };
        }

        Game.state.isPaused = false;
        this.updateUI();
        return true;
    }

    unlockCharacter(charId) {
        if (!Game.charactersConfig[charId]) return false;
        this._ensureCharacterStateIntegrity();

        if (!Game.state.unlockedCharacters.includes(charId)) {
            Game.state.unlockedCharacters.push(charId);
            this.notify(`🎉 MỞ KHÓA NHÂN VẬT: ${Game.charactersConfig[charId].name}!`, '#00e5ff');
            if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') {
                Game.Audio.playLevelUp();
            }
            this.saveGame();
            if (Game.UI && typeof Game.UI.renderCharacters === 'function') {
                Game.UI.renderCharacters();
            }
            return true;
        }
        return false;
    }

    applyCharacterStats(charId) {
        this._ensureCharacterStateIntegrity();
        this._syncCombatSkillsets();

        const targetId = (charId && Game.charactersConfig[charId]) ? charId : Game.state.selectedCharacter;
        const cfg = Game.charactersConfig[targetId] || Game.charactersConfig.time_traveler;
        const player = Game.player;
        const state = Game.state;

        state.selectedCharacter = cfg.id;
        state.currentCharacter = cfg.id;
        player.characterId = cfg.id;
        player.name = cfg.name;
        player.radius = cfg.radius || 20;
        player.ccResistance = cfg.ccResistance || 0;
        player.hpRegen = cfg.hpRegen || 1.5;
        player.shieldRegenRate = cfg.shieldRegenRate || 0.05;

        const cStats = state.characterStats[cfg.id];
        if (cStats) {
            state.level = Math.max(state.level || 1, cStats.level || 1);
            cStats.level = state.level;
        }

        const hasHaste = this.hasEquippedRelic('relic_haste_matrix');
        const clonedSkills = cfg.skills.map((sk, sIdx) => {
            let finalMaxCd = Number(sk.maxCd) || 0;
            if (hasHaste && sIdx > 0 && sIdx < 3) {
                finalMaxCd = Math.round(finalMaxCd * 0.8 * 10) / 10;
            }
            return Object.assign({}, sk, { cd: Number(sk.cd) || 0, maxCd: finalMaxCd });
        });
        player.skills = clonedSkills;

        window.Game.Combat = window.Game.Combat || {};
        if (window.Game.Combat.characterSkillsets) {
            window.Game.Combat.characterSkillsets[cfg.id] = clonedSkills;
        }
        window.Game.Combat.skills = clonedSkills;

        this.recalculateMaxStats();
    }

    recalculateMaxStats() {
        this._ensureCharacterStateIntegrity();
        const state = Game.state;
        const player = Game.player;
        const charId = state.selectedCharacter || 'time_traveler';
        const cfg = Game.charactersConfig[charId] || Game.charactersConfig.time_traveler;

        const charSpecific = state.characterStats[charId] || {
            level: state.level || 1,
            bonusDamage: 0,
            bonusHp: 0,
            bonusShield: 0,
            bonusSpeed: 0
        };
        const charLevel = Math.max(state.level || 1, charSpecific.level || 1);

        const hpUpgrades = (state.upgradeLevels && state.upgradeLevels.hp) || 0;
        const speedUpgrades = (state.upgradeLevels && state.upgradeLevels.speed) || 0;
        const dmgUpgrades = (state.upgradeLevels && state.upgradeLevels.damage) || 0;

        const bonusHp = (state.bonusMaxHp || 0) + (charSpecific.bonusHp || 0);
        const bonusShield = (state.bonusMaxShield || 0) + (charSpecific.bonusShield || 0);
        const bonusSpd = (state.bonusSpeed || 0) + (charSpecific.bonusSpeed || 0);

        let expectedMaxHp = cfg.baseHp + (charLevel - 1) * 20 + hpUpgrades * 25 + bonusHp;
        let expectedMaxShield = cfg.baseShield + (charLevel - 1) * 6 + hpUpgrades * 5 + bonusShield;
        let effectiveSpeed = cfg.baseSpeed + speedUpgrades * 15 + bonusSpd;
        let effectiveBaseDamage = (charLevel - 1) * 5 + dmgUpgrades * 6 + (charSpecific.bonusDamage || 0);

        // Mốc thức tỉnh vũ khí (+5, +10, +15, +30)
        const currentWeaponKey = state.currentWeapon || 'iron_sword';
        const wLvl = (state.weaponLevels && state.weaponLevels[currentWeaponKey]) || 0;

        if (wLvl >= 30) {
            expectedMaxHp += 80;
            expectedMaxShield += 40;
            effectiveSpeed += 20;
            effectiveBaseDamage += 45;
        } else if (wLvl >= 15) {
            expectedMaxHp += 35;
            expectedMaxShield += 20;
            effectiveBaseDamage += 20;
        } else if (wLvl >= 10) {
            effectiveSpeed += 12;
            effectiveBaseDamage += 10;
        } else if (wLvl >= 5) {
            expectedMaxShield += 15;
            effectiveBaseDamage += 4;
        }

        // Tích hợp chỉ số từ 10 hiệu ứng phụ trợ vũ khí
        if (state.weaponEffectLevels) {
            effectiveBaseDamage += (state.weaponEffectLevels.crit_sniper || 0) * 5 + (state.weaponEffectLevels.sonic_wave || 0) * 4;
            expectedMaxHp += (state.weaponEffectLevels.dark_drain || 0) * 20;
            expectedMaxShield += (state.weaponEffectLevels.armor_break || 0) * 15;
        }

        // Áp dụng thuộc tính Cổ Vật qua hàm chuẩn hóa hasEquippedRelic
        player.lootMagnetRadius = this.hasEquippedRelic('relic_magnet') ? 450 : 120;

        if (this.hasEquippedRelic('relic_aero_boots')) {
            effectiveSpeed = Math.round(effectiveSpeed * 1.25);
        }

        if (this.hasEquippedRelic('relic_regen_ring')) {
            player.hpRegen = (cfg.hpRegen || 2.5) + (expectedMaxHp * 0.02);
        } else {
            player.hpRegen = cfg.hpRegen || 2.5;
        }

        state.maxRage = this.hasEquippedRelic('relic_quantum_battery') ? 200 : 100;
        player.lifestealPercent = this.hasEquippedRelic('relic_blood_claws') ? 0.10 : 0.0;
        player.hasSniperScope = this.hasEquippedRelic('relic_sniper_scope');
        player.hasLastStand = this.hasEquippedRelic('relic_last_stand');
        player.hasFrostHeart = this.hasEquippedRelic('relic_frost_heart');
        player.hasGreedRelic = this.hasEquippedRelic('relic_greed');
        player.hasHasteMatrix = this.hasEquippedRelic('relic_haste_matrix');

        player.maxHp = expectedMaxHp;
        player.maxShield = expectedMaxShield;
        player.speed = effectiveSpeed;
        player.baseDamageBonus = effectiveBaseDamage;

        if (typeof player.hp !== 'number' || isNaN(player.hp) || player.hp > player.maxHp) {
            player.hp = player.maxHp;
        }
        if (typeof player.shield !== 'number' || isNaN(player.shield) || player.shield > player.maxShield) {
            player.shield = player.maxShield;
        }

        return {
            maxHp: expectedMaxHp,
            maxShield: expectedMaxShield,
            speed: effectiveSpeed,
            baseDamageBonus: effectiveBaseDamage
        };
    }

    calculateCombatPower() {
        const player = Game.player;
        const state = Game.state;
        const currentWeaponKey = state.currentWeapon || 'iron_sword';
        const wLvl = (state.weaponLevels && state.weaponLevels[currentWeaponKey]) || 0;
        const relicCount = Array.isArray(state.equippedRelics) ? state.equippedRelics.length : 0;
        const petBonus = state.hasPet ? (400 + (state.petEvolutionLevel || 0) * 350) : 0;

        let effectBonus = 0;
        if (state.weaponEffectLevels) {
            Object.values(state.weaponEffectLevels).forEach(lvl => {
                effectBonus += (lvl || 0) * 45;
            });
        }

        const totalCp = (player.maxHp * 2.0) +
                        (player.maxShield * 2.5) +
                        (player.baseDamageBonus * 12) +
                        (player.speed * 1.5) +
                        (wLvl * 85) +
                        (relicCount * 280) +
                        petBonus +
                        effectBonus;

        return Math.round(totalCp);
    }

    init() {
        this.quests = [
            { id: 1, title: 'Diệt 5 Quái Cổ Đại ở Quá Khứ', cur: 0, target: 5, reward: 300, expReward: 60, done: false },
            { id: 2, title: 'Nhặt hạt giống (Hiện Tại) & Trồng cây cạnh vực (Quá Khứ)', cur: 0, target: 1, reward: 500, expReward: 100, done: false },
            { id: 3, title: 'Mua Vũ khí Tương Lai & Hạ Boss Thời Không', cur: 0, target: 1, reward: 2000, expReward: 300, done: false },
            { id: 4, title: 'Hạ gục 3 Boss Phụ Kỷ Nguyên (Quá Khứ/Hiện Tại/Tương Lai)', cur: 0, target: 3, reward: 1500, expReward: 250, done: false }
        ];

        this._syncCombatSkillsets();
        this._ensureCharacterStateIntegrity();
        this.applyCharacterStats(Game.state.selectedCharacter);
        if (typeof this.setupSecretGiftcodeTrigger === 'function') {
            this.setupSecretGiftcodeTrigger();
        }
        if (typeof this.checkAndGenerateSideQuest === 'function') {
            this.checkAndGenerateSideQuest();
        }
        if (typeof this.renderQuestList === 'function') {
            this.renderQuestList();
        }
        if (typeof this.updateTimelineBadge === 'function') {
            this.updateTimelineBadge();
        }
        if (typeof this.updateShopButtons === 'function') {
            this.updateShopButtons();
        }
        if (typeof this.syncAdminInputs === 'function') {
            this.syncAdminInputs();
        }
        if (typeof this.updateUI === 'function') {
            this.updateUI();
        }

        this.bindAuthUiEvents();

        if (!Game.Auth.isLoggedIn) {
            Game.Auth.openAuthModal();
            Game.state.isPaused = true;
        }

        if (this._autoSaveInterval) clearInterval(this._autoSaveInterval);
        this._autoSaveInterval = setInterval(() => {
            if (Game.Auth.isLoggedIn && !Game.Auth.isAdmin) {
                this.saveGame();
            }
        }, 18000);
    }

    bindAuthUiEvents() {
        const btnAuthLogin = document.getElementById('btn-auth-login');
        if (btnAuthLogin) {
            btnAuthLogin.onclick = () => Game.Auth.login();
        }

        const btnAuthRegister = document.getElementById('btn-auth-register');
        if (btnAuthRegister) {
            btnAuthRegister.onclick = () => Game.Auth.register();
        }

        const btnGuest = document.getElementById('btn-auth-guest');
        if (btnGuest) {
            btnGuest.onclick = () => Game.Auth.loginAsGuest();
        }

        const btnLogoutList = document.querySelectorAll('#btn-logout, .btn-logout, #hud-btn-logout');
        btnLogoutList.forEach(btn => {
            btn.onclick = () => Game.Auth.logout();
        });

        const btnOpenAdmin = document.getElementById('btn-open-admin-panel');
        if (btnOpenAdmin) {
            btnOpenAdmin.onclick = () => Game.Systems.toggleAdminPanel();
        }

        const btnLeaderboard = document.getElementById('btn-open-leaderboard') || document.getElementById('hud-btn-leaderboard');
        if (btnLeaderboard) {
            btnLeaderboard.onclick = () => Game.Leaderboard.toggleLeaderboardModal();
        }

        const pInputs = document.querySelectorAll('#auth-password, input[type="password"]');
        pInputs.forEach(input => {
            input.onkeydown = e => {
                if (e.key === 'Enter') Game.Auth.login();
            };
        });

        window.addEventListener('keydown', e => {
            if (e.key === 'r' || e.key === 'R') {
                if (!Game.state.isPaused && Game.Auth.isLoggedIn) {
                    this.triggerChronoRewind();
                }
            }
            if (e.key === 'b' || e.key === 'B') {
                if (Game.Auth.isLoggedIn) {
                    this.toggleBackpackModal();
                }
            }
        });
    }

    update(dt) {
        if (!Game.state.isPaused) {
            Game.ChronoRewind.recordSnapshot(dt);
            Game.FloatingTextPool.update(dt);

            if (Game.player && Game.player.hp <= 0 && !Game.player.godMode) {
                if (Game.state.secondChanceAvailable) {
                    Game.ChronoRewind.triggerSecondChance();
                }
            }

            if (Game.player && Game.player.hp > 0 && Game.player.hp < Game.player.maxHp) {
                if (Game.player.hpRegen > 0) {
                    Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + Game.player.hpRegen * dt);
                }
            }

            if (Game.player && Game.player.shield < Game.player.maxShield) {
                if (Game.player.shieldCooldown > 0) {
                    Game.player.shieldCooldown = Math.max(0, Game.player.shieldCooldown - dt);
                } else {
                    Game.player.shield = Math.min(Game.player.maxShield, Game.player.shield + (Game.player.maxShield * (Game.player.shieldRegenRate || 0.05)) * dt);
                }
            }

            if (Game.player.hasLastStand) {
                if (Game.state.lastStandCooldown > 0) {
                    Game.state.lastStandCooldown = Math.max(0, Game.state.lastStandCooldown - dt);
                } else if (Game.player.hp > 0 && Game.player.hp < (Game.player.maxHp * 0.25)) {
                    Game.player.shield = Math.min(Game.player.maxShield * 1.5, Game.player.shield + Math.round(Game.player.maxHp * 0.50));
                    Game.state.lastStandCooldown = 60.0;
                    Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 30, '🛡️ KHIÊN BẤT KHUẤT!', '#38bdf8');
                    if (Game.Audio && typeof Game.Audio.playShieldPulse === 'function') Game.Audio.playShieldPulse();
                }
            }

            if (Game.state.hasPet) {
                if (Game.state.petShieldCooldown > 0) {
                    Game.state.petShieldCooldown = Math.max(0, Game.state.petShieldCooldown - dt);
                } else if (Game.player.hp > 0 && Game.player.shield < Game.player.maxShield * 0.3) {
                    const healShield = 25 + (Game.state.petEvolutionLevel || 0) * 20;
                    Game.player.shield = Math.min(Game.player.maxShield, Game.player.shield + healShield);
                    Game.state.petShieldCooldown = Math.max(10, 20 - (Game.state.petEvolutionLevel || 0) * 2);
                    Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 35, `🧚 TINH LINH HỘ THUẪN +${healShield}!`, '#a7f3d0');
                    if (Game.Audio && typeof Game.Audio.playShieldPulse === 'function') Game.Audio.playShieldPulse();
                }
            }

            if (Game.state.chronoFreezeTimer > 0) {
                Game.state.chronoFreezeTimer = Math.max(0, Game.state.chronoFreezeTimer - dt);
            }
            if (Game.state.timeShiftCooldown > 0) {
                Game.state.timeShiftCooldown = Math.max(0, Game.state.timeShiftCooldown - dt);
            }
            if (Game.state.potionCooldown > 0) {
                Game.state.potionCooldown = Math.max(0, Game.state.potionCooldown - dt);
            }
            if (Game.player.screenShake > 0) {
                Game.player.screenShake = Math.max(0, Game.player.screenShake - dt * 25);
            }
            if (Game.player.hitStopTimer > 0) {
                Game.player.hitStopTimer = Math.max(0, Game.player.hitStopTimer - dt);
            }

            if (typeof this.checkEmergencyGoldRelief === 'function') {
                this.checkEmergencyGoldRelief();
            }
        }
    }

    shiftTimeline(targetTimeline) {
        if (!['PAST', 'PRESENT', 'FUTURE'].includes(targetTimeline)) return false;
        if (Game.state.timeline === targetTimeline) {
            this.notify(`Bạn đang ở kỷ nguyên này rồi!`, '#94a3b8');
            return false;
        }

        if (Game.state.timeShiftCooldown > 0 && !Game.state.adminNoCd) {
            this.notify(`Dịch Chuyển Kỷ Nguyên đang hồi: ${Game.state.timeShiftCooldown.toFixed(1)}s`, '#f87171');
            return false;
        }

        Game.state.timeline = targetTimeline;
        Game.state.timeShiftCooldown = Game.state.timeShiftMaxCd || 4.0;

        if (Game.Audio && typeof Game.Audio.playTimeShift === 'function') {
            Game.Audio.playTimeShift();
        }

        const flashEl = document.getElementById('time-flash');
        if (flashEl) {
            flashEl.classList.remove('flash-active');
            void flashEl.offsetWidth;
            flashEl.classList.add('flash-active');
            setTimeout(() => flashEl.classList.remove('flash-active'), 500);
        }

        const eraNames = { PAST: 'Quá Khứ Nguyên Thủy', PRESENT: 'Hiện Tại Đương Đại', FUTURE: 'Tương Lai Cơ Giới' };
        this.notify(`🌀 Dịch chuyển tới: ${eraNames[targetTimeline]}!`, '#38bdf8');
        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 25, `TIME SHIFT: ${targetTimeline}`, '#38bdf8');

        if (Game.World && typeof Game.World.onTimelineChanged === 'function') {
            Game.World.onTimelineChanged(targetTimeline);
        }
        if (Game.Enemies && typeof Game.Enemies.onTimelineChanged === 'function') {
            Game.Enemies.onTimelineChanged(targetTimeline);
        }

        this.updateTimelineBadge();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
        return true;
    }

    switchTimeline(era) {
        return this.shiftTimeline(era);
    }

    teleportToWaypoint(wpIndex) {
        const wp = this.waypointsConfig.find(w => w.index === wpIndex);
        if (!wp) return;

        if (!Game.state.unlockedWaypoints[wpIndex]) {
            this.notify(`Trụ dịch chuyển này chưa được kích hoạt!`, '#f87171');
            return;
        }

        Game.player.x = wp.x;
        Game.player.y = wp.y;
        Game.player.vx = 0;
        Game.player.vy = 0;

        if (Game.Audio && typeof Game.Audio.playTimeShift === 'function') {
            Game.Audio.playTimeShift();
        }
        this.notify(`⚡ Dịch chuyển tức thời đến: ${wp.name}!`, '#38bdf8');
        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 25, `WARP: ${wp.shortName}`, '#00e5ff');
        this.updateUI();
    }

    useWaypoint(idx) {
        return this.teleportToWaypoint(idx);
    }

    // ========================================================================
    // LOGIC VŨ KHÍ, CƯỜNG HÓA 5 VŨ KHÍ & 10 HIỆU ỨNG VŨ KHÍ
    // ========================================================================
    buyWeapon(weaponId) {
        const cfg = this.weaponsConfig[weaponId];
        if (!cfg) return;

        if (cfg.futureOnly && Game.state.timeline !== 'FUTURE') {
            this.notify('Công nghệ này chỉ mua được tại Kỷ Nguyên Tương Lai!', '#f43f5e');
            return;
        }

        if (Game.state.ownedWeapons.includes(weaponId)) {
            this.equipWeapon(weaponId);
            return;
        }

        if ((Game.state.gold || 0) < cfg.price) {
            this.notify(`Không đủ Vàng! Cần ${cfg.price.toLocaleString()}G`, '#ef4444');
            return;
        }

        Game.state.gold -= cfg.price;
        Game.state.ownedWeapons.push(weaponId);
        Game.state.weaponLevels[weaponId] = 0;
        Game.state.currentWeapon = weaponId;

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
        this.notify(`🎉 Đã sở hữu vũ khí: ${cfg.name}!`, '#4ade80');
        this.recalculateMaxStats();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    }

    buyOrEquip(weaponId) {
        return this.buyWeapon(weaponId);
    }

    equipWeapon(weaponId) {
        if (!Game.state.ownedWeapons.includes(weaponId)) return;
        Game.state.currentWeapon = weaponId;
        const cfg = this.weaponsConfig[weaponId];
        this.notify(`Đã trang bị: ${cfg ? cfg.name : weaponId}!`, '#38bdf8');
        this.recalculateMaxStats();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    }

    cycleWeapon() {
        const owned = Game.state.ownedWeapons || ['iron_sword'];
        if (owned.length <= 1) {
            this.notify('Bạn mới chỉ sở hữu 1 vũ khí! Hãy mở Cửa Hàng để mua thêm.', '#94a3b8');
            return;
        }
        const curIdx = owned.indexOf(Game.state.currentWeapon);
        const nextWeapon = owned[(curIdx + 1) % owned.length];
        this.equipWeapon(nextWeapon);
    }

    enhanceWeapon(weaponId) {
        const targetId = weaponId || Game.state.currentWeapon;
        const cfg = this.weaponsConfig[targetId];
        if (!cfg) return;

        const curLevel = (Game.state.weaponLevels && Game.state.weaponLevels[targetId]) || 0;
        const cost = Math.round(cfg.baseEnhanceCost * Math.pow(1.35, curLevel));

        if ((Game.state.gold || 0) < cost) {
            this.notify(`Cần ${cost.toLocaleString()}G để cường hóa cấp kế tiếp!`, '#ef4444');
            return;
        }

        Game.state.gold -= cost;
        Game.state.weaponLevels[targetId] = curLevel + 1;

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
        this.notify(`✨ Cường hóa thành công: ${cfg.name} +${curLevel + 1}!`, '#ffd740');
        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 30, `ENHANCE +${curLevel + 1}!`, '#ffd740');

        this.recalculateMaxStats();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    }

    enhanceWeaponMulti(weaponId, times = 5) {
        for (let i = 0; i < times; i++) {
            const cfg = this.weaponsConfig[weaponId];
            const curLevel = (Game.state.weaponLevels && Game.state.weaponLevels[weaponId]) || 0;
            const cost = Math.round(cfg.baseEnhanceCost * Math.pow(1.35, curLevel));
            if ((Game.state.gold || 0) < cost) {
                if (i === 0) this.notify(`Cần ${cost.toLocaleString()}G để cường hóa!`, '#ef4444');
                break;
            }
            this.enhanceWeapon(weaponId);
        }
    }

    upgradeWeaponEffect(effectId) {
        const cfg = this.weaponEffectsConfig[effectId];
        if (!cfg) return;

        const curLevel = (Game.state.weaponEffectLevels && Game.state.weaponEffectLevels[effectId]) || 0;
        if (curLevel >= cfg.maxLevel) {
            this.notify(`Hiệu ứng [${cfg.name}] đã đạt cấp tối đa!`, '#94a3b8');
            return;
        }

        const cost = Math.round(cfg.baseCost * Math.pow(1.5, curLevel));
        if ((Game.state.gold || 0) < cost) {
            this.notify(`Cần ${cost.toLocaleString()}G để nâng cấp hiệu ứng!`, '#ef4444');
            return;
        }

        Game.state.gold -= cost;
        Game.state.weaponEffectLevels[effectId] = curLevel + 1;

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
        this.notify(`🔥 Thức tỉnh hiệu ứng [${cfg.name}] Cấp ${curLevel + 1}!`, '#f97316');
        this.recalculateMaxStats();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    }

    // ========================================================================
    // LOGIC 10 CỔ VẬT (RELICS) & KHO BALO (BACKPACK)
    // ========================================================================
    buyRelic(relicId) {
        const canonicalKey = this._resolveRelicKey(relicId);
        const cfg = this.relicsConfig[canonicalKey];
        if (!cfg) return;

        if (!Array.isArray(Game.state.ownedRelics)) Game.state.ownedRelics = [];
        if (!Array.isArray(Game.state.equippedRelics)) Game.state.equippedRelics = [];

        if (Game.state.ownedRelics.includes(canonicalKey)) {
            this.equipRelic(canonicalKey);
            return;
        }

        if ((Game.state.gold || 0) < cfg.price) {
            this.notify(`Không đủ Vàng! Cần ${cfg.price.toLocaleString()}G`, '#ef4444');
            return;
        }

        Game.state.gold -= cfg.price;
        Game.state.ownedRelics.push(canonicalKey);

        if (Game.state.equippedRelics.length < 4) {
            Game.state.equippedRelics.push(canonicalKey);
            this.notify(`🔮 Nhận & Trang bị Cổ Vật: ${cfg.name}!`, '#38bdf8');
        } else {
            this.notify(`🔮 Nhận Cổ Vật [${cfg.name}] (Đã cất vào Balo)!`, '#38bdf8');
        }

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
        this.recalculateMaxStats();
        this.updateShopButtons();
        if (typeof this.renderBackpackUI === 'function') this.renderBackpackUI();
        this.updateUI();
        this.saveGame();
    }

    buyOrToggleRelic(relicKey) {
        return this.buyRelic(relicKey);
    }

    equipRelic(relicId) {
        const canonicalKey = this._resolveRelicKey(relicId);
        if (!Array.isArray(Game.state.ownedRelics) || !Game.state.ownedRelics.includes(canonicalKey)) return;
        if (!Array.isArray(Game.state.equippedRelics)) Game.state.equippedRelics = [];

        if (Game.state.equippedRelics.includes(canonicalKey)) {
            this.unequipRelic(canonicalKey);
            return;
        }

        if (Game.state.equippedRelics.length >= 4) {
            this.notify('Đã trang bị tối đa 4 Cổ Vật! Hãy tháo bớt 1 món trong Balo.', '#f59e0b');
            return;
        }

        Game.state.equippedRelics.push(canonicalKey);
        this.notify(`Đã trang bị: ${this.relicsConfig[canonicalKey]?.name || canonicalKey}!`, '#4ade80');
        this.recalculateMaxStats();
        this.updateShopButtons();
        if (typeof this.renderBackpackUI === 'function') this.renderBackpackUI();
        this.updateUI();
        this.saveGame();
    }

    unequipRelic(relicId) {
        const canonicalKey = this._resolveRelicKey(relicId);
        if (!Array.isArray(Game.state.equippedRelics)) return;
        const idx = Game.state.equippedRelics.indexOf(canonicalKey);
        if (idx > -1) {
            Game.state.equippedRelics.splice(idx, 1);
            this.notify(`Đã cất Cổ Vật vào Balo: ${this.relicsConfig[canonicalKey]?.name || canonicalKey}`, '#94a3b8');
            this.recalculateMaxStats();
            this.updateShopButtons();
            if (typeof this.renderBackpackUI === 'function') this.renderBackpackUI();
            this.updateUI();
            this.saveGame();
        }
    }

    _grantRelicFree(relicId) {
        const canonicalKey = this._resolveRelicKey(relicId);
        if (!this.relicsConfig[canonicalKey]) return;
        if (!Array.isArray(Game.state.ownedRelics)) Game.state.ownedRelics = [];
        if (!Array.isArray(Game.state.equippedRelics)) Game.state.equippedRelics = [];
        if (!Game.state.ownedRelics.includes(canonicalKey)) Game.state.ownedRelics.push(canonicalKey);
        if (Game.state.equippedRelics.length < 4 && !Game.state.equippedRelics.includes(canonicalKey)) {
            Game.state.equippedRelics.push(canonicalKey);
        }
    }

    backpackEquipOrSwap(relicKey) {
        const canonicalKey = this._resolveRelicKey(relicKey);
        const state = Game.state;
        if (!Array.isArray(state.equippedRelics)) state.equippedRelics = [];

        if (state.equippedRelics.length < 4) {
            this.equipRelic(canonicalKey);
        } else {
            const removed = state.equippedRelics.shift();
            state.equippedRelics.push(canonicalKey);
            this.notify(`Đã đổi Cổ Vật [${this.relicsConfig[removed]?.name || removed}] lấy [${this.relicsConfig[canonicalKey]?.name || canonicalKey}]!`, '#38bdf8');
            this.recalculateMaxStats();
            this.updateShopButtons();
            if (typeof this.renderBackpackUI === 'function') this.renderBackpackUI();
            this.updateUI();
            this.saveGame();
        }
    }

    // ========================================================================
    // LOGIC PET LOOT (TINH LINH HỘ TRỢ & DRONE NHẶT ĐỒ) VÀ NÂNG CẤP CHỈ SỐ
    // ========================================================================
    buyPet() {
        if (Game.state.hasPet) {
            this.evolvePet();
            return;
        }

        const PET_COST = 1500;
        if ((Game.state.gold || 0) < PET_COST) {
            this.notify(`Cần ${PET_COST.toLocaleString()}G để triệu hồi Tinh Linh!`, '#ef4444');
            return;
        }

        Game.state.gold -= PET_COST;
        Game.state.hasPet = true;
        Game.state.petEvolutionLevel = 1;

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
        this.notify('🧚 Triệu hồi thành công Tinh Linh Thời Gian Bậc 1!', '#4ade80');
        this.recalculateMaxStats();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    }

    evolvePet() {
        if (!Game.state.hasPet) return;
        const curLvl = Game.state.petEvolutionLevel || 1;
        if (curLvl >= 5) {
            this.notify('Tinh Linh Thời Không đã đạt cấp Thần Thoại (Bậc 5)!', '#ffd740');
            return;
        }

        const cost = Math.round(1200 * Math.pow(1.6, curLvl));
        if ((Game.state.gold || 0) < cost) {
            this.notify(`Cần ${cost.toLocaleString()}G để tiến hóa Tinh Linh lên Bậc ${curLvl + 1}!`, '#ef4444');
            return;
        }

        Game.state.gold -= cost;
        Game.state.petEvolutionLevel = curLvl + 1;

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
        this.notify(`🌟 Tinh Linh tiến hóa thành công lên Bậc ${curLvl + 1}!`, '#ffd740');
        this.recalculateMaxStats();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    }

    buyLootCompanion() {
        if (!Game.state.hasPet) {
            this.buyPet();
        }
        while ((Game.state.petEvolutionLevel || 1) < 3 && (Game.state.gold || 0) >= 1000) {
            const before = Game.state.petEvolutionLevel || 1;
            this.evolvePet();
            if ((Game.state.petEvolutionLevel || 1) === before) break;
        }
        Game.state.lootCompanion = true;
        Game.state.petEvolved = true;
        this.notify('🤖 Đã kích hoạt Drone Nhặt Đồ Lượng Tử!', '#00f2fe');
        this.updateShopButtons();
        this.updateUI();
    }

    buyUpgrade(type) {
        const cfg = this.upgradesConfig[type];
        if (!cfg) return;

        if (type === 'heal') {
            if ((Game.state.gold || 0) < cfg.baseCost) {
                this.notify('Không đủ Vàng mua Bình Máu!', '#ef4444');
                return;
            }
            if (Game.player.hp >= Game.player.maxHp) {
                this.notify('Lượng máu đã đạt tối đa!', '#94a3b8');
                return;
            }
            Game.state.gold -= cfg.baseCost;
            Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + cfg.amount);
            if (Game.Audio && typeof Game.Audio.playShieldPulse === 'function') Game.Audio.playShieldPulse();
            this.notify(`❤️ Hồi phục +${cfg.amount} Máu!`, '#4ade80');
            Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 20, `+${cfg.amount} HP`, '#4ade80');
            this.updateUI();
            this.saveGame();
            return;
        }

        const curLvl = (Game.state.upgradeLevels && Game.state.upgradeLevels[type]) || 0;
        const cost = Math.round(cfg.baseCost * Math.pow(1.3, curLvl));

        if ((Game.state.gold || 0) < cost) {
            this.notify(`Cần ${cost.toLocaleString()}G để nâng cấp!`, '#ef4444');
            return;
        }

        Game.state.gold -= cost;
        Game.state.upgradeLevels[type] = curLvl + 1;

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
        this.notify(`⚡ Nâng cấp ${cfg.label}!`, '#4ade80');
        this.recalculateMaxStats();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    }

    upgradeStat(statType) {
        return this.buyUpgrade(statType);
    }

    usePotion() {
        if (Game.state.potionCooldown > 0) {
            this.notify(`Bình Máu đang hồi: ${Game.state.potionCooldown.toFixed(1)}s`, '#f87171');
            return;
        }
        if (Game.player.hp >= Game.player.maxHp) {
            this.notify('Máu đã đầy!', '#94a3b8');
            return;
        }

        const healAmount = Math.round(Game.player.maxHp * 0.40);
        Game.player.hp = Math.min(Game.player.maxHp, Game.player.hp + healAmount);
        Game.state.potionCooldown = 15.0;

        if (Game.Audio && typeof Game.Audio.playShieldPulse === 'function') Game.Audio.playShieldPulse();
        this.notify(`🧪 Đã dùng Bình Máu Lượng Tử (+${healAmount} HP)`, '#4ade80');
        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 30, `+${healAmount} HP`, '#4ade80');
        this.updateUI();
    }

    triggerChronoRewind() {
        return Game.ChronoRewind.activate();
    }

    addExp(amount) {
        if (typeof amount !== 'number' || amount <= 0) return;
        const state = Game.state;
        const charId = state.selectedCharacter || 'time_traveler';

        state.exp = (state.exp || 0) + amount;
        if (state.characterStats && state.characterStats[charId]) {
            state.characterStats[charId].exp = state.exp;
        }

        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 25, `+${Math.round(amount)} EXP`, '#a855f7');

        while (state.exp >= (state.maxExp || 100)) {
            state.exp -= state.maxExp;
            this.levelUp();
        }

        this.updateUI();
    }

    levelUp() {
        const state = Game.state;
        const charId = state.selectedCharacter || 'time_traveler';

        state.level = (state.level || 1) + 1;
        state.maxExp = Math.round((state.maxExp || 100) * 1.25);
        state.potentialPoints = (state.potentialPoints || 0) + 3;

        if (state.characterStats && state.characterStats[charId]) {
            state.characterStats[charId].level = state.level;
            state.characterStats[charId].maxExp = state.maxExp;
        }

        Game.player.hp = Game.player.maxHp;
        Game.player.shield = Game.player.maxShield;

        if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') {
            Game.Audio.playLevelUp();
        }

        this.notify(`🎉 THĂNG CẤP ${state.level}! Nhận 3 Điểm Tiềm Năng!`, '#ffd740');
        Game.FloatingTextPool.spawn(Game.player.x, Game.player.y - 40, `LEVEL UP! CẤP ${state.level}`, '#ffd740');

        if (state.level === 5) this.unlockTitle('Kẻ Xuyên Không Kiên Cường');
        if (state.level === 10) this.unlockTitle('Thống Soái Kỷ Nguyên');
        if (state.level === 20) this.unlockTitle('Chúa Tể Không Gian Thời Gian');

        this.recalculateMaxStats();
        this.updateUI();
        this.saveGame();
    }

    unlockTitle(titleName) {
        if (!Game.state.achievements) Game.state.achievements = [];
        if (!Game.state.achievements.includes(titleName)) {
            Game.state.achievements.push(titleName);
            Game.state.currentTitle = titleName;
            this.notify(`🏆 Nhận danh hiệu mới: [${titleName}]!`, '#ffd740');
            this.updateUI();
        }
    }

    togglePause() {
        Game.state.isPaused = !Game.state.isPaused;
        this.notify(Game.state.isPaused ? '⏸️ Đã tạm dừng trò chơi' : '▶️ Tiếp tục chiến đấu', '#38bdf8');
    }

    interact() {
        if (Game.World && typeof Game.World.interact === 'function') {
            const ok = Game.World.interact(Game.player);
            if (ok) {
                this.updateUI();
                this.saveGame();
            } else {
                this.notify('Không có mục tiêu tương tác nào ở gần!', '#94a3b8');
            }
        }
    }

    activateChronoFreeze() {
        if (Game.Combat && typeof Game.Combat.useSkill === 'function') {
            Game.Combat.useSkill(3, { manualAim: false });
        }
    }

    resetSaveData() {
        if (!confirm('Bạn có chắc muốn xóa dữ liệu phiên chơi hiện tại và bắt đầu lại?')) return;
        location.reload();
    }
}

// Khởi tạo instance Game.Systems kế thừa các phương thức đã gắn trước đó (nếu có)
Game.Systems = Object.assign(new GameSystems(), Game.Systems || {});

// ============================================================================
// KHỞI ĐỘNG HỆ THỐNG TOÀN CỤC KHI DOM SẴN SÀNG
// ============================================================================
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => Game.Systems.init());
    } else {
        Game.Systems.init();
    }
}