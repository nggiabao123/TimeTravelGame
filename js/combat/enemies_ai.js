/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/combat/enemies_ai.js - QUẢN LÝ QUÁI THƯỜNG, AI DI CHUYỂN & RENDER
 * CHUẨN HIỆU NĂNG: 60 - 120 FPS CANVAS TRÊN THIẾT BỊ DI ĐỘNG
 * ============================================================================
 */

window.Game = window.Game || {};

window.Game.Enemies = {
    list: [],
    projectiles: [],
    lootDrops: [],
    telegraphs: [],
    healWaves: [],
    healLinks: [],
    shieldDeflections: [],
    evadeAfterimages: [],
    queuedWaveRings: [],
    corpseExplosions: [],

    // Trạng thái khống chế & bùa lợi người chơi
    playerSlowTimer: 0,
    _appliedPlayerSlow: 0,
    playerOverdriveTimer: 0,
    frostHeartCooldown: 0,
    lastStandCooldown: 0,

    /**
     * TRUY XUẤT CỔ VẬT TRANG BỊ CHUẨN HÓA VỚI SYSTEMS
     */
    _hasRelic: function (relicKey) {
        if (window.Game.Systems && typeof window.Game.Systems.hasEquippedRelic === 'function') {
            return window.Game.Systems.hasEquippedRelic(relicKey);
        }
        const state = window.Game.state;
        if (state && Array.isArray(state.equippedRelics)) {
            const canonical = relicKey.startsWith('relic_') ? relicKey : `relic_${relicKey}`;
            const shortKey = relicKey.replace('relic_', '');
            return state.equippedRelics.includes(canonical) || state.equippedRelics.includes(shortKey);
        }
        return false;
    },

    /**
     * KHỞI TẠO DANH SÁCH THỰC THỂ QUÁI CHO CẢ 3 KỶ NGUYÊN & GỌI INIT BOSS
     */
    init: function () {
        this.list = [];
        this.projectiles = [];
        this.lootDrops = [];
        this.telegraphs = [];
        this.healWaves = [];
        this.healLinks = [];
        this.shieldDeflections = [];
        this.evadeAfterimages = [];
        this.queuedWaveRings = [];
        this.corpseExplosions = [];

        this.playerSlowTimer = 0;
        this._appliedPlayerSlow = 0;
        this.playerOverdriveTimer = 0;
        this.frostHeartCooldown = 0;
        this.lastStandCooldown = 0;

        if (window.Game.state) {
            if (typeof window.Game.state.loopLevel !== 'number') window.Game.state.loopLevel = 1;
            if (typeof window.Game.state.timeShards !== 'number') window.Game.state.timeShards = 0;
            if (!window.Game.state.weaponLevels) window.Game.state.weaponLevels = {};
        }

        const spawnCoords = [
            { x: 1050, y: 1850 }, { x: 1380, y: 1820 }, { x: 2480, y: 1850 }, { x: 2820, y: 1920 },
            { x: 1120, y: 2320 }, { x: 1520, y: 2450 }, { x: 2320, y: 2420 }, { x: 2780, y: 2360 },
            { x: 1250, y: 2880 }, { x: 1750, y: 2950 }, { x: 2180, y: 2920 }, { x: 2680, y: 2860 }
        ];

        // 1. KỶ NGUYÊN QUÁ KHỨ (PAST) - 12 Quái (Golem Đỡ Đòn, Shaman Trị Liệu, Goblin)
        for (let i = 0; i < 12; i++) {
            const pt = this._findSafePosition(spawnCoords[i].x, spawnCoords[i].y);
            let subType = 'goblin';
            let role = 'melee';
            let name = 'Goblin Rừng Già';
            let baseHp = 140;
            let baseSpeed = 135;
            let baseRadius = 18;
            let baseDamage = 16;
            let baseGold = 35;
            let baseExp = 25;

            if (i % 3 === 0) {
                subType = 'golem';
                role = 'tanker';
                name = 'Golem Đá Bọc Giáp';
                baseHp = 320;
                baseSpeed = 85;
                baseRadius = 26;
                baseDamage = 26;
                baseGold = 55;
                baseExp = 38;
            } else if (i % 3 === 2) {
                subType = 'shaman';
                role = 'kiter';
                name = 'Pháp Sư Cổ Đại';
                baseHp = 85;
                baseSpeed = 128;
                baseRadius = 18;
                baseDamage = 20;
                baseGold = 50;
                baseExp = 34;
            }

            const enemy = {
                id: `past_${i}`,
                timeline: 'PAST',
                type: 'ancient',
                subType: subType,
                role: role,
                baseName: name,
                name: name,
                isBoss: false,
                isMiniBoss: false,
                isElite: false,
                isTanker: role === 'tanker',
                isKiter: role === 'kiter',
                x: pt.x,
                y: pt.y,
                spawnX: pt.x,
                spawnY: pt.y,
                baseHp: baseHp,
                hp: baseHp,
                maxHp: baseHp,
                baseSpeed: baseSpeed,
                speed: baseSpeed,
                baseRadius: baseRadius,
                radius: baseRadius,
                baseDamage: baseDamage,
                damage: baseDamage,
                baseGoldReward: baseGold,
                goldReward: baseGold,
                baseExpReward: baseExp,
                expReward: baseExp,
                attackCd: 0,
                shootCd: 1.1 + (i % 3) * 0.4,
                healCd: 3.0,
                groundSlamCd: 0,
                strafeDir: i % 2 === 0 ? 1 : -1,
                strafeTimer: 1.5 + Math.random(),
                evadeCd: 0,
                evadeTimer: 0,
                evadeVx: 0,
                evadeVy: 0,
                afterimageTick: 0,
                freezeTimer: 0,
                burnTimer: 0,
                burnDps: 0,
                burnTickTimer: 0,
                hitFlash: 0,
                lastHitTime: 0,
                dead: false,
                respawnTimer: 0,
                patrolAngle: (i * Math.PI) / 6,
                facingAngle: 0
            };

            this._applyEliteRoll(enemy);
            this.list.push(enemy);
        }

        // 2. KỶ NGUYÊN HIỆN TẠI (PRESENT) - 12 Quái Đột Biến (Cuồng nộ & Tự bạo < 32% HP)
        for (let i = 0; i < 12; i++) {
            const offsetPt = spawnCoords[(i + 4) % 12];
            const pt = this._findSafePosition(offsetPt.x + 80, offsetPt.y - 70);
            const enemy = {
                id: `present_${i}`,
                timeline: 'PRESENT',
                type: 'mutant',
                subType: 'mutant',
                role: 'melee',
                baseName: 'Quái Đột Biến',
                name: 'Quái Đột Biến',
                isBoss: false,
                isMiniBoss: false,
                isElite: false,
                isTanker: false,
                isKiter: false,
                x: pt.x,
                y: pt.y,
                spawnX: pt.x,
                spawnY: pt.y,
                baseHp: 175,
                hp: 175,
                maxHp: 175,
                baseSpeed: 180,
                speed: 180,
                baseRadius: 19,
                radius: 19,
                baseDamage: 22,
                damage: 22,
                baseGoldReward: 45,
                goldReward: 45,
                baseExpReward: 30,
                expReward: 30,
                attackCd: 0,
                shootCd: 0,
                evadeCd: 0,
                evadeTimer: 0,
                evadeVx: 0,
                evadeVy: 0,
                afterimageTick: 0,
                freezeTimer: 0,
                burnTimer: 0,
                burnDps: 0,
                burnTickTimer: 0,
                hitFlash: 0,
                lastHitTime: 0,
                dead: false,
                respawnTimer: 0,
                patrolAngle: (i * Math.PI) / 6,
                facingAngle: 0,
                kamikazeActive: false,
                kamikazeTimer: 0,
                kamikazeMaxTimer: 1.8
            };

            this._applyEliteRoll(enemy);
            this.list.push(enemy);
        }

        // 3. KỶ NGUYÊN TƯƠNG LAI (FUTURE) - 12 Robot (Khiên Lượng Tử Tanker & Bắn Tỉa Né Đạn Kiter)
        for (let i = 0; i < 12; i++) {
            const offsetPt = spawnCoords[(i + 8) % 12];
            const pt = this._findSafePosition(offsetPt.x - 70, offsetPt.y + 80);
            const isTanker = i % 3 === 0;
            const isKiter = !isTanker;

            let subType = isTanker ? 'shield_robot' : 'sniper_robot';
            let role = isTanker ? 'tanker' : 'kiter';
            let name = isTanker ? 'Robot Khiên Lượng Tử' : 'Robot Xạ Thủ Bắn Tỉa';
            let baseHp = isTanker ? 360 : 110;
            let baseSpeed = isTanker ? 92 : 140;
            let baseRadius = isTanker ? 25 : 18;
            let baseDamage = isTanker ? 24 : 26;
            let baseGold = isTanker ? 75 : 65;
            let baseExp = isTanker ? 45 : 38;

            const enemy = {
                id: `future_${i}`,
                timeline: 'FUTURE',
                type: 'robot',
                subType: subType,
                role: role,
                baseName: name,
                name: name,
                isBoss: false,
                isMiniBoss: false,
                isElite: false,
                isTanker: isTanker,
                isKiter: isKiter,
                x: pt.x,
                y: pt.y,
                spawnX: pt.x,
                spawnY: pt.y,
                baseHp: baseHp,
                hp: baseHp,
                maxHp: baseHp,
                baseSpeed: baseSpeed,
                speed: baseSpeed,
                baseRadius: baseRadius,
                radius: baseRadius,
                baseDamage: baseDamage,
                damage: baseDamage,
                baseGoldReward: baseGold,
                goldReward: baseGold,
                baseExpReward: baseExp,
                expReward: baseExp,
                attackCd: 0,
                shootCd: 0.9 + (i % 4) * 0.35,
                shieldActive: isTanker,
                shieldTimer: 0,
                shieldCd: 0,
                strafeDir: i % 2 === 0 ? 1 : -1,
                strafeTimer: 1.6 + Math.random(),
                evadeCd: 0,
                evadeTimer: 0,
                evadeVx: 0,
                evadeVy: 0,
                afterimageTick: 0,
                freezeTimer: 0,
                burnTimer: 0,
                burnDps: 0,
                burnTickTimer: 0,
                hitFlash: 0,
                lastHitTime: 0,
                dead: false,
                respawnTimer: 0,
                patrolAngle: (i * Math.PI) / 6,
                facingAngle: 0
            };

            this._applyEliteRoll(enemy);
            this.list.push(enemy);
        }

        // 4 & 5. Khởi tạo 3 Mini-Boss Kỷ Nguyên & Chúa Tể Thời Không (từ bosses.js)
        if (typeof this._initBosses === 'function') {
            this._initBosses();
        }
    },

    _applyEliteRoll: function (e) {
        if (e.isBoss) return;
        const loop = (window.Game.state && window.Game.state.loopLevel) || 1;
        const loopMult = Math.pow(1.75, Math.max(0, loop - 1));

        if (e.isMiniBoss) {
            if (typeof this._applyMiniBossRoll === 'function') {
                this._applyMiniBossRoll(e, loop, loopMult);
            }
            return;
        }

        const scaledHp = Math.round(e.baseHp * loopMult);
        const scaledDamage = Math.round(e.baseDamage * loopMult);
        const scaledGold = Math.round(e.baseGoldReward * loopMult);
        const scaledExp = Math.round(e.baseExpReward * Math.pow(1.25, Math.max(0, loop - 1)));

        const isElite = Math.random() < 0.35;
        e.isElite = isElite;

        if (isElite) {
            e.name = `[TINH ANH] ${e.baseName}`;
            e.radius = Math.round(e.baseRadius * 1.32);
            e.maxHp = Math.round(scaledHp * 3.2);
            e.hp = e.maxHp;
            e.damage = Math.round(scaledDamage * 1.9);
            e.speed = Math.round(e.baseSpeed * 1.2);
            e.goldReward = Math.round(scaledGold * 2.5);
            e.expReward = Math.round(scaledExp * 2.2);
        } else {
            e.name = e.baseName;
            e.radius = e.baseRadius;
            e.maxHp = scaledHp;
            e.hp = scaledHp;
            e.damage = scaledDamage;
            e.speed = e.baseSpeed;
            e.goldReward = scaledGold;
            e.expReward = scaledExp;
        }

        e.kamikazeActive = Boolean(e.isSummonedMinion);
        e.kamikazeTimer = e.isSummonedMinion ? 3.2 : 0;
        e.kamikazeMaxTimer = e.isSummonedMinion ? 3.2 : 1.8;
        if (e.isTanker) e.shieldActive = true;
        e.healCd = 3.0;
        e.groundSlamCd = 0;
        e.evadeCd = 0;
        e.evadeTimer = 0;
        e.freezeTimer = 0;
        e.burnTimer = 0;
    },

    _applyPlayerSlow: function (duration) {
        const player = window.Game.player;
        this.playerSlowTimer = Math.max(this.playerSlowTimer || 0, duration || 1.5);
        if (player && this._appliedPlayerSlow === 0 && typeof player.speed === 'number') {
            this._appliedPlayerSlow = Math.round(player.speed * 0.25);
            player.speed = Math.max(90, player.speed - this._appliedPlayerSlow);
        }
    },

    _clearPlayerSlow: function () {
        const player = window.Game.player;
        if (player && this._appliedPlayerSlow > 0 && typeof player.speed === 'number') {
            player.speed += this._appliedPlayerSlow;
        }
        this._appliedPlayerSlow = 0;
        this.playerSlowTimer = 0;
    },

    _applyPlayerOverdrive: function (duration) {
        const player = window.Game.player;
        const state = window.Game.state;
        const combat = window.Game.Combat;

        this.playerOverdriveTimer = Math.max(this.playerOverdriveTimer || 0, duration || 4.0);

        if (state) {
            state.rage = Math.min(state.maxRage || 100, (state.rage || 0) + 25);
            state.weaponHeat = 0;
            state.overdriveTimer = this.playerOverdriveTimer;
        }
        if (player) {
            player.overdriveTimer = this.playerOverdriveTimer;
        }
        if (combat) {
            if (typeof combat.weaponHeat === 'number') combat.weaponHeat = 0;
            combat.overdriveTimer = this.playerOverdriveTimer;
        }
    },

    _clearPlayerOverdrive: function () {
        this.playerOverdriveTimer = 0;
        if (window.Game.state) window.Game.state.overdriveTimer = 0;
        if (window.Game.player) window.Game.player.overdriveTimer = 0;
        if (window.Game.Combat) window.Game.Combat.overdriveTimer = 0;
    },

    healEnemiesAround: function (x, y, radius) {
        const healRadius = typeof radius === 'number' ? radius : 900;
        const hasCenter = typeof x === 'number' && typeof y === 'number';

        for (let i = this.list.length - 1; i >= 0; i--) {
            const e = this.list[i];
            if (!e) continue;
            if (e.isSummonedMinion) {
                this.list.splice(i, 1);
                continue;
            }
            if (e.dead) continue;

            if (!hasCenter || e.isBoss || e.isMiniBoss || Math.hypot(e.x - x, e.y - y) <= healRadius) {
                e.hp = e.maxHp;
                e.kamikazeActive = false;
                e.kamikazeTimer = 0;
                e.freezeTimer = 0;
                e.burnTimer = 0;
                if ((e.isBoss || e.isMiniBoss) && typeof this._resetBossStateOnHeal === 'function') {
                    this._resetBossStateOnHeal(e);
                }
            }
        }
    },

    onPlayerRespawn: function () {
        this.projectiles = [];
        this.telegraphs = [];
        this.healLinks = [];
        this.shieldDeflections = [];
        this.evadeAfterimages = [];
        this.queuedWaveRings = [];
        this.corpseExplosions = [];
        this._clearPlayerSlow();
        this._clearPlayerOverdrive();

        const player = window.Game.player;
        if (player && typeof player.x === 'number' && typeof player.y === 'number') {
            this.healEnemiesAround(player.x, player.y, 900);
        }
        this.healEnemiesAround(null, null, Infinity);

        if (typeof this._onPlayerRespawnBosses === 'function') {
            this._onPlayerRespawnBosses();
        }
    },

    _findSafePosition: function (x, y) {
        if (!window.Game.World || typeof window.Game.World.canMoveTo !== 'function') {
            return { x: x, y: y };
        }
        if (window.Game.World.canMoveTo(x, y)) {
            return { x: x, y: y };
        }
        for (let r = 40; r <= 240; r += 40) {
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
                const tx = x + Math.cos(a) * r;
                const ty = y + Math.sin(a) * r;
                if (ty > 1700 && window.Game.World.canMoveTo(tx, ty)) {
                    return { x: tx, y: ty };
                }
            }
        }
        return { x: x, y: y };
    },

    getActiveList: function () {
        const currentTimeline = (window.Game.state && window.Game.state.timeline) || 'PRESENT';
        const active = [];
        for (let i = 0; i < this.list.length; i++) {
            const e = this.list[i];
            if (!e.dead && e.hp > 0 && (e.isBoss || e.timeline === currentTimeline)) {
                active.push(e);
            }
        }
        return active;
    },

    /**
     * TƯƠNG TÁC VÙNG ĐẤT BỊ NGUYỀN (CURSED GROUNDS - IV.10)
     */
    _isPlayerInCursedGround: function () {
        if (window.Game.World && typeof window.Game.World.isPlayerInCursedGround === 'function') {
            return window.Game.World.isPlayerInCursedGround();
        }
        if (window.Game.state && typeof window.Game.state.inCursedGround === 'boolean') {
            return window.Game.state.inCursedGround;
        }
        const player = window.Game.player;
        if (player && typeof player.x === 'number' && typeof player.y === 'number') {
            return player.x >= 2300 && player.x <= 2900 && player.y >= 2300 && player.y <= 2900;
        }
        return false;
    },

    /**
     * GÂY SÁT THƯƠNG LÊN NGƯỜI CHƠI (TÍCH HỢP FROST HEART I.5 & LAST STAND I.6)
     */
    _applyDamageToPlayer: function (rawAmount, sourceEnemy) {
        const player = window.Game.player;
        const state = window.Game.state;
        if (!player || player.hp <= 0) return;

        if (state && (state.godMode === true || player.godMode === true)) {
            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 30, 'BẤT TỬ', '#38bdf8');
            }
            return;
        }

        const dmg = Math.max(1, Math.round(rawAmount));
        const maxHp = player.maxHp || 100;
        const isHeavyHit = dmg >= maxHp * 0.20;

        player.shieldCooldown = 8.0;

        let remainingDmg = dmg;
        let absorbedByShield = 0;

        if (typeof player.shield === 'number' && player.shield > 0) {
            if (player.shield >= remainingDmg) {
                absorbedByShield = remainingDmg;
                player.shield = Math.max(0, player.shield - remainingDmg);
                remainingDmg = 0;
            } else {
                absorbedByShield = player.shield;
                remainingDmg -= player.shield;
                player.shield = 0;
            }
        }
        player.shield = Math.max(0, player.shield || 0);

        if (remainingDmg > 0) {
            player.hp = Math.max(0, (player.hp || 0) - remainingDmg);
        }

        // 1. TRÁI TIM BĂNG GIÁ (FROST HEART - I.5)
        // Khi nhận đòn nặng (>= 20% maxHp) & trang bị relic_frost_heart: hồi 12s, đóng băng 360px trong 2.0s
        if (isHeavyHit && this._hasRelic('relic_frost_heart') && this.frostHeartCooldown <= 0) {
            this.frostHeartCooldown = 12.0;

            this.healWaves.push({
                x: player.x,
                y: player.y,
                radius: 20,
                maxRadius: 360,
                color: 'rgba(56, 189, 248, 0.95)',
                alpha: 1.0
            });

            const currentTimeline = (state && state.timeline) || 'PRESENT';
            for (let i = 0; i < this.list.length; i++) {
                const e = this.list[i];
                if (!e || e.dead || e.hp <= 0) continue;
                if (!e.isBoss && e.timeline !== currentTimeline) continue;

                if (Math.hypot(e.x - player.x, e.y - player.y) <= 360) {
                    e.freezeTimer = Math.max(e.freezeTimer || 0, 2.0);
                    if (e.isBoss) {
                        e.stunTimer = Math.max(e.stunTimer || 0, 1.0);
                    }
                }
            }

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 48, '❄️ TRÁI TIM BĂNG GIÁ: ĐÓNG BĂNG 2S!', '#38bdf8', true);
            }
        }

        // 2. MẶT DÂY CHUYỀN BẤT KHUẤT (LAST STAND PENDANT - I.6)
        // Khi máu < 25%, hồi 60s, tạo khiên ảo bằng 50% maxHp trong 5s
        if (player.hp > 0 && (player.hp / maxHp) < 0.25 && this._hasRelic('relic_last_stand') && this.lastStandCooldown <= 0) {
            this.lastStandCooldown = 60.0;
            const shieldGranted = Math.round(maxHp * 0.50);
            player.shield = Math.max(player.shield || 0, shieldGranted);
            player.lastStandShieldTimer = 5.0;

            this.healWaves.push({
                x: player.x,
                y: player.y,
                radius: 15,
                maxRadius: 180,
                color: 'rgba(234, 179, 8, 0.95)',
                alpha: 1.0
            });

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 56, `🛡️ BẤT KHUẤT! +${shieldGranted} KHIÊN ẢO (5s)!`, '#facc15', true);
            }
        }

        if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
            if (absorbedByShield > 0 && remainingDmg === 0) {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 28, `-${Math.round(absorbedByShield)} KHIÊN`, '#38bdf8');
            } else if (absorbedByShield > 0 && remainingDmg > 0) {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 28, `-${Math.round(remainingDmg)} HP (-${Math.round(absorbedByShield)} Khiên)`, '#ef4444');
            } else {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 28, `-${Math.round(remainingDmg)} HP`, '#ef4444');
            }
        }

        if (player.hp <= 0) {
            this.healEnemiesAround(player.x, player.y, 900);
        }
    },

    spawnSpecificLoot: function (x, y, type, count, value) {
        const cnt = typeof count === 'number' ? count : 1;
        const val = typeof value === 'number' ? value : 20;

        for (let i = 0; i < cnt; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 22 + Math.random() * 32;
            this.lootDrops.push({
                type: type || 'HP_ORB',
                value: val,
                x: x,
                y: y,
                vx: Math.cos(angle) * dist * 3.2,
                vy: Math.sin(angle) * dist * 3.2,
                z: 8,
                vz: 110 + Math.random() * 50,
                bounceCount: 0,
                life: 25.0,
                magnetized: false
            });
        }
    },

    _spawnLootDrops: function (enemy) {
        const loop = (window.Game.state && window.Game.state.loopLevel) || 1;
        const loopGoldMult = Math.pow(1.5, Math.max(0, loop - 1));
        const count = enemy.isBoss ? 10 : enemy.isMiniBoss ? 7 : enemy.isElite ? 4 : 2 + Math.floor(Math.random() * 3);

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 18 + Math.random() * 34;
            const roll = Math.random();

            let type = 'GOLD';
            let value = Math.round((12 + Math.floor(Math.random() * 28)) * loopGoldMult);
            if (enemy.isElite) value = Math.round(value * 1.4);
            if (enemy.isMiniBoss) value = Math.round((45 + Math.floor(Math.random() * 35)) * loopGoldMult);
            if (enemy.isBoss) value = Math.round((70 + Math.floor(Math.random() * 60)) * loopGoldMult);

            if (roll < 0.22) {
                type = 'HP_ORB';
                value = 20;
            } else if (roll < 0.52) {
                type = 'EXP_ORB';
                value = enemy.isMiniBoss ? 26 : 16;
            }

            this.lootDrops.push({
                type: type,
                value: value,
                x: enemy.x,
                y: enemy.y,
                vx: Math.cos(angle) * dist * 3.2,
                vy: Math.sin(angle) * dist * 3.2,
                z: 6,
                vz: 110 + Math.random() * 60,
                bounceCount: 0,
                life: 25.0,
                magnetized: false
            });
        }

        const shieldOrbChance = enemy.isBoss || enemy.isMiniBoss ? 1.0 : enemy.isElite ? 0.25 : 0.08;
        if (Math.random() < shieldOrbChance) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 24 + Math.random() * 36;
            this.lootDrops.push({
                type: 'SHIELD_ORB',
                value: enemy.isMiniBoss ? 35 : 25,
                x: enemy.x,
                y: enemy.y,
                vx: Math.cos(angle) * dist * 3.3,
                vy: Math.sin(angle) * dist * 3.3,
                z: 9,
                vz: 125 + Math.random() * 55,
                bounceCount: 0,
                life: 28.0,
                magnetized: false
            });
        }

        const overdriveOrbChance = enemy.isBoss || enemy.isMiniBoss ? 1.0 : 0.06;
        if (Math.random() < overdriveOrbChance) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 26 + Math.random() * 38;
            this.lootDrops.push({
                type: 'OVERDRIVE_ORB',
                value: 25,
                x: enemy.x,
                y: enemy.y,
                vx: Math.cos(angle) * dist * 3.4,
                vy: Math.sin(angle) * dist * 3.4,
                z: 10,
                vz: 130 + Math.random() * 60,
                bounceCount: 0,
                life: 30.0,
                magnetized: false
            });
        }

        let shardCount = enemy.isBoss ? (4 + Math.floor(Math.random() * 4)) :
                         enemy.isMiniBoss ? (2 + Math.floor(Math.random() * 2)) :
                         enemy.isElite ? (1 + (Math.random() < 0.4 ? 1 : 0)) :
                         (Math.random() < 0.14 ? 1 : 0);

        for (let s = 0; s < shardCount; s++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 24 + Math.random() * 42;
            this.lootDrops.push({
                type: 'SHARD',
                value: 1,
                x: enemy.x,
                y: enemy.y,
                vx: Math.cos(angle) * dist * 3.5,
                vy: Math.sin(angle) * dist * 3.5,
                z: 10,
                vz: 135 + Math.random() * 65,
                bounceCount: 0,
                life: 35.0,
                magnetized: false
            });
        }
    },

    /**
     * XỬ LÝ KHI QUÁI VẬT BỊ HẠ GỤC
     */
    _handleEnemyDeath: function (enemy) {
        enemy.dead = true;

        // Vùng Đất Bị Nguyền: Giảm 50% thời gian hồi sinh quái
        const inCursed = this._isPlayerInCursedGround();
        let baseRespawn = enemy.isBoss ? 20.0 : enemy.isMiniBoss ? 16.0 : 8.0;
        if (inCursed) baseRespawn *= 0.5;
        enemy.respawnTimer = baseRespawn;

        let goldEarned = enemy.goldReward || 50;
        let expEarned = enemy.expReward || 30;

        // Vùng Đất Bị Nguyền: +50% EXP khi diệt quái
        if (inCursed) {
            expEarned = Math.round(expEarned * 1.50);
        }

        // Ngọc Thu Hoạch (Greed Relic - I.2): 25% xác suất x2 Vàng & EXP
        let isGreedTriggered = false;
        if (this._hasRelic('relic_greed') && Math.random() < 0.25) {
            goldEarned *= 2;
            expEarned *= 2;
            isGreedTriggered = true;
        }

        const state = window.Game.state;
        if (state) state.gold = (state.gold || 0) + goldEarned;

        if (window.Game.Combat) {
            if (typeof window.Game.Combat.spawnFloatingText === 'function') {
                if (isGreedTriggered) {
                    window.Game.Combat.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 42, '💰 x2 THU HOẠCH!', '#facc15', true);
                }
                window.Game.Combat.spawnFloatingText(
                    enemy.x,
                    enemy.y - enemy.radius - 28,
                    enemy.isMiniBoss ? `🏆 HẠ MINI-BOSS! +${goldEarned}G` : `+${goldEarned}G`,
                    enemy.isMiniBoss ? '#fde047' : '#facc15',
                    Boolean(enemy.isMiniBoss)
                );
            }
            if (typeof window.Game.Combat.registerEnemyKill === 'function') {
                window.Game.Combat.registerEnemyKill(enemy);
            }
        }

        // BÙNG NỔ TRO TÀN (CORPSE EXPLOSION - II.9): Nổ xác gây 15% HP max quái trong 130px
        const explosionDamage = Math.max(15, Math.round(enemy.maxHp * 0.15));
        const explosionRadius = 130;

        this.healWaves.push({
            x: enemy.x,
            y: enemy.y,
            radius: 18,
            maxRadius: explosionRadius,
            color: 'rgba(239, 68, 68, 0.92)',
            alpha: 1.0
        });

        this.corpseExplosions.push({
            x: enemy.x,
            y: enemy.y,
            radius: explosionRadius,
            life: 0.35,
            maxLife: 0.35
        });

        for (let i = 0; i < this.list.length; i++) {
            const ally = this.list[i];
            if (!ally || ally.dead || ally.hp <= 0 || ally.id === enemy.id) continue;
            if (ally.timeline !== enemy.timeline && !ally.isBoss) continue;

            if (Math.hypot(ally.x - enemy.x, ally.y - enemy.y) <= explosionRadius) {
                this.damageEnemy(ally, explosionDamage, false, false, true, enemy.x, enemy.y);
            }
        }

        this._spawnLootDrops(enemy);

        if (window.Game.Systems && typeof window.Game.Systems.onEnemyKilled === 'function') {
            window.Game.Systems.onEnemyKilled(
                enemy.type,
                enemy.isBoss,
                enemy.isElite,
                expEarned,
                Boolean(enemy.isMiniBoss)
            );
        }
    },

    _isPlayerUsingRangedGun: function () {
        const state = window.Game.state;
        const player = window.Game.player;
        const w = (state && (state.currentWeapon || state.equippedWeapon)) ||
                  (player && (player.currentWeapon || player.weapon)) || '';
        return w === 'laser_gun' || w === 'chrono_cannon';
    },

    _getPlayerAimAngle: function (player, fallbackTarget) {
        if (!player) return 0;
        if (typeof player.aimAngle === 'number') return player.aimAngle;
        if (typeof player.facingAngle === 'number') return player.facingAngle;
        if (typeof player.angle === 'number') return player.angle;
        if (window.Game.input && typeof window.Game.input.mouseWorldX === 'number') {
            return Math.atan2(window.Game.input.mouseWorldY - player.y, window.Game.input.mouseWorldX - player.x);
        }
        if (fallbackTarget) {
            return Math.atan2(fallbackTarget.y - player.y, fallbackTarget.x - player.x);
        }
        return 0;
    },

    _findNearbyTankerAlly: function (kiter) {
        let bestTanker = null;
        let minDist = 420;

        for (let i = 0; i < this.list.length; i++) {
            const ally = this.list[i];
            if (!ally || ally.dead || ally.hp <= 0 || ally.id === kiter.id || ally.timeline !== kiter.timeline || !ally.isTanker) {
                continue;
            }
            const d = Math.hypot(ally.x - kiter.x, ally.y - kiter.y);
            if (d < minDist) {
                minDist = d;
                bestTanker = ally;
            }
        }
        return bestTanker;
    },

    _isHitBlockedByShield: function (enemy, attackerX, attackerY) {
        if (!enemy.isTanker || enemy.dead || enemy.hp <= 0) return false;

        const pX = typeof attackerX === 'number' ? attackerX : (window.Game.player ? window.Game.player.x : enemy.x);
        const pY = typeof attackerY === 'number' ? attackerY : (window.Game.player ? window.Game.player.y : enemy.y);

        const toAtkX = pX - enemy.x;
        const toAtkY = pY - enemy.y;
        const dist = Math.hypot(toAtkX, toAtkY);
        if (dist < 0.001) return false;

        const normAtkX = toAtkX / dist;
        const normAtkY = toAtkY / dist;

        const faceX = Math.cos(enemy.facingAngle || 0);
        const faceY = Math.sin(enemy.facingAngle || 0);

        const dot = faceX * normAtkX + faceY * normAtkY;
        return dot >= 0.50; // Góc đón đòn phía trước 120 độ
    },

    /**
     * TÍNH TOÁN VÀ GÂY SÁT THƯƠNG LÊN QUÁI VẬT
     */
    damageEnemy: function (enemy, amount, isCrit, isThornDamage, isAoE, attackerX, attackerY) {
        if (!enemy || enemy.dead || enemy.hp <= 0) return;

        enemy.lastHitTime = performance.now() * 0.001;
        const player = window.Game.player;
        const state = window.Game.state;
        const srcX = typeof attackerX === 'number' ? attackerX : (player ? player.x : enemy.x);
        const srcY = typeof attackerY === 'number' ? attackerY : (player ? player.y : enemy.y);
        const hitDist = Math.hypot(srcX - enemy.x, srcY - enemy.y);

        let finalAmount = amount;
        let isVulnerableHit = false;
        let isShieldBlocked = false;

        // Kiểm tra Chém Xuyên Giáp (Armor Piercing - II.7)
        const hasArmorPiercing = Boolean(
            state && (
                (state.upgrades && state.upgrades.armorPiercing) ||
                (Array.isArray(state.combatUpgrades) && state.combatUpgrades.includes('armor_piercing')) ||
                state.hasArmorPiercing ||
                (state.weaponEffectLevels && state.weaponEffectLevels.armor_break > 0)
            )
        );
        const isMeleeHit = !this._isPlayerUsingRangedGun() && hitDist <= 165;

        // 1, 2 & 4. CƠ CHẾ KHIÊN & GIÁP CỦA MINI-BOSS VÀ BOSS TOÀN CỤC (từ bosses.js)
        if ((enemy.isMiniBoss || enemy.isBoss) && typeof this._handleBossDamageMitigation === 'function') {
            const bossRes = this._handleBossDamageMitigation(enemy, finalAmount, isThornDamage, hitDist, srcX, srcY);
            if (bossRes && bossRes.handledReturn) {
                return;
            }
            if (bossRes) {
                finalAmount = bossRes.finalAmount;
                isVulnerableHit = bossRes.isVulnerableHit;
                isShieldBlocked = bossRes.isShieldBlocked;
            }
        }

        // 3. KHIÊN ROBOT TƯƠNG LAI & TANKER GOLEM ĐỠ ĐÒN
        if (enemy.isTanker && !isAoE && !isThornDamage) {
            const blocked = this._isHitBlockedByShield(enemy, srcX, srcY);
            if (blocked) {
                isShieldBlocked = true;

                if (hitDist > 210) {
                    finalAmount *= 0.12; // Tầm xa bị giảm 88%

                    // Phản xạ mảnh đạn lạc
                    const shardAngle = Math.atan2(srcY - enemy.y, srcX - enemy.x) + (Math.random() - 0.5) * 0.12;
                    this.projectiles.push({
                        x: enemy.x + Math.cos(shardAngle) * (enemy.radius + 10),
                        y: enemy.y + Math.sin(shardAngle) * (enemy.radius + 10),
                        vx: Math.cos(shardAngle) * 390,
                        vy: Math.sin(shardAngle) * 390,
                        radius: 6.5,
                        damage: Math.max(12, Math.round(enemy.damage * 0.7)),
                        color: enemy.timeline === 'FUTURE' ? '#38bdf8' : '#fbbf24',
                        timeline: enemy.timeline,
                        life: 2.0,
                        isRicochetShard: true,
                        sourceEnemy: enemy
                    });

                    if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                        window.Game.Combat.spawnFloatingText(
                            enemy.x,
                            enemy.y - enemy.radius - 22,
                            '🛡️ NẢY ĐẠN TẦM XA! (-88% ST)',
                            enemy.timeline === 'FUTURE' ? '#38bdf8' : '#fbbf24',
                            true
                        );
                    }
                } else if (hitDist < 130) {
                    isShieldBlocked = false;
                    finalAmount *= 1.25;
                    isVulnerableHit = true;
                } else {
                    let damageFactor = 0.22;
                    if (isMeleeHit && hasArmorPiercing) {
                        damageFactor = 0.61; // Bỏ qua 50% mức cản khiên
                        if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                            window.Game.Combat.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 32, '🗡️ XUYÊN 50% KHIÊN!', '#38bdf8', true);
                        }
                    }
                    finalAmount *= damageFactor;
                }

                if (isShieldBlocked) {
                    this.shieldDeflections.push({
                        x: enemy.x + Math.cos(enemy.facingAngle) * (enemy.radius + 8),
                        y: enemy.y + Math.sin(enemy.facingAngle) * (enemy.radius + 8),
                        angle: enemy.facingAngle,
                        color: enemy.timeline === 'FUTURE' ? '#00f2fe' : '#f59e0b',
                        life: 0.35,
                        maxLife: 0.35
                    });
                }
            } else {
                finalAmount *= 1.25;
                isVulnerableHit = true;
                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 24, '⚡ ĐÁNH LÉN PHÁ GIÁP! (+25% ST)', '#fde047', true);
                }
            }
        }

        const dmg = Math.max(1, Math.round(finalAmount));
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemy.hitFlash = isShieldBlocked ? 0.08 : 0.16;

        if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
            let textColor = enemy.isBoss || enemy.isMiniBoss ? '#fde047' : '#ff4757';
            let prefix = '-';
            let suffix = '';

            if (isShieldBlocked) {
                textColor = '#94a3b8';
                suffix = ' (KHIÊN)';
            } else if (isThornDamage) {
                textColor = '#10b981';
                suffix = ' (PHẢN)';
            } else if (isVulnerableHit) {
                textColor = '#00f2fe';
                prefix = isCrit ? 'CRIT -' : '-';
                suffix = enemy.isTanker ? ' (+25%!)' : ' (SUY YẾU!)';
            } else if (isCrit) {
                textColor = '#facc15';
                prefix = 'CRIT -';
                suffix = '!';
            }

            window.Game.Combat.spawnFloatingText(
                enemy.x + (Math.random() - 0.5) * 16,
                enemy.y - enemy.radius - 10,
                `${prefix}${dmg}${suffix}`,
                textColor,
                Boolean(isCrit || isVulnerableHit)
            );
        }

        if (enemy.hp <= 0) {
            this._handleEnemyDeath(enemy);
        }
    },

    _canEnemyMoveTo: function (enemy, nx, ny) {
        if (enemy.isBoss && ny > 1520) return false;
        if (!enemy.isBoss && ny < 1680) return false;
        if (window.Game.World && typeof window.Game.World.canMoveTo !== 'function') return true;
        return window.Game.World.canMoveTo(nx, ny);
    },

    _findSafeKiteVector: function (enemy, wishVx, wishVy, stepDist) {
        const baseAngle = Math.atan2(wishVy, wishVx);
        const testAngles = [0, 0.61, -0.61, 1.22, -1.22];
        const speed = Math.hypot(wishVx, wishVy);

        for (let i = 0; i < testAngles.length; i++) {
            const a = baseAngle + testAngles[i];
            const testNx = enemy.x + Math.cos(a) * stepDist;
            const testNy = enemy.y + Math.sin(a) * stepDist;
            if (this._canEnemyMoveTo(enemy, testNx, testNy)) {
                return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
            }
        }
        return { vx: 0, vy: 0 };
    },

    /**
     * CẬP NHẬT RƠI ĐỒ VÀ NAM CHÂM HÚT (LOOT MAGNET - I.1 TỐI ĐA 450PX)
     */
    _updateLootDrops: function (dt, player) {
        const state = window.Game.state;
        const hasPet = Boolean(state && state.hasPet);

        let magnetRadius = hasPet ? 240 : 120;
        if (this._hasRelic('relic_magnet')) {
            magnetRadius = 450;
        } else if (state && typeof state.lootMagnetRadius === 'number') {
            magnetRadius = Math.max(magnetRadius, state.lootMagnetRadius);
        }
        magnetRadius = Math.min(450, magnetRadius);

        for (let i = this.lootDrops.length - 1; i >= 0; i--) {
            const item = this.lootDrops[i];
            item.life -= dt;
            if (item.life <= 0) {
                this.lootDrops.splice(i, 1);
                continue;
            }

            if (item.z > 0 || item.vz !== 0) {
                item.x += item.vx * dt;
                item.y += item.vy * dt;
                item.vx *= 0.92;
                item.vy *= 0.92;

                item.z += item.vz * dt;
                item.vz -= 380 * dt;

                if (item.z <= 0) {
                    item.z = 0;
                    if (item.bounceCount < 1 && Math.abs(item.vz) > 40) {
                        item.vz = -item.vz * 0.45;
                        item.bounceCount++;
                    } else {
                        item.vz = 0;
                    }
                }
            }

            if (player && player.hp > 0) {
                const dx = player.x - item.x;
                const dy = player.y - item.y;
                const dist = Math.hypot(dx, dy);

                if (dist <= magnetRadius || item.magnetized) {
                    item.magnetized = true;
                    const pullSpeed = 460 + (magnetRadius - Math.min(dist, magnetRadius)) * 2.4;
                    const angle = Math.atan2(dy, dx);
                    item.x += Math.cos(angle) * pullSpeed * dt;
                    item.y += Math.sin(angle) * pullSpeed * dt;
                    item.z = Math.max(0, item.z - 120 * dt);
                }

                if (dist <= (player.radius || 20) + 14) {
                    this._collectLootItem(item, player);
                    this.lootDrops.splice(i, 1);
                }
            }
        }
    },

    _collectLootItem: function (item, player) {
        const state = window.Game.state;

        if (window.Game.Audio && typeof window.Game.Audio.playCoin === 'function') {
            window.Game.Audio.playCoin();
        }

        let isGreedTriggered = false;
        let value = item.value;

        // Ngọc Thu Hoạch (Greed Relic - I.2): 25% xác suất x2
        if ((item.type === 'GOLD' || item.type === 'EXP_ORB') && this._hasRelic('relic_greed') && Math.random() < 0.25) {
            value *= 2;
            isGreedTriggered = true;
        }

        if (item.type === 'GOLD') {
            if (state) state.gold = (state.gold || 0) + value;
            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                if (isGreedTriggered) {
                    window.Game.Combat.spawnFloatingText(player.x, player.y - 48, '💰 x2 THU HOẠCH!', '#facc15', true);
                }
                window.Game.Combat.spawnFloatingText(player.x, player.y - 32, `+${value}G`, '#facc15');
            }
        } else if (item.type === 'HP_ORB') {
            const maxHp = player.maxHp || 100;
            player.hp = Math.min(maxHp, player.hp + value);
            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 32, `+${value} HP`, '#4ade80');
            }
        } else if (item.type === 'EXP_ORB') {
            if (window.Game.Systems && typeof window.Game.Systems.addExp === 'function') {
                window.Game.Systems.addExp(value);
            }
            if (state) state.rage = Math.min(state.maxRage || 100, (state.rage || 0) + 8);
            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                if (isGreedTriggered) {
                    window.Game.Combat.spawnFloatingText(player.x, player.y - 48, '💰 x2 THU HOẠCH!', '#facc15', true);
                }
                window.Game.Combat.spawnFloatingText(player.x, player.y - 32, `+${value} EXP / +8 NỘ`, '#38bdf8');
            }
        } else if (item.type === 'SHIELD_ORB') {
            const maxShield = player.maxShield || 100;
            player.shield = Math.min(maxShield, (player.shield || 0) + value);
            if (window.Game.Combat) {
                if (typeof window.Game.Combat.activateCooldownHaste === 'function') {
                    window.Game.Combat.activateCooldownHaste(3.0);
                }
                if (typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(player.x, player.y - 36, `🛡️ +${value} GIÁP & HỒI CHIÊU NHANH (3s)!`, '#00f2fe', true);
                }
            }
        } else if (item.type === 'OVERDRIVE_ORB') {
            this._applyPlayerOverdrive(4.0);
            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 40, '🔥 NGỌC CUỒNG NỘ: +25 NỘ & LÀM MÁT SÚNG!', '#ff5722', true);
            }
        } else if (item.type === 'SHARD') {
            if (state) state.timeShards = (state.timeShards || 0) + value;
            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 38, `+${value} Mảnh Thời Không`, '#d946ef', true);
            }
        }
    },

    _updateTelegraphs: function (dt, player) {
        for (let i = this.telegraphs.length - 1; i >= 0; i--) {
            const tg = this.telegraphs[i];
            tg.timer -= dt;

            if (tg.timer <= 0) {
                if (typeof this._triggerBossTelegraph === 'function') {
                    this._triggerBossTelegraph(tg, player);
                }
                this.telegraphs.splice(i, 1);
            }
        }
    },

    /**
     * VÒNG LẶP CẬP NHẬT CHÍNH CỦA ENEMY ENGINE (60 - 120 FPS MOBILE)
     */
    update: function (dt) {
        if (window.Game.state && window.Game.state.isPaused) return;

        const player = window.Game.player;
        const currentTimeline = (window.Game.state && window.Game.state.timeline) || 'PRESENT';

        // 1. Cập nhật bùa lợi và trạng thái người chơi
        if (this.playerSlowTimer > 0) {
            this.playerSlowTimer = Math.max(0, this.playerSlowTimer - dt);
            if (this.playerSlowTimer === 0) this._clearPlayerSlow();
        }

        if (this.playerOverdriveTimer > 0) {
            this.playerOverdriveTimer = Math.max(0, this.playerOverdriveTimer - dt);
            if (this.playerOverdriveTimer === 0) this._clearPlayerOverdrive();
        }

        if (this.frostHeartCooldown > 0) {
            this.frostHeartCooldown = Math.max(0, this.frostHeartCooldown - dt);
        }

        if (this.lastStandCooldown > 0) {
            this.lastStandCooldown = Math.max(0, this.lastStandCooldown - dt);
        }

        // 2. Cập nhật Telegraphs cảnh báo & Rơi đồ Loot Drops
        this._updateTelegraphs(dt, player);
        this._updateLootDrops(dt, player);

        // 3. Cập nhật hiệu ứng thị giác (VFX Arrays)
        this._updateVisualEffects(dt);

        // 4. Cập nhật Đạn quái vật (Projectiles)
        this._updateProjectiles(dt, player, currentTimeline);

        // 5. Cập nhật AI và trạng thái từng quái vật
        for (let i = 0; i < this.list.length; i++) {
            const enemy = this.list[i];
            if (!enemy) continue;

            // Xử lý hồi sinh nếu đã chết
            if (enemy.dead) {
                if (enemy.isSummonedMinion) {
                    this.list.splice(i, 1);
                    i--;
                    continue;
                }

                if (enemy.respawnTimer > 0) {
                    enemy.respawnTimer = Math.max(0, enemy.respawnTimer - dt);
                    if (enemy.respawnTimer === 0) {
                        this._respawnEnemy(enemy);
                    }
                }
                continue;
            }

            // Chỉ cập nhật quái ở Kỷ Nguyên hiện tại hoặc Boss Toàn Cục (timeline === 'ALL')
            if (!enemy.isBoss && enemy.timeline !== currentTimeline) continue;

            // Cập nhật trạng thái khống chế & hiệu ứng thời gian
            if (this._updateEnemyStatusEffects(enemy, dt)) {
                continue; // Bị đóng băng hoàn toàn hoặc đang đơ cứng
            }

            // Điều hướng AI theo vai trò và kỷ nguyên
            if (enemy.isBoss) {
                if (typeof this._updateChronosLordAI === 'function') {
                    this._updateChronosLordAI(enemy, dt, player);
                }
            } else if (enemy.isMiniBoss) {
                if (typeof this._updateMiniBossAI === 'function') {
                    this._updateMiniBossAI(enemy, dt, player);
                }
            } else {
                this._updateRegularEnemyAI(enemy, dt, player);
            }
        }
    },

    /**
     * HỒI SINH QUÁI VẬT VỀ TỌA ĐỘ AN TOÀN
     */
    _respawnEnemy: function (enemy) {
        const safePt = this._findSafePosition(enemy.spawnX, enemy.spawnY);
        enemy.x = safePt.x;
        enemy.y = safePt.y;
        enemy.dead = false;
        enemy.hp = enemy.maxHp;
        enemy.hitFlash = 0;
        enemy.freezeTimer = 0;
        enemy.burnTimer = 0;
        enemy.stunTimer = 0;
        enemy.kamikazeActive = false;
        enemy.kamikazeTimer = 0;

        if (enemy.isTanker) enemy.shieldActive = true;
        if ((enemy.isBoss || enemy.isMiniBoss) && typeof this._onBossRespawn === 'function') {
            this._onBossRespawn(enemy);
        }

        this.healWaves.push({
            x: enemy.x,
            y: enemy.y,
            radius: 12,
            maxRadius: enemy.radius * 2.2,
            color: 'rgba(56, 189, 248, 0.8)',
            alpha: 1.0
        });
    },

    /**
     * CẬP NHẬT TRẠNG THÁI KHỐNG CHẾ (CHOÁNG, ĐÓNG BĂNG, THIÊU ĐỐT, LÀM CHẬM)
     */
    _updateEnemyStatusEffects: function (enemy, dt) {
        if (enemy.hitFlash > 0) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);

        // Ngưng đọng thời gian toàn cục (Chrono Freeze)
        const isChronoFrozen = window.Game.state && window.Game.state.chronoFreezeTimer > 0;
        if (isChronoFrozen) {
            enemy.freezeTimer = Math.max(enemy.freezeTimer || 0, window.Game.state.chronoFreezeTimer);
        }

        // Đóng băng cục bộ
        if (enemy.freezeTimer > 0) {
            enemy.freezeTimer = Math.max(0, enemy.freezeTimer - dt);
            return true; // Dừng toàn bộ di chuyển và hành động
        }

        // Choáng (Stun)
        if (enemy.stunTimer > 0) {
            enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
            return true;
        }

        // Thiêu đốt (Burn DoT)
        if (enemy.burnTimer > 0) {
            enemy.burnTimer = Math.max(0, enemy.burnTimer - dt);
            enemy.burnTickTimer = (enemy.burnTickTimer || 0) + dt;
            if (enemy.burnTickTimer >= 0.5) {
                enemy.burnTickTimer = 0;
                const burnDmg = Math.max(4, Math.round((enemy.burnDps || 25) * 0.5));
                this.damageEnemy(enemy, burnDmg, false, false, true, enemy.x, enemy.y);
            }
        }

        // Làm chậm (Slow)
        if (enemy.slowTimer > 0) {
            enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
            if (enemy.slowTimer === 0) enemy.slowFactor = 1.0;
        } else {
            enemy.slowFactor = 1.0;
        }

        return false;
    },

    /**
     * AI QUÁI THƯỜNG THEO KỶ NGUYÊN (PAST / PRESENT / FUTURE)
     */
    _updateRegularEnemyAI: function (enemy, dt, player) {
        if (!player || player.hp <= 0) return;

        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const dist = Math.hypot(dx, dy);
        const angleToPlayer = Math.atan2(dy, dx);
        enemy.facingAngle = angleToPlayer;

        const currentSpeed = (enemy.speed || 120) * (enemy.slowFactor || 1.0);

        // --- 1. KỶ NGUYÊN QUÁ KHỨ (PAST) ---
        if (enemy.timeline === 'PAST') {
            if (enemy.subType === 'golem') {
                // GOLEM ĐỠ ĐÒN: Che chắn phía trước, HP < 40% tung Địa Chấn
                const hpRatio = enemy.hp / enemy.maxHp;
                if (hpRatio < 0.40) {
                    enemy.groundSlamCd = (enemy.groundSlamCd || 0) - dt;
                    if (enemy.groundSlamCd <= 0 && dist <= 240) {
                        enemy.groundSlamCd = 5.0;
                        this._triggerGolemGroundSlam(enemy, player);
                    }
                }

                // Tiến chậm giữ mặt quay về người chơi
                if (dist > (enemy.radius + (player.radius || 20) + 8)) {
                    const step = currentSpeed * dt;
                    const nx = enemy.x + Math.cos(angleToPlayer) * step;
                    const ny = enemy.y + Math.sin(angleToPlayer) * step;
                    if (this._canEnemyMoveTo(enemy, nx, ny)) {
                        enemy.x = nx;
                        enemy.y = ny;
                    }
                } else {
                    this._performEnemyMeleeAttack(enemy, player, dt, 1.1);
                }
                return;
            }

            if (enemy.subType === 'shaman') {
                // PHÁP SƯ CỔ ĐẠI: Kiter giữ cự ly, bắn phép, nối dây chuyền hồi máu đồng minh
                enemy.healCd = (enemy.healCd || 0) - dt;
                if (enemy.healCd <= 0) {
                    enemy.healCd = 3.5;
                    this._performShamanHealLink(enemy);
                }

                enemy.shootCd = (enemy.shootCd || 0) - dt;
                if (enemy.shootCd <= 0 && dist <= 420) {
                    enemy.shootCd = 2.2;
                    this._shootAncientMagicOrb(enemy, angleToPlayer);
                }

                // Thao tác Kiting giữ cự ly 260 - 360px
                this._handleKiterMovement(enemy, dt, player, dist, angleToPlayer, 260, 360, currentSpeed);
                return;
            }

            // Goblin cận chiến áp sát
            if (dist > (enemy.radius + (player.radius || 20) + 6)) {
                const step = currentSpeed * dt;
                const nx = enemy.x + Math.cos(angleToPlayer) * step;
                const ny = enemy.y + Math.sin(angleToPlayer) * step;
                if (this._canEnemyMoveTo(enemy, nx, ny)) {
                    enemy.x = nx;
                    enemy.y = ny;
                }
            } else {
                this._performEnemyMeleeAttack(enemy, player, dt, 0.85);
            }
            return;
        }

        // --- 2. KỶ NGUYÊN HIỆN TẠI (PRESENT) ---
        if (enemy.timeline === 'PRESENT') {
            // QUÁI ĐỘT BIẾN / ẤU TRÙNG TỰ BẠO: Cuồng nộ, tự bạo khi HP < 32%
            const hpRatio = enemy.hp / enemy.maxHp;
            if (hpRatio < 0.32 && !enemy.kamikazeActive) {
                enemy.kamikazeActive = true;
                enemy.kamikazeTimer = enemy.kamikazeMaxTimer || 1.8;
                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 20, '⚠️ TỰ BẠO DIỆN RỘNG!', '#ef4444', true);
                }
            }

            if (enemy.kamikazeActive) {
                enemy.kamikazeTimer -= dt;
                const rushSpeed = currentSpeed * 1.45;
                const step = rushSpeed * dt;
                const nx = enemy.x + Math.cos(angleToPlayer) * step;
                const ny = enemy.y + Math.sin(angleToPlayer) * step;
                if (this._canEnemyMoveTo(enemy, nx, ny)) {
                    enemy.x = nx;
                    enemy.y = ny;
                }

                if (enemy.kamikazeTimer <= 0 || dist <= enemy.radius + (player.radius || 20) + 10) {
                    this._explodeKamikazeMutant(enemy, player);
                    return;
                }
                return;
            }

            // Di chuyển cận chiến cuồng nộ
            if (dist > (enemy.radius + (player.radius || 20) + 6)) {
                const step = currentSpeed * dt;
                const nx = enemy.x + Math.cos(angleToPlayer) * step;
                const ny = enemy.y + Math.sin(angleToPlayer) * step;
                if (this._canEnemyMoveTo(enemy, nx, ny)) {
                    enemy.x = nx;
                    enemy.y = ny;
                }
            } else {
                this._performEnemyMeleeAttack(enemy, player, dt, 0.9);
            }
            return;
        }

        // --- 3. KỶ NGUYÊN TƯƠNG LAI (FUTURE) ---
        if (enemy.timeline === 'FUTURE') {
            if (enemy.subType === 'shield_robot') {
                // ROBOT KHIÊN LƯỢNG TỬ: Luôn quay mặt đón đạn, đẩy lùi
                if (dist > (enemy.radius + (player.radius || 20) + 12)) {
                    const step = currentSpeed * dt;
                    const nx = enemy.x + Math.cos(angleToPlayer) * step;
                    const ny = enemy.y + Math.sin(angleToPlayer) * step;
                    if (this._canEnemyMoveTo(enemy, nx, ny)) {
                        enemy.x = nx;
                        enemy.y = ny;
                    }
                } else {
                    this._performEnemyMeleeAttack(enemy, player, dt, 1.25);
                }
                return;
            }

            if (enemy.subType === 'sniper_robot') {
                // ROBOT XẠ THỦ: Né đạn khi phát hiện người chơi ngắm bắn + Kính hồng ngoại báo trước 0.65s
                this._checkSniperEvadeReaction(enemy, dt, player);

                enemy.shootCd = (enemy.shootCd || 0) - dt;
                if (enemy.shootCd <= 0 && dist <= 480) {
                    enemy.shootCd = 2.4;
                    this._chargeSniperShot(enemy, player);
                }

                this._handleKiterMovement(enemy, dt, player, dist, angleToPlayer, 280, 420, currentSpeed);
            }
        }
    },

    /**
     * KITING & NÉ ĐẠN CỦA QUÁI TẦM XA (SHAMAN, SNIPER ROBOT)
     */
    _handleKiterMovement: function (enemy, dt, player, dist, angleToPlayer, minDist, maxDist, speed) {
        if (enemy.evadeTimer && enemy.evadeTimer > 0) {
            enemy.evadeTimer -= dt;
            const ex = enemy.x + enemy.evadeVx * dt;
            const ey = enemy.y + enemy.evadeVy * dt;
            if (this._canEnemyMoveTo(enemy, ex, ey)) {
                enemy.x = ex;
                enemy.y = ey;
            }
            return;
        }

        let wishVx = 0;
        let wishVy = 0;

        if (dist < minDist) {
            // Lùi xa người chơi
            wishVx = -Math.cos(angleToPlayer) * speed;
            wishVy = -Math.sin(angleToPlayer) * speed;
        } else if (dist > maxDist) {
            // Tiến lại gần vừa tầm bắn
            wishVx = Math.cos(angleToPlayer) * speed;
            wishVy = Math.sin(angleToPlayer) * speed;
        } else {
            // Di chuyển ngang (Strafe) giữ khoảng cách
            enemy.strafeTimer = (enemy.strafeTimer || 1.5) - dt;
            if (enemy.strafeTimer <= 0) {
                enemy.strafeTimer = 1.4 + Math.random() * 1.2;
                enemy.strafeDir = (enemy.strafeDir || 1) * -1;
            }
            const strafeAngle = angleToPlayer + Math.PI / 2 * (enemy.strafeDir || 1);
            wishVx = Math.cos(strafeAngle) * (speed * 0.85);
            wishVy = Math.sin(strafeAngle) * (speed * 0.85);
        }

        const safeVector = this._findSafeKiteVector(enemy, wishVx, wishVy, speed * dt);
        enemy.x += safeVector.vx * dt;
        enemy.y += safeVector.vy * dt;
    },

    /**
     * PHẢN ỨNG LƯỚT NÉ ĐẠN CỦA ROBOT XẠ THỦ TƯƠNG LAI
     */
    _checkSniperEvadeReaction: function (enemy, dt, player) {
        enemy.evadeCd = (enemy.evadeCd || 0) - dt;
        if (enemy.evadeCd > 0) return;

        const isAimingAtMe = this._isPlayerUsingRangedGun() && Math.hypot(player.x - enemy.x, player.y - enemy.y) <= 440;
        if (isAimingAtMe && Math.random() < 0.65) {
            enemy.evadeCd = 3.8;
            enemy.evadeTimer = 0.22;
            const evadeAngle = (enemy.facingAngle || 0) + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
            enemy.evadeVx = Math.cos(evadeAngle) * 440;
            enemy.evadeVy = Math.sin(evadeAngle) * 440;

            this.evadeAfterimages.push({
                x: enemy.x,
                y: enemy.y,
                angle: enemy.facingAngle,
                radius: enemy.radius,
                color: '#38bdf8',
                life: 0.35,
                maxLife: 0.35
            });
        }
    },

    /**
     * TẢI PHÁT BẮN TỈA VỚI BÁO ĐỎ TỪ KÍNH HỒNG NGOẠI (SNIPER SCOPE - I.7)
     */
    _chargeSniperShot: function (enemy, player) {
        const fireAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        const telegraphDuration = 0.65; // Cảnh báo trước 0.65s

        this.telegraphs.push({
            type: 'SNIPER_LINE',
            sourceEnemy: enemy,
            startX: enemy.x,
            startY: enemy.y,
            angle: fireAngle,
            length: 480,
            timer: telegraphDuration,
            maxTimer: telegraphDuration,
            color: '#ef4444'
        });

        setTimeout(() => {
            if (!enemy || enemy.dead || enemy.hp <= 0) return;
            this.projectiles.push({
                x: enemy.x + Math.cos(fireAngle) * (enemy.radius + 12),
                y: enemy.y + Math.sin(fireAngle) * (enemy.radius + 12),
                vx: Math.cos(fireAngle) * 780,
                vy: Math.sin(fireAngle) * 780,
                radius: 7,
                damage: Math.round(enemy.damage * 1.35),
                color: '#38bdf8',
                timeline: enemy.timeline,
                life: 1.8,
                sourceEnemy: enemy
            });
        }, telegraphDuration * 1000);
    },

    /**
     * BẮN CẦU PHÉP THUẬT CỔ ĐẠI
     */
    _shootAncientMagicOrb: function (enemy, angle) {
        this.projectiles.push({
            x: enemy.x + Math.cos(angle) * (enemy.radius + 10),
            y: enemy.y + Math.sin(angle) * (enemy.radius + 10),
            vx: Math.cos(angle) * 360,
            vy: Math.sin(angle) * 360,
            radius: 8.5,
            damage: Math.round(enemy.damage * 1.15),
            color: '#10b981',
            timeline: enemy.timeline,
            life: 2.2,
            sourceEnemy: enemy
        });
    },

    /**
     * PHÁP SƯ CỔ ĐẠI NỐI DÂY CHUYỀN HỒI MÁU ĐỒNG MINH
     */
    _performShamanHealLink: function (shaman) {
        let lowestAlly = null;
        let lowestRatio = 0.85;

        for (let i = 0; i < this.list.length; i++) {
            const ally = this.list[i];
            if (!ally || ally.dead || ally.hp <= 0 || ally.id === shaman.id) continue;
            if (ally.timeline !== shaman.timeline) continue;

            const d = Math.hypot(ally.x - shaman.x, ally.y - shaman.y);
            if (d <= 320) {
                const ratio = ally.hp / ally.maxHp;
                if (ratio < lowestRatio) {
                    lowestRatio = ratio;
                    lowestAlly = ally;
                }
            }
        }

        if (lowestAlly) {
            const healAmount = Math.round(lowestAlly.maxHp * 0.18);
            lowestAlly.hp = Math.min(lowestAlly.maxHp, lowestAlly.hp + healAmount);

            this.healLinks.push({
                x1: shaman.x,
                y1: shaman.y,
                x2: lowestAlly.x,
                y2: lowestAlly.y,
                life: 0.45,
                maxLife: 0.45
            });

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(lowestAlly.x, lowestAlly.y - lowestAlly.radius - 16, `+${healAmount} HP`, '#4ade80');
            }
        }
    },

    /**
     * GOLEM ĐỠ ĐÒN TUNG ĐỊA CHẤN
     */
    _triggerGolemGroundSlam: function (golem, player) {
        const slamRadius = 160;
        this.healWaves.push({
            x: golem.x,
            y: golem.y,
            radius: 15,
            maxRadius: slamRadius,
            color: 'rgba(245, 158, 11, 0.9)',
            alpha: 1.0
        });

        if (player && player.hp > 0 && Math.hypot(player.x - golem.x, player.y - golem.y) <= slamRadius + (player.radius || 20)) {
            this._applyDamageToPlayer(golem.damage * 1.35, golem);
            this._applyPlayerSlow(2.0);
        }
    },

    /**
     * NỔ TỰ BẠO CỦA QUÁI ĐỘT BIẾN / ẤU TRÙNG
     */
    _explodeKamikazeMutant: function (enemy, player) {
        const blastRadius = enemy.isSummonedMinion ? 110 : 150;
        const blastDamage = Math.round(enemy.damage * (enemy.isSummonedMinion ? 1.4 : 1.8));

        this.healWaves.push({
            x: enemy.x,
            y: enemy.y,
            radius: 20,
            maxRadius: blastRadius,
            color: 'rgba(239, 68, 68, 0.95)',
            alpha: 1.0
        });

        this.corpseExplosions.push({
            x: enemy.x,
            y: enemy.y,
            radius: blastRadius,
            life: 0.4,
            maxLife: 0.4
        });

        if (player && player.hp > 0 && Math.hypot(player.x - enemy.x, player.y - enemy.y) <= blastRadius + (player.radius || 20)) {
            this._applyDamageToPlayer(blastDamage, enemy);
        }

        enemy.hp = 0;
        this._handleEnemyDeath(enemy);
    },

    /**
     * ĐÒN ĐÁNH CẬN CHIẾN QUÁI VẬT
     */
    _performEnemyMeleeAttack: function (enemy, player, dt, cooldownTime) {
        enemy.attackCd = (enemy.attackCd || 0) - dt;
        if (enemy.attackCd <= 0) {
            enemy.attackCd = cooldownTime || 1.0;
            this._applyDamageToPlayer(enemy.damage, enemy);
        }
    },

    /**
     * CẬP NHẬT CÁC MẢNG HIỆU ỨNG THỊ GIÁC (VFX ENGINE)
     */
    _updateVisualEffects: function (dt) {
        for (let i = this.healWaves.length - 1; i >= 0; i--) {
            const hw = this.healWaves[i];
            hw.radius += (hw.maxRadius - hw.radius) * Math.min(1, dt * 8);
            hw.alpha -= dt * 2.2;
            if (hw.alpha <= 0.05 || hw.radius >= hw.maxRadius * 0.96) {
                this.healWaves.splice(i, 1);
            }
        }

        for (let i = this.healLinks.length - 1; i >= 0; i--) {
            const hl = this.healLinks[i];
            hl.life -= dt;
            if (hl.life <= 0) this.healLinks.splice(i, 1);
        }

        for (let i = this.shieldDeflections.length - 1; i >= 0; i--) {
            const sd = this.shieldDeflections[i];
            sd.life -= dt;
            if (sd.life <= 0) this.shieldDeflections.splice(i, 1);
        }

        for (let i = this.evadeAfterimages.length - 1; i >= 0; i--) {
            const ea = this.evadeAfterimages[i];
            ea.life -= dt;
            if (ea.life <= 0) this.evadeAfterimages.splice(i, 1);
        }

        for (let i = this.corpseExplosions.length - 1; i >= 0; i--) {
            const ce = this.corpseExplosions[i];
            ce.life -= dt;
            if (ce.life <= 0) this.corpseExplosions.splice(i, 1);
        }
    },

    /**
     * CẬP NHẬT ĐẠN QUÁI VẬT & VA CHẠM NGƯỜI CHƠI
     */
    _updateProjectiles: function (dt, player, currentTimeline) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            p.life -= dt;
            if (p.life <= 0 || p.dead) {
                this.projectiles.splice(i, 1);
                continue;
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;

            // Đạn phản đòn do Parry đánh trúng lại quái vật
            if (p.friendly) {
                const enemies = this.getActiveList();
                for (let j = 0; j < enemies.length; j++) {
                    const e = enemies[j];
                    if (!e || e.dead || e.hp <= 0) continue;
                    if (Math.hypot(e.x - p.x, e.y - p.y) <= (e.radius || 20) + p.radius) {
                        this.damageEnemy(e, p.damage || 35, true, false, true, p.x, p.y);
                        this.projectiles.splice(i, 1);
                        break;
                    }
                }
                continue;
            }

            // Va chạm với người chơi
            if (player && player.hp > 0 && (p.timeline === 'ALL' || p.timeline === currentTimeline)) {
                if (Math.hypot(player.x - p.x, player.y - p.y) <= (player.radius || 20) + p.radius) {
                    this._applyDamageToPlayer(p.damage, p.sourceEnemy || p.sourceBoss);
                    if (p.isAcid) this._applyPlayerSlow(1.5);
                    this.projectiles.splice(i, 1);
                }
            }
        }
    },

    // ========================================================================
    // DỰNG HÌNH CANVAS (RENDER ENGINE CHO MOBILE 60-120 FPS)
    // TỐI ƯU: TỌA ĐỘ NGUYÊN (x|0), CULLING TOÀN DIỆN, KHÔNG DÙNG SHADOWBLUR TẬP TRUNG
    // ========================================================================
    draw: function (ctx, camera) {
        const camX = ((camera && camera.x) || 0) | 0;
        const camY = ((camera && camera.y) || 0) | 0;
        const camW = ((camera && camera.width) || window.innerWidth || 1280) | 0;
        const camH = ((camera && camera.height) || window.innerHeight || 720) | 0;
        const now = performance.now() * 0.001;

        ctx.save();

        // 1. Vẽ Telegraphs Cảnh Báo
        this._drawTelegraphs(ctx, camX, camY, camW, camH, now);

        // 2. Vẽ Sóng Chấn Động, Nổ Xác & Trị Liệu
        this._drawVisualEffects(ctx, camX, camY, camW, camH);

        // 3. Vẽ Dây Chuyền Hồi Máu (Heal Links)
        this._drawHealLinks(ctx, camX, camY);

        // 4. Vẽ Bóng Mờ Né Đạn (Evade Afterimages)
        this._drawEvadeAfterimages(ctx, camX, camY);

        // 5. Vẽ Đồ Rơi (Loot Drops)
        this._drawLootDrops(ctx, camX, camY, camW, camH, now);

        // 6. Vẽ Quái Vật & Boss Kỷ Nguyên
        this._drawEnemies(ctx, camX, camY, camW, camH, now);

        // 7. Vẽ Đạn Quái Vật (Projectiles)
        this._drawProjectiles(ctx, camX, camY, camW, camH);

        ctx.restore();
    },

    _drawTelegraphs: function (ctx, camX, camY, camW, camH, now) {
        for (let i = 0; i < this.telegraphs.length; i++) {
            const tg = this.telegraphs[i];
            const progress = 1 - Math.max(0, tg.timer / tg.maxTimer);

            if (tg.type === 'METEOR') {
                const sx = (tg.x - camX) | 0;
                const sy = (tg.y - camY) | 0;
                if (sx < -tg.radius || sx > camW + tg.radius || sy < -tg.radius || sy > camH + tg.radius) continue;

                ctx.save();
                ctx.translate(sx, sy);
                ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
                ctx.beginPath();
                ctx.arc(0, 0, tg.radius | 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = tg.color || '#f43f5e';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, (tg.radius * progress) | 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            } else if (tg.type === 'SNIPER_LINE' || tg.type === 'BOSS_DASH') {
                const sx = (tg.startX - camX) | 0;
                const sy = (tg.startY - camY) | 0;
                const endX = (tg.startX + Math.cos(tg.angle) * tg.length - camX) | 0;
                const endY = (tg.startY + Math.sin(tg.angle) * tg.length - camY) | 0;

                ctx.save();
                ctx.strokeStyle = tg.color || '#ff0844';
                ctx.lineWidth = tg.type === 'BOSS_DASH' ? 6 : 2.5;
                ctx.setLineDash([12, 8]);
                ctx.lineDashOffset = -(now * 40) % 20;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
            }
        }
    },

    _drawVisualEffects: function (ctx, camX, camY, camW, camH) {
        for (let i = 0; i < this.healWaves.length; i++) {
            const hw = this.healWaves[i];
            const sx = (hw.x - camX) | 0;
            const sy = (hw.y - camY) | 0;
            const r = hw.radius | 0;
            if (sx < -r || sx > camW + r || sy < -r || sy > camH + r) continue;

            ctx.save();
            ctx.globalAlpha = Math.max(0, hw.alpha);
            ctx.strokeStyle = hw.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (let i = 0; i < this.corpseExplosions.length; i++) {
            const ce = this.corpseExplosions[i];
            const sx = (ce.x - camX) | 0;
            const sy = (ce.y - camY) | 0;
            const r = ce.radius | 0;
            if (sx < -r || sx > camW + r || sy < -r || sy > camH + r) continue;

            ctx.save();
            ctx.globalAlpha = Math.max(0, ce.life / ce.maxLife) * 0.45;
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    },

    _drawHealLinks: function (ctx, camX, camY) {
        for (let i = 0; i < this.healLinks.length; i++) {
            const hl = this.healLinks[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0, hl.life / hl.maxLife);
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo((hl.x1 - camX) | 0, (hl.y1 - camY) | 0);
            ctx.lineTo((hl.x2 - camX) | 0, (hl.y2 - camY) | 0);
            ctx.stroke();
            ctx.restore();
        }
    },

    _drawEvadeAfterimages: function (ctx, camX, camY) {
        for (let i = 0; i < this.evadeAfterimages.length; i++) {
            const ea = this.evadeAfterimages[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0, ea.life / ea.maxLife) * 0.55;
            ctx.fillStyle = ea.color;
            ctx.beginPath();
            ctx.arc((ea.x - camX) | 0, (ea.y - camY) | 0, ea.radius | 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    },

    _drawLootDrops: function (ctx, camX, camY, camW, camH, now) {
        for (let i = 0; i < this.lootDrops.length; i++) {
            const item = this.lootDrops[i];
            const sx = (item.x - camX) | 0;
            const sy = (item.y - (item.z || 0) - camY) | 0;
            const shadowY = (item.y - camY) | 0;

            if (sx < -30 || sx > camW + 30 || sy < -30 || sy > camH + 30) continue;

            ctx.save();
            // Bóng đổ vật phẩm
            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
            ctx.beginPath();
            ctx.ellipse(sx, shadowY, 7, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Vẽ khối vật phẩm
            if (item.type === 'GOLD') {
                ctx.fillStyle = '#facc15';
                ctx.strokeStyle = '#ca8a04';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(sx, sy, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            } else if (item.type === 'EXP_ORB') {
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(sx, sy, 7, 0, Math.PI * 2);
                ctx.fill();
            } else if (item.type === 'HP_ORB') {
                ctx.fillStyle = '#4ade80';
                ctx.beginPath();
                ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (item.type === 'SHIELD_ORB') {
                ctx.fillStyle = '#00f2fe';
                ctx.beginPath();
                ctx.arc(sx, sy, 8, 0, Math.PI * 2);
                ctx.fill();
            } else if (item.type === 'OVERDRIVE_ORB') {
                ctx.fillStyle = '#f43f5e';
                ctx.beginPath();
                ctx.arc(sx, sy, 8.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (item.type === 'SHARD') {
                ctx.fillStyle = '#c084fc';
                ctx.beginPath();
                ctx.moveTo(sx, sy - 8);
                ctx.lineTo(sx + 6, sy);
                ctx.lineTo(sx, sy + 8);
                ctx.lineTo(sx - 6, sy);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
    },

    _drawEnemies: function (ctx, camX, camY, camW, camH, now) {
        const currentTimeline = (window.Game.state && window.Game.state.timeline) || 'PRESENT';

        for (let i = 0; i < this.list.length; i++) {
            const enemy = this.list[i];
            if (!enemy || enemy.dead || enemy.hp <= 0) continue;
            if (!enemy.isBoss && enemy.timeline !== currentTimeline) continue;

            const sx = (enemy.x - camX) | 0;
            const sy = (enemy.y - camY) | 0;
            const r = enemy.radius | 0;

            if (sx < -r * 2 || sx > camW + r * 2 || sy < -r * 2 || sy > camH + r * 2) continue;

            ctx.save();
            ctx.translate(sx, sy);

            // Bóng chân
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.ellipse(0, (r * 0.85) | 0, (r * 0.9) | 0, (r * 0.45) | 0, 0, 0, Math.PI * 2);
            ctx.fill();

            // Hiệu ứng Kamikaze nhấp nháy đỏ
            if (enemy.kamikazeActive) {
                const flash = Math.sin(now * 22) > 0;
                ctx.fillStyle = flash ? '#ef4444' : '#7f1d1d';
            } else if (enemy.hitFlash > 0) {
                ctx.fillStyle = '#ffffff';
            } else if (enemy.freezeTimer > 0) {
                ctx.fillStyle = '#38bdf8';
            } else {
                ctx.fillStyle = enemy.timeline === 'PAST' ? '#10b981' : enemy.timeline === 'PRESENT' ? '#f59e0b' : '#38bdf8';
                if (enemy.isBoss) ctx.fillStyle = '#a855f7';
                else if (enemy.isMiniBoss) ctx.fillStyle = '#ea580c';
            }

            // Thân quái
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Vẽ Khiên Mặt Trước của Tanker
            if (enemy.isTanker) {
                ctx.save();
                ctx.rotate(enemy.facingAngle || 0);
                ctx.strokeStyle = enemy.timeline === 'FUTURE' ? '#00f2fe' : '#f59e0b';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(0, 0, r + 4, -Math.PI * 0.35, Math.PI * 0.35);
                ctx.stroke();
                ctx.restore();
            }

            // Vẽ Vòng Khiên Lượng Tử & Vệ Tinh Boss Toàn Cục (từ bosses.js)
            if (enemy.isBoss && typeof this._drawBossOverlays === 'function') {
                this._drawBossOverlays(ctx, enemy, r, now);
            }

            // Thanh máu trên đầu (Quái thường / Tinh Anh / Mini-Boss)
            if (!enemy.isBoss) {
                const barW = Math.max(28, r * 1.8);
                const barH = 4;
                const hpRatio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
                ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                ctx.fillRect((-barW / 2) | 0, -r - 12, barW, barH);
                ctx.fillStyle = enemy.isMiniBoss ? '#f59e0b' : '#ef4444';
                ctx.fillRect((-barW / 2) | 0, -r - 12, (barW * hpRatio) | 0, barH);
            }

            ctx.restore();
        }
    },

    _drawProjectiles: function (ctx, camX, camY, camW, camH) {
        for (let i = 0; i < this.projectiles.length; i++) {
            const p = this.projectiles[i];
            const sx = (p.x - camX) | 0;
            const sy = (p.y - camY) | 0;
            const r = p.radius | 0;

            if (sx < -r || sx > camW + r || sy < -r || sy > camH + r) continue;

            ctx.save();
            ctx.fillStyle = p.color || '#ffffff';
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();

            if (p.isAcid) {
                ctx.strokeStyle = '#4ade80';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
            ctx.restore();
        }
    }
};

// ----------------------------------------------------------------------------
// TỰ ĐỘNG KHỞI TẠO ENEMY ENGINE
// ----------------------------------------------------------------------------
if (typeof window !== 'undefined') {
    window.Game.Enemies.init();
}