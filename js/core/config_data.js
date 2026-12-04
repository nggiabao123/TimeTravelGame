/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER ACTION RPG)
 * FILE: js/core/config_data.js - CẤU HÌNH HỆ THỐNG, NHÂN VẬT, VŨ KHÍ, RELIC & BẢNG MÀU
 * ============================================================================
 */

window.Game = window.Game || {};

(function () {
    'use strict';

    // -------------------------------------------------------------------------
    // 1. HẰNG SỐ CẤU HÌNH ENGINE & HIỆU NĂNG (120Hz / DYNAMIC DPR)
    // -------------------------------------------------------------------------
    const ENGINE_CONFIG = {
        DEFAULT_SPAWN_X: 1920,
        DEFAULT_SPAWN_Y: 1920,
        MAX_DPR: 1.5,
        LOW_PERF_DPR: 1.0,
        MAX_DELTA_TIME: 0.05,
        LOW_FPS_THRESHOLD: 45,
        RECOVER_FPS_THRESHOLD: 55,
        LOW_FPS_TRIGGER_SECONDS: 3.0,
        MOBILE_BREAKPOINT_W: 900,
        MOBILE_BREAKPOINT_H: 550,
        MOBILE_CAMERA_ZOOM: 0.68,
        DESKTOP_CAMERA_ZOOM: 1.0,
        AUTO_SAVE_INTERVAL: 5.0,
        COMBAT_TIMEOUT: 4.0,
        COMBAT_DETECT_RADIUS: 360,
        BOSS_HUD_RADIUS: 900,
        QUANTUM_SNAPSHOT_INTERVAL: 0.1,
        QUANTUM_MAX_SNAPSHOTS: 50,
        DPS_HISTORY_SECONDS: 30,
        MODAL_IDS: [
            'shop-modal',
            'giftcode-modal',
            'character-select-modal',
            'settings-modal',
            'backpack-modal'
        ]
    };

    // -------------------------------------------------------------------------
    // 2. BẢNG MÀU CHUẨN GIAO DIỆN, KỶ NGUYÊN & HIỆU ỨNG (COLOR PALETTE)
    // -------------------------------------------------------------------------
    const COLOR_PALETTE = {
        // Nền tối & Khung HUD
        bgVoid: '#050811',
        bgPanel: '#0f172a',
        bgSubPanel: '#090d18',
        borderSlate: '#334155',
        borderCyan: '#00f2fe',
        borderTeal: '#00e5ff',
        textPrimary: '#e2e8f0',
        textMuted: '#94a3b8',
        textDim: '#64748b',
        textWhite: '#ffffff',

        // Màu Kỷ Nguyên (Timelines)
        timelinePast: '#f59e0b',
        timelinePresent: '#10b981',
        timelineFuture: '#00f2fe',
        timelineVoid: '#a855f7',

        // Trạng thái Chiến đấu, Sát thương & Hồi phục
        hpHeal: '#22c55e',
        hpMatch: '#4ade80',
        shieldCyan: '#38bdf8',
        shieldGold: '#fbbf24',
        goldYellow: '#fde047',
        critCrimson: '#ff0844',
        dangerRed: '#ef4444',
        bossPhase1: '#ec4899',
        bossPhase2: '#f97316',
        bossPhase3: '#dc2626',
        miniBossPurple: '#9333ea',
        ascendedMagenta: '#e879f9'
    };

    // -------------------------------------------------------------------------
    // 3. THÔNG SỐ GỐC 3 NHÂN VẬT (CHARACTERS CONFIG)
    // -------------------------------------------------------------------------
    const CHARACTERS_CONFIG = {
        time_traveler: {
            id: 'time_traveler',
            name: 'Kẻ Du Hành Thời Không',
            spriteColor: '#2563eb',
            accentColor: '#38bdf8',
            radius: 20,
            baseHp: 100,
            baseShield: 50,
            baseSpeed: 240,
            hpRegen: 2.5,
            shieldRegenRate: 0.05,
            ccResistance: 0.1,
            skills: ['chrono_dash', 'temporal_storm', 'time_freeze']
        },
        shadow_assassin: {
            id: 'shadow_assassin',
            name: 'Sát Thủ Bóng Đêm',
            spriteColor: '#6d28d9',
            accentColor: '#f43f5e',
            radius: 18,
            baseHp: 85,
            baseShield: 40,
            baseSpeed: 285,
            hpRegen: 1.8,
            shieldRegenRate: 0.06,
            ccResistance: 0.15,
            skills: ['shadow_step', 'phantom_shuriken', 'crimson_overdrive']
        },
        iron_juggernaut: {
            id: 'iron_juggernaut',
            name: 'Chiến Giáp Thiết Vệ',
            spriteColor: '#b45309',
            accentColor: '#f59e0b',
            radius: 23,
            baseHp: 150,
            baseShield: 90,
            baseSpeed: 205,
            hpRegen: 3.5,
            shieldRegenRate: 0.08,
            ccResistance: 0.35,
            skills: ['seismic_slam', 'abyss_fortress', 'titan_charge']
        }
    };

    // -------------------------------------------------------------------------
    // 4. THÔNG SỐ GỐC 5 VŨ KHÍ (WEAPONS CONFIG)
    // -------------------------------------------------------------------------
    const WEAPONS_CONFIG = {
        iron_sword: {
            id: 'iron_sword',
            name: 'Kiếm Sắt Cổ Điển',
            type: 'MELEE',
            baseDamage: 42,
            range: 145,
            cooldown: 0.38,
            color: '#e2e8f0',
            accentColor: '#475569'
        },
        cyber_sword: {
            id: 'cyber_sword',
            name: 'Lưỡi Kiếm Lượng Tử',
            type: 'MELEE',
            baseDamage: 64,
            range: 165,
            cooldown: 0.32,
            color: '#38bdf8',
            accentColor: '#00f2fe'
        },
        laser_gun: {
            id: 'laser_gun',
            name: 'Súng Xung Laser',
            type: 'RANGED',
            baseDamage: 88,
            range: 410,
            cooldown: 0.24,
            maxHeat: 100,
            overheatThreshold: 70,
            color: '#00f2fe',
            accentColor: '#ef4444'
        },
        void_scythe: {
            id: 'void_scythe',
            name: 'Lưỡi Hái Hư Không',
            type: 'MELEE',
            baseDamage: 112,
            range: 185,
            cooldown: 0.48,
            color: '#a855f7',
            accentColor: '#e879f9'
        },
        chrono_cannon: {
            id: 'chrono_cannon',
            name: 'Đại Bác Thời Không',
            type: 'RANGED',
            baseDamage: 185,
            range: 430,
            aoeRadius: 92,
            cooldown: 0.65,
            color: '#38bdf8',
            accentColor: '#fbbf24'
        }
    };

    // -------------------------------------------------------------------------
    // 5. THÔNG SỐ GỐC 10 CỔ VẬT (RELICS CONFIG)
    // -------------------------------------------------------------------------
    const RELICS_CONFIG = {
        relic_magnet: {
            id: 'relic_magnet',
            name: 'Nam Châm Hư Không',
            pickupRadius: 450,
            description: 'Hút toàn bộ Vàng và Mảnh Thời Gian trong bán kính 450px.'
        },
        relic_greed: {
            id: 'relic_greed',
            name: 'Đồng Xu Tham Lam',
            doubleDropChance: 0.25,
            description: '25% cơ hội nhân đôi lượng Vàng và EXP nhận được.'
        },
        relic_aero_boots: {
            id: 'relic_aero_boots',
            name: 'Giày Lướt Phản Lực',
            speedBonus: 0.25,
            trailDuration: 2.5,
            slowAmount: 0.30,
            slowDuration: 1.5,
            description: '+25% tốc độ chạy, để lại vệt lửa 2.5s thiêu đốt và làm chậm quái 30%.'
        },
        relic_regen_ring: {
            id: 'relic_regen_ring',
            name: 'Nhẫn Hồi Phục Sinh Mệnh',
            hpRegenPercentPerSec: 0.02,
            description: 'Hồi phục 2% Máu tối đa mỗi giây ngay cả trong giao tranh.'
        },
        relic_frost_heart: {
            id: 'relic_frost_heart',
            name: 'Trái Tim Băng Giá',
            freezeDuration: 2.0,
            cooldown: 12.0,
            description: 'Đòn chí mạng đóng băng mục tiêu trong 2s (Hồi 12s).'
        },
        relic_last_stand: {
            id: 'relic_last_stand',
            name: 'Mặt Dây Chuyền Bất Khuất',
            hpThreshold: 0.25,
            shieldPercent: 0.50,
            duration: 5.0,
            cooldown: 60.0,
            description: 'Khi máu < 25%, tạo khiên ảo 50% HP trong 5s (Hồi 60s).'
        },
        relic_sniper_scope: {
            id: 'relic_sniper_scope',
            name: 'Ống Ngắm Lượng Tử',
            critBonus: 0.20,
            rangeBonus: 80,
            description: '+20% tỉ lệ chí mạng và tăng tầm bắn vũ khí tầm xa.'
        },
        relic_quantum_battery: {
            id: 'relic_quantum_battery',
            name: 'Pin Năng Lượng Lượng Tử',
            heatCoolBonus: 0.35,
            cdrBonus: 0.12,
            description: 'Tăng 35% tốc độ tản nhiệt vũ khí và giảm 12% hồi chiêu.'
        },
        relic_blood_claws: {
            id: 'relic_blood_claws',
            name: 'Vuốt Huyết Tế',
            lifestealPercent: 0.06,
            description: 'Hút 6% sát thương cận chiến thành Máu.'
        },
        relic_haste_matrix: {
            id: 'relic_haste_matrix',
            name: 'Ma Trận Gia Tốc',
            attackSpeedBonus: 0.20,
            description: 'Tăng 20% tốc độ đánh và tốc độ nạp đạn.'
        }
    };

    // -------------------------------------------------------------------------
    // 6. TRẠNG THÁI DÙNG CHUNG GIỮA CÁC MODULE CORE (SHARED RUNTIME & RELIC STATE)
    // -------------------------------------------------------------------------
    const RUNTIME_STATE = {
        canvas: null,
        ctx: null,
        lastTime: 0,
        animFrameId: null,
        cameraInitialized: false,
        lastSyncedCharId: null,

        lastRecordedHp: 100,
        lastRecordedShield: 50,
        shieldBreakNovaCd: 0,
        stationaryOutCombatTimer: 0,
        regenParticleTimer: 0,
        autoSaveTimer: 0,

        combatTimer: 0,
        isPlayerInCombat: false,
        currentZoneLabel: null,

        frameCount: 0,
        fpsTimer: 0,
        currentFps: 60,
        lowFpsTimeCounter: 0,
        currentDpr: 1.0,
        isLowPerformanceMode: false
    };

    const AERO_BOOTS_FIRE_TRAIL = [];

    const LAST_STAND_STATE = {
        cooldown: 0,
        activeDuration: 0,
        shieldAmount: 0,
        maxShieldAmount: 0
    };

    const QUANTUM_REVIVE_STATE = {
        usedInCurrentMatch: false,
        historyBuffer: [],
        snapshotTimer: 0,
        isRewinding: false,
        rewindVfxTimer: 0
    };

    const PET_STATE = {
        x: 1920,
        y: 1920,
        vx: 0,
        vy: 0,
        phase: 0,
        fireTimer: 0,
        healTimer: 6.0,
        quantumShieldTimer: 10.0,
        trail: [],
        mode: 'ORBIT', // 'ORBIT' | 'FETCHING' | 'RETURN'
        targetLoot: null,
        carriedLoot: null,
        fetchSpeed: 460
    };

    const WEAPON_ANIM = {
        recoilX: 0,
        recoilAngle: 0,
        lastAttackState: false
    };

    const COMBAT_RECAP_DATA = {
        totalDamageDealt: 0,
        totalDamageTaken: 0,
        damageMitigated: 0,
        projectilesReflected: 0,
        dpsBuckets: [],
        currentSecondDamage: 0,
        secondTimer: 0,
        matchDuration: 0,
        isOpen: false
    };

    // Gán toàn cục lên window.Game để tương thích 100% với main.js và các module khác
    window.Game.Config = ENGINE_CONFIG;
    window.Game.ColorPalette = COLOR_PALETTE;
    window.Game.charactersConfig = window.Game.charactersConfig || CHARACTERS_CONFIG;
    window.Game.weaponsConfig = window.Game.weaponsConfig || WEAPONS_CONFIG;
    window.Game.relicsConfig = window.Game.relicsConfig || RELICS_CONFIG;

    window.Game.Runtime = RUNTIME_STATE;
    window.Game.CoreData = {
        aeroBootsFireTrail: AERO_BOOTS_FIRE_TRAIL,
        lastStandState: LAST_STAND_STATE,
        quantumReviveState: QUANTUM_REVIVE_STATE,
        petState: PET_STATE,
        weaponAnim: WEAPON_ANIM,
        combatRecapData: COMBAT_RECAP_DATA
    };

})();