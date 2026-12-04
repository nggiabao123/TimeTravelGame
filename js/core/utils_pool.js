/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER ACTION RPG)
 * FILE: js/core/utils_pool.js - TIỆN ÍCH TOÁN HỌC, DPR, FIXED OBJECT POOLING & HELPER
 * ============================================================================
 */

window.Game = window.Game || {};

(function () {
    'use strict';

    // -------------------------------------------------------------------------
    // 1. HỆ THỐNG FIXED OBJECT POOLING (CHỐNG GC STUTTER CHO HẠT, ĐẠN, CHỮ SÁT THƯƠNG)
    // -------------------------------------------------------------------------
    class FixedObjectPool {
        constructor(factoryFn, resetFn, capacity) {
            this.capacity = Math.max(1, capacity || 128);
            this.factoryFn = factoryFn;
            this.resetFn = resetFn;
            this.pool = new Array(this.capacity);
            this.activeCount = 0;

            for (let i = 0; i < this.capacity; i++) {
                const obj = this.factoryFn();
                obj._poolActive = false;
                obj._poolIndex = i;
                this.pool[i] = obj;
            }
        }

        acquire() {
            for (let i = 0; i < this.capacity; i++) {
                const obj = this.pool[i];
                if (!obj._poolActive) {
                    obj._poolActive = true;
                    this.activeCount++;
                    return obj;
                }
            }
            // Nếu đầy pool, tái sử dụng phần tử đầu tiên (ring-buffer fallback) để không cấp phát bộ nhớ mới
            const fallback = this.pool[0];
            if (this.resetFn) this.resetFn(fallback);
            fallback._poolActive = true;
            return fallback;
        }

        release(obj) {
            if (!obj || !obj._poolActive) return;
            obj._poolActive = false;
            if (this.resetFn) this.resetFn(obj);
            this.activeCount = Math.max(0, this.activeCount - 1);
        }

        releaseAll() {
            for (let i = 0; i < this.capacity; i++) {
                const obj = this.pool[i];
                if (obj._poolActive) {
                    obj._poolActive = false;
                    if (this.resetFn) this.resetFn(obj);
                }
            }
            this.activeCount = 0;
        }

        forEachActive(callback) {
            for (let i = 0; i < this.capacity; i++) {
                const obj = this.pool[i];
                if (obj._poolActive) {
                    callback(obj, i);
                }
            }
        }
    }

    // Khởi tạo sẵn 3 Fixed Object Pools chuẩn (Hạt VFX, Đạn/Vật thể bay, Chữ sát thương)
    const particlePool = new FixedObjectPool(
        function () {
            return { x: 0, y: 0, vx: 0, vy: 0, size: 3, color: '#ffffff', life: 0, maxLife: 0.4, alpha: 1 };
        },
        function (p) {
            p.life = 0;
            p.vx = 0;
            p.vy = 0;
            p.alpha = 1;
        },
        240
    );

    const projectilePool = new FixedObjectPool(
        function () {
            return {
                x: 0, y: 0, vx: 0, vy: 0, radius: 6, damage: 0,
                owner: 'PLAYER', color: '#00f2fe', life: 0, maxLife: 2.0,
                pierce: 0, isCrit: false
            };
        },
        function (b) {
            b.life = 0;
            b.damage = 0;
            b.pierce = 0;
            b.isCrit = false;
        },
        160
    );

    const damageTextPool = new FixedObjectPool(
        function () {
            return { x: 0, y: 0, vy: -42, text: '', color: '#ffffff', life: 0, maxLife: 0.85, scale: 1.0 };
        },
        function (t) {
            t.life = 0;
            t.text = '';
            t.scale = 1.0;
        },
        80
    );

    // -------------------------------------------------------------------------
    // 2. HÀM TIỆN ÍCH HỆ THỐNG, TỐI ƯU DPR & AN TOÀN DỮ LIỆU
    // -------------------------------------------------------------------------

    function hasRelic(relicKey) {
        if (!relicKey) return false;

        // Ưu tiên 1: Kiểm tra trực tiếp từ Game.Systems nếu đã sẵn sàng
        if (window.Game && window.Game.Systems && typeof window.Game.Systems.hasEquippedRelic === 'function') {
            return window.Game.Systems.hasEquippedRelic(relicKey);
        }

        // Ưu tiên 2: Fallback an toàn duyệt mảng Game.state.equippedRelics
        if (!window.Game || !window.Game.state || !Array.isArray(window.Game.state.equippedRelics)) {
            return false;
        }

        const equipped = window.Game.state.equippedRelics;
        const resolveFn = (window.Game.Systems && typeof window.Game.Systems._resolveRelicKey === 'function')
            ? window.Game.Systems._resolveRelicKey.bind(window.Game.Systems)
            : null;

        const targetCanonical = resolveFn ? resolveFn(relicKey) : relicKey;

        for (let i = 0; i < equipped.length; i++) {
            const item = equipped[i];
            if (!item) continue;
            if (item === relicKey || item === targetCanonical) return true;
            if (resolveFn && resolveFn(item) === targetCanonical) return true;
        }

        return false;
    }

    function calculateTargetDpr() {
        const rt = window.Game.Runtime;
        const cfg = window.Game.Config;
        const isLowSettingActive = !!(
            Game.state?.lowGraphicsMode ||
            Game.isLowPerformanceMode ||
            (rt && rt.isLowPerformanceMode)
        );
        if (isLowSettingActive) {
            return cfg ? cfg.LOW_PERF_DPR : 1.0;
        }
        // Khóa trần 1.5 trên màn hình độ phân giải siêu cao (2K/3K/4K) để đảm bảo 90Hz/120Hz ổn định
        const maxDpr = cfg ? cfg.MAX_DPR : 1.5;
        return Math.min(window.devicePixelRatio || 1, maxDpr);
    }

    function ensureRuntimePlayerAndCameraSafety() {
        const rt = window.Game.Runtime;
        window.Game.state = window.Game.state || {};
        window.Game.player = window.Game.player || {};
        window.Game.camera = window.Game.camera || { x: 0, y: 0, width: 800, height: 600, zoom: 1.0 };

        const player = Game.player;
        const state = Game.state;
        const charId = state.selectedCharacter || player.characterId || 'time_traveler';
        const cfg = (Game.charactersConfig && Game.charactersConfig[charId]) || {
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
            skills: []
        };

        if (typeof player.x !== 'number' || isNaN(player.x)) player.x = 1920;
        if (typeof player.y !== 'number' || isNaN(player.y)) player.y = 1920;
        if (typeof player.vx !== 'number' || isNaN(player.vx)) player.vx = 0;
        if (typeof player.vy !== 'number' || isNaN(player.vy)) player.vy = 0;
        if (typeof player.angle !== 'number' || isNaN(player.angle)) player.angle = 0;

        if (rt && rt.lastSyncedCharId !== charId) {
            rt.lastSyncedCharId = charId;
            player.characterId = charId;
            player.radius = cfg.radius || 20;
            player.hpRegen = cfg.hpRegen ?? 2.5;
            player.shieldRegenRate = cfg.shieldRegenRate ?? 0.05;
            player.ccResistance = cfg.ccResistance ?? 0.0;

            if (Game.Systems && typeof Game.Systems.applyCharacterStats === 'function') {
                Game.Systems.applyCharacterStats(charId);
            }
            rt.lastRecordedHp = player.hp;
            rt.lastRecordedShield = player.shield;
        }

        // Đồng bộ tham chiếu hai chiều liên tục
        Game.state.player = player;
    }

    function isGamePausedOrModalOpen() {
        const recapData = window.Game.CoreData && window.Game.CoreData.combatRecapData;
        if (Game.state && Game.state.isPaused === true) return true;
        if (recapData && recapData.isOpen) return true;

        const modalIds = (window.Game.Config && window.Game.Config.MODAL_IDS) || [
            'shop-modal',
            'giftcode-modal',
            'character-select-modal',
            'settings-modal',
            'backpack-modal'
        ];

        for (let i = 0; i < modalIds.length; i++) {
            const m = document.getElementById(modalIds[i]);
            if (m && !m.classList.contains('hidden')) return true;
        }
        return false;
    }

    function resizeCanvas() {
        const rt = window.Game.Runtime;
        const canvas = rt ? rt.canvas : document.getElementById('gameCanvas');
        if (!canvas) return;

        const targetDpr = calculateTargetDpr();
        if (rt) rt.currentDpr = targetDpr;

        const displayWidth = window.innerWidth;
        const displayHeight = window.innerHeight;

        const internalWidth = Math.floor(displayWidth * targetDpr);
        const internalHeight = Math.floor(displayHeight * targetDpr);

        if (canvas.width !== internalWidth || canvas.height !== internalHeight) {
            canvas.width = internalWidth;
            canvas.height = internalHeight;
            canvas.style.width = displayWidth + 'px';
            canvas.style.height = displayHeight + 'px';
        }

        const isMobile = displayWidth <= 900 || displayHeight <= 550;
        Game.camera.zoom = isMobile ? 0.68 : 1.0;
        Game.camera.width = displayWidth / Game.camera.zoom;
        Game.camera.height = displayHeight / Game.camera.zoom;

        if (Game.Controls && typeof Game.Controls.onResize === 'function') {
            Game.Controls.onResize(displayWidth, displayHeight);
        }
    }

    function lerpAngle(current, target, t) {
        let diff = target - current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        return current + diff * Math.min(1, t);
    }

    function canPlayerMoveTo(targetX, targetY) {
        if (!Game.World || typeof Game.World.canMoveTo !== 'function') return true;
        return Game.World.canMoveTo(targetX, targetY, Game.player.radius || 20);
    }

    function isInsideCamera(x, y, radius, camera) {
        return (
            x + radius >= camera.x &&
            x - radius <= camera.x + camera.width &&
            y + radius >= camera.y &&
            y - radius <= camera.y + camera.height
        );
    }

    function spawnCulledParticles(x, y, color, count, speed) {
        if (!Game.Combat || typeof Game.Combat._spawnParticles !== 'function') return;
        const rt = window.Game.Runtime;
        const cullFactor = (rt && rt.isLowPerformanceMode) ? 0.25 : 1.0;
        const adjustedCount = Math.max(1, Math.floor(count * cullFactor));
        Game.Combat._spawnParticles(x, y, color, adjustedCount, speed);
    }

    function handleRecapClick(screenX, screenY) {
        const recapData = window.Game.CoreData && window.Game.CoreData.combatRecapData;
        if (!recapData) return false;

        const btnX = 14;
        const btnY = 56;
        const btnW = 92;
        const btnH = 26;

        // Bấm nút Mở Recap
        if (screenX >= btnX && screenX <= btnX + btnW && screenY >= btnY && screenY <= btnY + btnH) {
            recapData.isOpen = !recapData.isOpen;
            return true;
        }

        // Bấm nút Đóng trong Modal
        if (recapData.isOpen) {
            const width = window.innerWidth;
            const height = window.innerHeight;
            const modalW = Math.min(540, width * 0.90);
            const modalH = Math.min(380, height * 0.82);
            const mx = width * 0.5 - modalW * 0.5;
            const my = height * 0.5 - modalH * 0.5;

            const closeX = mx + modalW - 36;
            const closeY = my + 12;
            if (screenX >= closeX && screenX <= closeX + 24 && screenY >= closeY && screenY <= closeY + 24) {
                recapData.isOpen = false;
                return true;
            }
        }
        return false;
    }

    // Xuất toàn bộ lớp Pooling và hàm Helper ra phạm vi toàn cục (window.Game & window)
    window.Game.FixedObjectPool = FixedObjectPool;
    window.Game.Pools = {
        particles: particlePool,
        projectiles: projectilePool,
        damageTexts: damageTextPool
    };

    window.Game.Utils = {
        hasRelic: hasRelic,
        calculateTargetDpr: calculateTargetDpr,
        ensureRuntimePlayerAndCameraSafety: ensureRuntimePlayerAndCameraSafety,
        isGamePausedOrModalOpen: isGamePausedOrModalOpen,
        resizeCanvas: resizeCanvas,
        lerpAngle: lerpAngle,
        canPlayerMoveTo: canPlayerMoveTo,
        isInsideCamera: isInsideCamera,
        spawnCulledParticles: spawnCulledParticles,
        handleRecapClick: handleRecapClick
    };

    // Alias trực tiếp trên window để mọi script đều gọi được y như cũ
    window.hasRelic = hasRelic;
    window.calculateTargetDpr = calculateTargetDpr;
    window.ensureRuntimePlayerAndCameraSafety = ensureRuntimePlayerAndCameraSafety;
    window.isGamePausedOrModalOpen = isGamePausedOrModalOpen;
    window.resizeCanvas = resizeCanvas;
    window.lerpAngle = lerpAngle;
    window.canPlayerMoveTo = canPlayerMoveTo;
    window.isInsideCamera = isInsideCamera;
    window.spawnCulledParticles = spawnCulledParticles;
    window.handleRecapClick = handleRecapClick;

})();