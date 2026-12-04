/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/combat/combat_skills.js - KỸ NĂNG 3 NHÂN VẬT & THỨC TỈNH VŨ KHÍ
 * ============================================================================
 */

window.Game = window.Game || {};
window.Game.Combat = window.Game.Combat || {};

Object.assign(window.Game.Combat, {
    // ------------------------------------------------------------------------
    // III.7: HỒI NỘ THẦN TỐC (ADRENALINE RUSH) - NÉ HOÀN HẢO +26 NỘ
    // ------------------------------------------------------------------------
    _checkPerfectDodge: function (player, radiusBonus) {
        const enemiesModule = window.Game.Enemies;
        const projectiles = (enemiesModule && Array.isArray(enemiesModule.projectiles)) ? enemiesModule.projectiles : [];
        const currentTimeline = (window.Game.state && window.Game.state.timeline) || 'PRESENT';
        let dodgedBullets = 0;

        for (let i = 0; i < projectiles.length; i++) {
            const proj = projectiles[i];
            if (!proj || proj.dead || proj.hp <= 0) continue;
            if (proj.timeline !== 'ALL' && proj.timeline !== currentTimeline) continue;

            if (Math.hypot(proj.x - player.x, proj.y - player.y) <= (radiusBonus || 68) + (proj.radius || 6)) {
                this._spawnParticles(proj.x, proj.y, '#00f2fe', 6, 150);
                proj.dead = true;
                proj.hp = 0;
                dodgedBullets++;
            }
        }

        if (dodgedBullets > 0) {
            const state = window.Game.state || {};
            // Hồi nộ thần tốc: +26 nộ
            const maxRageCap = state.maxRage || (this._hasRelic('relic_quantum_battery') ? 200 : 100);
            state.rage = Math.min(maxRageCap, (state.rage || 0) + 26);
            player.shield = Math.min(player.maxShield || 100, (player.shield || 0) + 18);

            if (this.skills[2]) {
                this.skills[2].cd = Math.max(0, (this.skills[2].cd || 0) - 2.0);
            }

            player.screenShake = Math.max(player.screenShake || 0, 0.26);
            this._spawnSpaceLightningBurst(player.x, player.y, '#00f2fe', 5, 120);
            this.spawnFloatingText(player.x, player.y - 52, '⚡ NÉ HOÀN HẢO! (+26 NỘ / +18 GIÁP / -2s CHIÊU 2)', '#00f2fe', true);
        }
        return dodgedBullets;
    },

    // ------------------------------------------------------------------------
    // KÍCH HOẠT KỸ NĂNG: XỬ LÝ HỒI CHIÊU, RAGE VÀ CHARGES (USE SKILL)
    // ------------------------------------------------------------------------
    useSkill: function (skillIndex, options) {
        if (window.Game.state && window.Game.state.isPaused) return;
        this._initSpriteSheets();
        this._initObjectPools();

        const skills = this.getActiveSkills();
        const skill = skills[skillIndex];
        if (!skill) return;

        const player = window.Game.player;
        if (!player || player.hp <= 0) return;

        const state = window.Game.state || {};
        const opts = options || {};

        // Lõi Gia Tốc Hồi Chiêu (Haste Matrix - I.10): Giảm 20% maxCd cho 3 skill cơ bản
        const hasHasteMatrix = this._hasRelic('relic_haste_matrix');
        const relicCdMult = (hasHasteMatrix && skillIndex < 3) ? 0.8 : 1.0;

        if (state.adminNoCd === true) {
            for (let i = 0; i < skills.length; i++) {
                skills[i].cd = 0;
                if (skills[i].maxCharges) skills[i].charges = skills[i].maxCharges;
            }
        }

        // Bộ Lưu Trữ Lượng Tử (Quantum Battery - I.8): Tiêu hao 100 nộ/lần
        if (skillIndex === 3) {
            const currentRage = state.rage || 0;
            if (currentRage < 100 && !state.adminNoCd) {
                this.spawnFloatingText(player.x, player.y - 35, 'Cần 100 Nộ!', '#c084fc');
                return;
            }
            if (skill.cd > 0 && !state.adminNoCd) return;
        } else if (skill.maxCharges) {
            // Tốc Biến Đa Tầng (Multi-Dash - III.4): Quản lý charges
            if (skill.charges <= 0 && !state.adminNoCd) return;
        } else {
            if (skill.cd > 0 && !state.adminNoCd) return;
        }

        const weaponKey = state.currentWeapon || 'iron_sword';
        const weapon = this._getCurrentWeaponConfig();
        const aimCfg = this.getSkillAimConfig(skillIndex);
        const effectiveSearchRange = (aimCfg && aimCfg.range) || (weapon && weapon.range) || 240;

        let fireAngle = player.angle || 0;
        if (opts.manualAim && typeof opts.aimAngle === 'number') {
            fireAngle = opts.aimAngle;
            player.angle = fireAngle;
        } else {
            fireAngle = this._applyMicroAutoAim(player, effectiveSearchRange, false, weaponKey);
        }

        const overdriveCdMult = (this.overdriveTimer > 0 && skillIndex === 0) ? 0.6 : 1.0;
        const comboAtkSpeedMult = (this.comboHits >= 15 && skillIndex === 0) ? 0.88 : 1.0;

        if (skill.maxCharges) {
            skill.charges--;
            if (skill.chargeCd <= 0) {
                skill.chargeCd = skill.maxCd * relicCdMult;
            }
            if (skill.charges <= 0) {
                skill.cd = skill.chargeCd;
            }
        } else {
            skill.cd = skill.maxCd * relicCdMult * overdriveCdMult * comboAtkSpeedMult;
        }

        if (skillIndex === 0) {
            this._performBasicAttack(player, weaponKey, weapon, fireAngle, opts);
            return;
        }

        const skillId = skill.id;
        if (skillId === 'blink') {
            this._performShadowBlink(player, weaponKey, weapon, fireAngle);
        } else if (skillId === 'warp') {
            this._performShieldCharge(player, weaponKey, weapon, fireAngle);
        } else if (skillId === 'dash' || skillIndex === 1) {
            this._performDashSlash(player, weaponKey, weapon, fireAngle, opts);
        } else if (skillId === 'shuriken') {
            this._performPhantomShurikens(player, weaponKey, weapon, fireAngle);
        } else if (skillId === 'singularity') {
            this._performEarthquakeSlam(player, weaponKey, weapon);
        } else if (skillId === 'storm' || skillIndex === 2) {
            this._performSuperStorm(player, weaponKey, weapon, fireAngle, opts);
        } else if (skillId === 'overdrive') {
            this._performPhantomOverdrive(player, weaponKey, weapon);
        } else if (skillId === 'abyss') {
            this._performImmortalFortress(player, weaponKey, weapon);
        } else {
            this._performChronoFreeze(player);
        }
    },

    // ------------------------------------------------------------------------
    // III.1: PHÂN THÂN THỜI GIAN (TIME CLONE) - TỒN TẠI 3S TỰ CHÉM QUÁI
    // ------------------------------------------------------------------------
    _spawnTimeClone: function (x, y, angle, damage, weaponKey) {
        const clone = this._getFreeTimeClone();
        if (!clone) return;

        clone.x = x;
        clone.y = y;
        clone.angle = angle;
        clone.damage = damage;
        clone.weaponKey = weaponKey || 'iron_sword';
        clone.color = '#00f2fe';
        clone.life = 3.0;
        clone.maxLife = 3.0;
        clone.attackTimer = 0.25;
        clone.attackInterval = 0.55;
        clone.slashRadius = 115;

        this._spawnParticles(x, y, '#00f2fe', 16, 170);
        this.spawnFloatingText(x, y - 28, '⏳ PHÂN THÂN THỜI GIAN (3s)!', '#00f2fe', true);
    },

    // ------------------------------------------------------------------------
    // KỸ NĂNG: SHADOW ASSASSIN (BLINK, PHI ĐAO, ÁN TỬ HƯ VÔ)
    // ------------------------------------------------------------------------
    _performShadowBlink: function (player, weaponKey, weapon, angle) {
        if (window.Game.Audio && typeof window.Game.Audio.playSlash === 'function') {
            window.Game.Audio.playSlash();
        }
        const dodged = this._checkPerfectDodge(player, 75);
        const baseDmg = this._calculateBaseDamage(weaponKey, weapon);
        const blinkRange = 280;

        this._spawnAfterimage(player, angle, '#ec4899');
        this._spawnParticles(player.x, player.y, '#ec4899', 16, 180);

        const startX = player.x;
        const startY = player.y;
        let finalX = startX;
        let finalY = startY;

        for (let step = 20; step <= blinkRange; step += 20) {
            const tx = startX + Math.cos(angle) * step;
            const ty = startY + Math.sin(angle) * step;
            if (!window.Game.World || typeof window.Game.World.canMoveTo !== 'function' || window.Game.World.canMoveTo(tx, ty)) {
                finalX = tx;
                finalY = ty;
            } else {
                break;
            }
        }

        // Để lại Phân Thân Thời Gian tại vị trí cũ
        this._spawnTimeClone(startX, startY, angle, Math.round(baseDmg * 0.85), weaponKey);

        player.x = finalX;
        player.y = finalY;
        player.dashTime = 0;

        // Aero Boots (I.3): Rải vệt lửa dọc đường Blink
        if (this._hasRelic('relic_aero_boots')) {
            const ft = this._getFreeFireTrail();
            if (ft) {
                ft.x = (startX + finalX) * 0.5;
                ft.y = (startY + finalY) * 0.5;
                ft.radius = 36;
                ft.damage = 32;
                ft.life = 2.2;
                ft.maxLife = 2.2;
            }
        }

        const beam = this._getFreeLaserBeam();
        if (beam) {
            beam.x1 = startX; beam.y1 = startY;
            beam.x2 = finalX; beam.y2 = finalY;
            beam.color = '#ec4899'; beam.coreColor = '#ffffff';
            beam.width = 12; beam.isLightning = false;
            beam.life = 0.25; beam.maxLife = 0.25;
        }

        this._spawnAfterimage(player, angle + Math.PI, '#00f2fe');

        const slash = this._getFreeSlash();
        if (slash) {
            slash.x = player.x; slash.y = player.y; slash.angle = angle;
            slash.radius = 135; slash.arc = Math.PI * 1.4;
            slash.color = '#ec4899'; slash.glow = '#00f2fe';
            slash.isCyber = true; slash.isDashSprite = true;
            slash.swingDir = 1; slash.life = 0.30; slash.maxLife = 0.30;
        }

        this._checkMeleeBulletDeflect(player, angle, 135, Math.PI * 1.4, true, weaponKey);

        const activeEnemies = (window.Game.Enemies && typeof window.Game.Enemies.getActiveList === 'function')
            ? window.Game.Enemies.getActiveList()
            : [];

        for (let i = 0; i < activeEnemies.length; i++) {
            const enemy = activeEnemies[i];
            if (!enemy || enemy.dead || enemy.hp <= 0) continue;
            const segDist = this._pointToSegmentDistance(enemy.x, enemy.y, startX, startY, finalX, finalY);
            const endDist = Math.hypot(enemy.x - finalX, enemy.y - finalY);
            if (segDist <= (enemy.radius || 20) + 55 || endDist <= 135) {
                const dmg = Math.round(baseDmg * (dodged > 0 ? 2.2 : 1.85));
                this._applyDamageToEnemy(enemy, dmg, angle + Math.PI, 120, '#ec4899', weaponKey, 'storm');
            }
        }
    },

    _performPhantomShurikens: function (player, weaponKey, weapon, angle) {
        if (window.Game.Audio && typeof window.Game.Audio.playSlash === 'function') {
            window.Game.Audio.playSlash();
        }
        const baseDmg = this._calculateBaseDamage(weaponKey, weapon);
        const enhanced = this._getEnhancedColors(weaponKey, weapon);
        const fanCount = 5;
        const spreadArc = Math.PI * 0.52;

        for (let i = 0; i < fanCount; i++) {
            const offset = (i / (fanCount - 1) - 0.5) * spreadArc;
            const bladeAngle = angle + offset;
            const shuriken = this._getFreeBullet();
            if (shuriken) {
                shuriken.subType = 'shuriken';
                shuriken.x = player.x + Math.cos(bladeAngle) * 24;
                shuriken.y = player.y + Math.sin(bladeAngle) * 24;
                shuriken.vx = Math.cos(bladeAngle) * 760;
                shuriken.vy = Math.sin(bladeAngle) * 760;
                shuriken.rotation = 0;
                shuriken.traveled = 0;
                shuriken.maxDistance = 410;
                shuriken.radius = 18;
                shuriken.damage = Math.round(baseDmg * 1.35);
                shuriken.bleedDamage = Math.round(baseDmg * 0.28);
                shuriken.returning = false;
                shuriken.returnSpeed = 820;
                shuriken.color = enhanced.isAscended ? enhanced.color : '#f59e0b';
                shuriken.glow = enhanced.isAscended ? enhanced.glow : '#ec4899';
                shuriken.weaponKey = weaponKey;
            }
        }
        this._spawnParticles(player.x, player.y, '#f59e0b', 14, 175);
    },

    _performPhantomOverdrive: function (player, weaponKey, weapon) {
        const state = window.Game.state;
        if (!state) return;

        state.rage = Math.max(0, (state.rage || 0) - 100);
        this.overdriveTimer = 6.0;

        if (window.Game.Audio && typeof window.Game.Audio.playExplosion === 'function') {
            window.Game.Audio.playExplosion();
        }

        player.screenShake = Math.max(player.screenShake || 0, 0.36);
        const baseDmg = this._calculateBaseDamage(weaponKey, weapon);

        const sw = this._getFreeShockwave();
        if (sw) {
            sw.x = player.x; sw.y = player.y; sw.radius = 20; sw.maxRadius = 520;
            sw.color = '#f43f5e'; sw.life = 0.45; sw.maxLife = 0.45;
        }

        this.spawnFloatingText(player.x, player.y - 48, '🌌 ÁN TỬ HƯ VÔ! (+40% TỐC ĐÁNH / +35% CRIT)', '#f43f5e', true);

        const activeEnemies = (window.Game.Enemies && typeof window.Game.Enemies.getActiveList === 'function')
            ? window.Game.Enemies.getActiveList()
            : [];

        for (let i = 0; i < activeEnemies.length; i++) {
            const enemy = activeEnemies[i];
            if (!enemy || enemy.dead || enemy.hp <= 0) continue;
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 520) {
                const beam = this._getFreeLaserBeam();
                if (beam) {
                    beam.x1 = player.x; beam.y1 = player.y;
                    beam.x2 = enemy.x; beam.y2 = enemy.y;
                    beam.color = '#f43f5e'; beam.coreColor = '#fde047';
                    beam.width = 9; beam.isLightning = false;
                    beam.life = 0.35; beam.maxLife = 0.35;
                }
                this._spawnParticles(enemy.x, enemy.y, '#f43f5e', 12, 200);
                this._applyDamageToEnemy(enemy, Math.round(baseDmg * 3.1), Math.atan2(enemy.y - player.y, enemy.x - player.x), 150, '#f43f5e', weaponKey, 'storm');
            }
        }
    },

    // ------------------------------------------------------------------------
    // KỸ NĂNG: IRON JUGGERNAUT (KHIÊN ĐỘT KÍCH, ĐỊA CHẤN, PHÁO ĐÀI BẤT DIỆT)
    // ------------------------------------------------------------------------
    _performShieldCharge: function (player, weaponKey, weapon, angle) {
        if (window.Game.Audio && typeof window.Game.Audio.playExplosion === 'function') {
            window.Game.Audio.playExplosion();
        }
        this._checkPerfectDodge(player, 80);

        const shieldGain = Math.round((player.maxShield || 100) * 0.25);
        player.shield = Math.min(player.maxShield || 100, (player.shield || 0) + shieldGain);
        this.spawnFloatingText(player.x, player.y - 40, `🛡️ KHIÊN ĐỘT KÍCH (+${shieldGain} GIÁP)!`, '#eab308', true);

        this._spawnTimeClone(player.x, player.y, angle, Math.round(this._calculateBaseDamage(weaponKey, weapon) * 0.9), weaponKey);

        const dashDuration = 0.18;
        const dashDistance = 230;
        const baseDmg = this._calculateBaseDamage(weaponKey, weapon);

        player.dashTime = dashDuration;
        this.dashState = {
            startX: player.x, startY: player.y, angle,
            speed: dashDistance / dashDuration,
            duration: dashDuration, timeLeft: dashDuration,
            damage: Math.round(baseDmg * 1.9),
            stunDuration: 1.5,
            weaponKey, dashColor: '#f59e0b',
            afterimagesSpawned: 0, hitIds: new Set()
        };

        const slash = this._getFreeSlash();
        if (slash) {
            slash.x = player.x; slash.y = player.y; slash.angle = angle;
            slash.radius = 135; slash.arc = Math.PI;
            slash.color = '#f59e0b'; slash.glow = '#fde047';
            slash.isCyber = true; slash.isDashSprite = true;
            slash.swingDir = 1; slash.life = 0.30; slash.maxLife = 0.30;
        }

        this._checkMeleeBulletDeflect(player, angle, 135, Math.PI, true, weaponKey);
    },

    // III.9: CHẤN ĐỘNG ĐẤT SÂU (FISSURE STUN) - CHOÁNG QUÁI 2S, CHẬM BOSS 50%
    _performEarthquakeSlam: function (player, weaponKey, weapon) {
        if (window.Game.Audio && typeof window.Game.Audio.playExplosion === 'function') {
            window.Game.Audio.playExplosion();
        }

        player.screenShake = 0.42;
        const slamRadius = 260;
        const baseDmg = this._calculateBaseDamage(weaponKey, weapon);
        const slamDamage = Math.round(baseDmg * 2.35);

        const sw = this._getFreeShockwave();
        if (sw) {
            sw.x = player.x; sw.y = player.y; sw.radius = 20; sw.maxRadius = slamRadius;
            sw.color = '#ea580c'; sw.life = 0.45; sw.maxLife = 0.45;
        }

        const mz = this._getFreeMagmaZone();
        if (mz) {
            mz.x = player.x; mz.y = player.y; mz.radius = slamRadius;
            mz.life = 4.0; mz.maxLife = 4.0;
            mz.tickTimer = 0.4; mz.tickDamage = Math.round(baseDmg * 0.45);
            mz.weaponKey = weaponKey;
        }

        this._spawnParticles(player.x, player.y, '#ea580c', 32, 220);
        this._spawnParticles(player.x, player.y, '#fde047', 18, 180);

        const activeEnemies = (window.Game.Enemies && typeof window.Game.Enemies.getActiveList === 'function')
            ? window.Game.Enemies.getActiveList()
            : [];

        for (let i = 0; i < activeEnemies.length; i++) {
            const enemy = activeEnemies[i];
            if (!enemy || enemy.dead || enemy.hp <= 0) continue;
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= slamRadius + (enemy.radius || 22)) {
                if (enemy.isBoss) {
                    enemy.slowTimer = Math.max(enemy.slowTimer || 0, 3.0);
                    enemy.slowFactor = 0.50; // Làm chậm Boss 50%
                    this.spawnFloatingText(enemy.x, enemy.y - 20, 'LÀM CHẬM BOSS 50%!', '#ea580c');
                } else {
                    enemy.stunTimer = Math.max(enemy.stunTimer || 0, 2.0); // Choáng quái thường 2s
                    this.spawnFloatingText(enemy.x, enemy.y - 20, 'CHOÁNG 2s!', '#ea580c');
                }
                this._applyDamageToEnemy(enemy, slamDamage, Math.atan2(enemy.y - player.y, enemy.x - player.x), 240, '#ea580c', weaponKey, 'storm');
            }
        }
    },

    // III.6: PHÁO ĐÀI XUNG KÍCH (FORTRESS SHOCKWAVE) - ĐẨY LÙI QUÁI 200PX
    _performImmortalFortress: function (player, weaponKey, weapon) {
        const state = window.Game.state;
        if (!state) return;

        state.rage = Math.max(0, (state.rage || 0) - 100);
        this.fortressTimer = 7.0;
        this.fortressPulseTimer = 0.2;

        player.shield = player.maxShield || 110;
        player.hp = Math.min(player.maxHp || 175, player.hp + Math.round((player.maxHp || 175) * 0.30));

        if (window.Game.Audio && typeof window.Game.Audio.playLevelUp === 'function') {
            window.Game.Audio.playLevelUp();
        }

        player.screenShake = 0.38;

        const sw1 = this._getFreeShockwave();
        if (sw1) { sw1.x = player.x; sw1.y = player.y; sw1.radius = 20; sw1.maxRadius = 360; sw1.color = '#3b82f6'; sw1.life = 0.55; sw1.maxLife = 0.55; }
        const sw2 = this._getFreeShockwave();
        if (sw2) { sw2.x = player.x; sw2.y = player.y; sw2.radius = 15; sw2.maxRadius = 280; sw2.color = '#f59e0b'; sw2.life = 0.45; sw2.maxLife = 0.45; }

        this.spawnFloatingText(player.x, player.y - 48, '🌟 PHÁO ĐÀI XUNG KÍCH (ĐẨY LÙI 200px)!', '#38bdf8', true);

        // Đẩy lùi toàn bộ quái vật ra xa 200px
        const activeEnemies = (window.Game.Enemies && typeof window.Game.Enemies.getActiveList === 'function')
            ? window.Game.Enemies.getActiveList()
            : [];

        for (let i = 0; i < activeEnemies.length; i++) {
            const enemy = activeEnemies[i];
            if (!enemy || enemy.dead || enemy.hp <= 0) continue;
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 300) {
                const angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
                const pushX = enemy.x + Math.cos(angle) * 200;
                const pushY = enemy.y + Math.sin(angle) * 200;
                if (!window.Game.World || typeof window.Game.World.canMoveTo !== 'function' || window.Game.World.canMoveTo(pushX, pushY)) {
                    enemy.x = pushX;
                    enemy.y = pushY;
                }
                this._spawnParticles(enemy.x, enemy.y, '#3b82f6', 10, 180);
            }
        }
    },

    // ------------------------------------------------------------------------
    // KỸ NĂNG: TIME TRAVELER (DASH CHÉM, TÀN DƯ, BÃO TỪ, NGƯNG ĐỌNG)
    // ------------------------------------------------------------------------
    _performDashSlash: function (player, weaponKey, weapon, angle, opts) {
        if (window.Game.Audio && typeof window.Game.Audio.playSlash === 'function') {
            window.Game.Audio.playSlash();
        }

        const dodgedBullets = this._checkPerfectDodge(player, 68);
        const dashDuration = 0.15;
        const dashDistance = 240;
        const dashSpeed = dashDistance / dashDuration;
        const baseDmg = this._calculateBaseDamage(weaponKey, weapon);
        const enhanced = this._getEnhancedColors(weaponKey, weapon);

        const startX = player.x;
        const startY = player.y;

        // Phân Thân Thời Gian tự chém quái trong 3 giây
        this._spawnTimeClone(startX, startY, angle, Math.round(baseDmg * 0.95), weaponKey);

        // Aero Boots (I.3): Tạo vệt lửa thiêu đốt tại điểm lướt
        if (this._hasRelic('relic_aero_boots')) {
            const ft = this._getFreeFireTrail();
            if (ft) {
                ft.x = startX;
                ft.y = startY;
                ft.radius = 36;
                ft.damage = 32;
                ft.life = 2.2;
                ft.maxLife = 2.2;
            }
        }

        player.dashTime = dashDuration;

        this.dashState = {
            startX: startX, startY: startY, angle, speed: dashSpeed,
            duration: dashDuration, timeLeft: dashDuration,
            damage: Math.round(baseDmg * (dodgedBullets > 0 ? 1.95 : 1.65)),
            weaponKey, dashColor: enhanced.isAscended ? enhanced.color : '#00f2fe',
            afterimagesSpawned: 0, hitIds: new Set()
        };

        const echo = this._getFreeSpacetimeEcho();
        if (echo) {
            echo.x = startX;
            echo.y = startY;
            echo.angle = angle;
            echo.delay = 1.5;
            echo.radius = 140;
            echo.damage = Math.round(baseDmg * 1.10);
            echo.color = '#00f2fe';
            echo.weaponKey = weaponKey;
            echo.triggered = false;
            echo.life = 1.85;
            echo.maxLife = 1.85;
        }

        const slash = this._getFreeSlash();
        if (slash) {
            slash.x = player.x; slash.y = player.y; slash.angle = angle;
            slash.radius = 140; slash.arc = Math.PI;
            slash.color = this.dashState.dashColor;
            slash.glow = '#ffffff';
            slash.isCyber = true;
            slash.isDashSprite = true;
            slash.swingDir = 1;
            slash.life = 0.30; slash.maxLife = 0.30;
        }

        this._checkMeleeBulletDeflect(player, angle, 140, Math.PI, true, weaponKey);

        this._spawnAfterimage(player, angle, this.dashState.dashColor);
        this.dashState.afterimagesSpawned = 1;
        this._spawnParticles(player.x, player.y, this.dashState.dashColor, 12, 150);
    },

    _spawnAfterimage: function (player, angle, color) {
        const ai = this._getFreeAfterimage();
        if (ai) {
            ai.x = player.x; ai.y = player.y; ai.angle = angle;
            ai.radius = player.radius || 20;
            ai.weapon = (window.Game.state && window.Game.state.currentWeapon) || 'iron_sword';
            ai.color = color || '#00f2fe';
            ai.life = 0.38; ai.maxLife = 0.38;
        }
    },

    // III.2: BÃO TỪ HÚT MÁU (VORTEX LEECH) - HỒI 15% SÁT THƯƠNG THÀNH MÁU
    _performSuperStorm: function (player, weaponKey, weapon, angle, opts) {
        if (window.Game.Audio && typeof window.Game.Audio.playExplosion === 'function') {
            window.Game.Audio.playExplosion();
        }

        player.screenShake = 0.35;
        const stormRadius = 250;
        const baseDmg = this._calculateBaseDamage(weaponKey, weapon);
        const skillDamage = Math.round(baseDmg * 2.2);
        const enhanced = this._getEnhancedColors(weaponKey, weapon);
        const mainColor = enhanced.isAscended ? enhanced.color : '#ff0844';

        const activeEnemies = (window.Game.Enemies && typeof window.Game.Enemies.getActiveList === 'function')
            ? window.Game.Enemies.getActiveList()
            : [];

        for (let i = 0; i < activeEnemies.length; i++) {
            const enemy = activeEnemies[i];
            if (!enemy || enemy.dead || enemy.hp <= 0) continue;
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= stormRadius && dist > 15) {
                const pullPower = Math.min(65, (stormRadius - dist) * 0.45 + 25);
                const pullAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
                const nx = enemy.x + Math.cos(pullAngle) * pullPower;
                const ny = enemy.y + Math.sin(pullAngle) * pullPower;
                if (!window.Game.World || typeof window.Game.World.canMoveTo !== 'function' || window.Game.World.canMoveTo(nx, ny)) {
                    enemy.x = nx;
                    enemy.y = ny;
                }
            }
        }

        const sw = this._getFreeShockwave();
        if (sw) {
            sw.x = player.x; sw.y = player.y; sw.radius = 25; sw.maxRadius = stormRadius;
            sw.color = mainColor; sw.life = 0.42; sw.maxLife = 0.42;
        }

        const slash = this._getFreeSlash();
        if (slash) {
            slash.x = player.x; slash.y = player.y; slash.angle = angle;
            slash.radius = stormRadius * 0.9; slash.arc = Math.PI * 2;
            slash.color = mainColor; slash.glow = enhanced.isAscended ? enhanced.glow : '#ffb199';
            slash.isCyber = true; slash.isScythe = true;
            slash.life = 0.36; slash.maxLife = 0.36;
        }

        for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            const beam = this._getFreeLaserBeam();
            if (beam) {
                beam.x1 = player.x; beam.y1 = player.y;
                beam.x2 = player.x + Math.cos(a) * stormRadius;
                beam.y2 = player.y + Math.sin(a) * stormRadius;
                beam.color = mainColor; beam.coreColor = '#fde047';
                beam.width = 8; beam.isLightning = true;
                beam.life = 0.32; beam.maxLife = 0.32;
            }
        }

        this._spawnParticles(player.x, player.y, mainColor, 34, 230);
        this._spawnParticles(player.x, player.y, enhanced.particle || '#fde047', 18, 190);

        let totalStormDamage = 0;

        for (let i = 0; i < activeEnemies.length; i++) {
            const enemy = activeEnemies[i];
            if (!enemy || enemy.dead || enemy.hp <= 0) continue;
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= stormRadius + (enemy.radius || 22)) {
                this._applyDamageToEnemy(enemy, skillDamage, Math.atan2(enemy.y - player.y, enemy.x - player.x), 210, mainColor, weaponKey, 'storm');
                totalStormDamage += skillDamage;
            }
        }

        // Vortex Leech (III.2): Hồi 15% tổng sát thương bão thành Máu
        if (totalStormDamage > 0 && player && player.hp > 0) {
            const leechHeal = Math.min(Math.round((player.maxHp || 175) * 0.4), Math.round(totalStormDamage * 0.15));
            if (leechHeal > 0) {
                player.hp = Math.min(player.maxHp || 175, player.hp + leechHeal);
                this.spawnFloatingText(player.x, player.y - 36, `💚 +${leechHeal} HP (BÃO TỪ HÚT MÁU)`, '#4ade80', true);
            }
        }
    },

    _performChronoFreeze: function (player) {
        const state = window.Game.state;
        if (!state) return;

        state.rage = Math.max(0, (state.rage || 0) - 100);
        state.chronoFreezeTimer = 3.2;

        if (window.Game.Audio && typeof window.Game.Audio.playFreeze === 'function') {
            window.Game.Audio.playFreeze();
        }

        player.screenShake = Math.max(player.screenShake || 0, 0.28);

        const sw1 = this._getFreeShockwave();
        if (sw1) { sw1.x = player.x; sw1.y = player.y; sw1.radius = 20; sw1.maxRadius = 1100; sw1.color = '#a855f7'; sw1.life = 0.65; sw1.maxLife = 0.65; }
        const sw2 = this._getFreeShockwave();
        if (sw2) { sw2.x = player.x; sw2.y = player.y; sw2.radius = 10; sw2.maxRadius = 900; sw2.color = '#00f2fe'; sw2.life = 0.55; sw2.maxLife = 0.55; }

        this._spawnParticles(player.x, player.y, '#a855f7', 36, 260);
        this._spawnParticles(player.x, player.y, '#00f2fe', 30, 220);
        this.spawnFloatingText(player.x, player.y - 42, '⏳ NGƯNG ĐỌNG THỜI GIAN (3.2s)!', '#00f2fe', true);
    }
});

// ----------------------------------------------------------------------------
// TỰ ĐỘNG KHỞI TẠO COMBAT ENGINE KHI LOAD ĐỦ CẢ 2 SCRIPT
// ----------------------------------------------------------------------------
if (typeof window !== 'undefined' && window.Game.Combat && typeof window.Game.Combat.init === 'function') {
    window.Game.Combat.init();
}