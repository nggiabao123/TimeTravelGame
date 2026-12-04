/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/combat/bosses.js - AI, MULTI-PHASE & BỘ CHIÊU THỨC 3 MINI-BOSS + FINAL BOSS
 * CHUẨN HIỆU NĂNG: 60 - 120 FPS CANVAS TRÊN THIẾT BỊ DI ĐỘNG
 * ============================================================================
 */

window.Game = window.Game || {};
window.Game.Enemies = window.Game.Enemies || {};

Object.assign(window.Game.Enemies, {
    /**
     * KHỞI TẠO 3 MINI-BOSS KỶ NGUYÊN & CHÚA TỂ THỜI KHÔNG (BOSS TOÀN CỤC)
     */
    _initBosses: function () {
        // Xóa bỏ dữ liệu boss cũ (nếu có) trước khi khởi tạo mới để tránh trùng lặp
        this.list = this.list.filter(e => !e.isBoss && !e.isMiniBoss);

        const loop = (window.Game.state && window.Game.state.loopLevel) || 1;
        const bossMult = Math.pow(1.85, Math.max(0, loop - 1));
        const bossInitialHp = Math.round(22000 * bossMult);
        const bossInitialDmg = Math.round(42 * Math.pow(1.5, Math.max(0, loop - 1)));
        const bossInitialGold = Math.round(1200 * Math.pow(1.5, Math.max(0, loop - 1)));

        // 4. 3 MINI-BOSS KỶ NGUYÊN (isMiniBoss: true)
        const miniBossLoopMult = Math.pow(1.75, Math.max(0, loop - 1));
        const miniBossDmgMult = Math.pow(1.45, Math.max(0, loop - 1));

        // 4A. PAST (1620, 1740): [BOSS PHỤ] Cự Thạch Hộ Pháp
        const pastMiniPt = this._findSafePosition(1620, 1740);
        const pastMiniHp = Math.round(2600 * miniBossLoopMult);
        this.list.push({
            id: 'miniboss_past',
            timeline: 'PAST',
            type: 'ancient',
            subType: 'ancient_miniboss',
            role: 'miniboss',
            baseName: '[MINI-BOSS] Cự Thạch Hộ Pháp',
            name: '[MINI-BOSS] Cự Thạch Hộ Pháp',
            isBoss: false,
            isMiniBoss: true,
            isElite: true,
            isTanker: false,
            isKiter: false,
            x: pastMiniPt.x,
            y: pastMiniPt.y,
            spawnX: pastMiniPt.x,
            spawnY: pastMiniPt.y,
            baseHp: 2600,
            hp: pastMiniHp,
            maxHp: pastMiniHp,
            baseSpeed: 96,
            speed: 96,
            baseRadius: 34,
            radius: 34,
            baseDamage: 32,
            damage: Math.round(32 * miniBossDmgMult),
            baseGoldReward: 400,
            goldReward: Math.round(400 * miniBossDmgMult),
            baseExpReward: 190,
            expReward: Math.round(190 * Math.pow(1.3, Math.max(0, loop - 1))),
            stoneArmorActive: true,
            slamComboCd: 4.5,
            attackCd: 0,
            shootCd: 2.2,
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
            patrolAngle: 0,
            facingAngle: Math.PI / 2
        });

        // 4B. PRESENT (2220, 1740): [BOSS PHỤ] Mẫu Hoàng Độc Tố
        const presentMiniPt = this._findSafePosition(2220, 1740);
        const presentMiniHp = Math.round(2900 * miniBossLoopMult);
        this.list.push({
            id: 'miniboss_present',
            timeline: 'PRESENT',
            type: 'mutant',
            subType: 'mutant_miniboss',
            role: 'miniboss',
            baseName: '[MINI-BOSS] Mẫu Hoàng Độc Tố',
            name: '[MINI-BOSS] Mẫu Hoàng Độc Tố',
            isBoss: false,
            isMiniBoss: true,
            isElite: true,
            isTanker: false,
            isKiter: false,
            x: presentMiniPt.x,
            y: presentMiniPt.y,
            spawnX: presentMiniPt.x,
            spawnY: presentMiniPt.y,
            baseHp: 2900,
            hp: presentMiniHp,
            maxHp: presentMiniHp,
            baseSpeed: 114,
            speed: 114,
            baseRadius: 34,
            radius: 34,
            baseDamage: 34,
            damage: Math.round(34 * miniBossDmgMult),
            baseGoldReward: 430,
            goldReward: Math.round(430 * miniBossDmgMult),
            baseExpReward: 210,
            expReward: Math.round(210 * Math.pow(1.3, Math.max(0, loop - 1))),
            acidBarrageCd: 2.5,
            summonBroodCd: 8.5,
            strafeDir: 1,
            strafeTimer: 2.0,
            attackCd: 0,
            shootCd: 2.5,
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
            patrolAngle: 0,
            facingAngle: Math.PI / 2
        });

        // 4C. FUTURE (1920, 1720): [BOSS PHỤ] Chiến Giáp Phản Quang
        const futureMiniPt = this._findSafePosition(1920, 1720);
        const futureMiniHp = Math.round(3300 * miniBossLoopMult);
        this.list.push({
            id: 'miniboss_future',
            timeline: 'FUTURE',
            type: 'robot',
            subType: 'robot_miniboss',
            role: 'miniboss',
            baseName: '[MINI-BOSS] Chiến Giáp Phản Quang',
            name: '[MINI-BOSS] Chiến Giáp Phản Quang',
            isBoss: false,
            isMiniBoss: true,
            isElite: true,
            isTanker: false,
            isKiter: false,
            x: futureMiniPt.x,
            y: futureMiniPt.y,
            spawnX: futureMiniPt.x,
            spawnY: futureMiniPt.y,
            baseHp: 3300,
            hp: futureMiniHp,
            maxHp: futureMiniHp,
            baseSpeed: 120,
            speed: 120,
            baseRadius: 35,
            radius: 35,
            baseDamage: 38,
            damage: Math.round(38 * miniBossDmgMult),
            baseGoldReward: 480,
            goldReward: Math.round(480 * miniBossDmgMult),
            baseExpReward: 230,
            expReward: Math.round(230 * Math.pow(1.3, Math.max(0, loop - 1))),
            mirrorShieldActive: false,
            mirrorShieldTimer: 0,
            mirrorShieldCd: 4.5,
            stunTimer: 0,
            strafeDir: -1,
            strafeTimer: 1.8,
            attackCd: 0,
            shootCd: 1.8,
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
            patrolAngle: 0,
            facingAngle: Math.PI / 2
        });

        // 5. CHÚA TỂ THỜI KHÔNG (Boss Toàn Cục)
        this.list.push({
            id: 'chrono_boss',
            timeline: 'ALL',
            type: 'boss',
            subType: 'boss',
            role: 'boss',
            baseName: 'CHÚA TỂ THỜI KHÔNG',
            name: 'CHÚA TỂ THỜI KHÔNG',
            isBoss: true,
            isMiniBoss: false,
            isElite: false,
            isTanker: false,
            isKiter: false,
            x: 1920,
            y: 1050,
            spawnX: 1920,
            spawnY: 1050,
            baseHp: 22000,
            hp: bossInitialHp,
            maxHp: bossInitialHp,
            baseSpeed: 115,
            speed: 115,
            baseRadius: 48,
            radius: 48,
            baseDamage: 42,
            damage: bossInitialDmg,
            baseGoldReward: 1200,
            goldReward: bossInitialGold,
            baseExpReward: 500,
            expReward: 500,
            shieldTimeline: 'PAST',
            nextShieldTimeline: null,
            phaseShiftTimer: 8.0,
            phaseShiftWarningActive: false,
            shatterAvailable: true,
            stunTimer: 0,
            spiralOffset: 0,
            attackCd: 0,
            shootCd: 1.5,
            radialCd: 2.8,
            dashCd: 5.2,
            isDashing: false,
            dashTimer: 0,
            dashVx: 0,
            dashVy: 0,
            satelliteAngle: 0,
            satelliteHitCd: 0,
            meteorCd: 4.5,
            timeWarpCd: 7.5,
            phase: 1,
            freezeTimer: 0,
            burnTimer: 0,
            burnDps: 0,
            burnTickTimer: 0,
            hitFlash: 0,
            lastHitTime: 0,
            dead: false,
            respawnTimer: 0,
            patrolAngle: 0,
            facingAngle: Math.PI / 2
        });
    },

    /**
     * CẬP NHẬT CHỈ SỐ MINI-BOSS THEO VÒNG LẶP (LOOP LEVEL)
     */
    _applyMiniBossRoll: function (e, loop, loopMult) {
        const dmgMult = Math.pow(1.45, Math.max(0, loop - 1));
        e.name = e.baseName;
        e.radius = e.baseRadius;
        e.maxHp = Math.round(e.baseHp * loopMult);
        e.hp = e.maxHp;
        e.damage = Math.round(e.baseDamage * dmgMult);
        e.speed = e.baseSpeed;
        e.goldReward = Math.round(e.baseGoldReward * dmgMult);
        e.expReward = Math.round(e.baseExpReward * Math.pow(1.3, Math.max(0, loop - 1)));
        e.isElite = true;
        e.evadeCd = 0;
        e.evadeTimer = 0;

        if (e.subType === 'ancient_miniboss') {
            e.stoneArmorActive = true;
            e.slamComboCd = 4.0;
        } else if (e.subType === 'mutant_miniboss') {
            e.acidBarrageCd = 2.4;
            e.summonBroodCd = 8.5;
        } else if (e.subType === 'robot_miniboss') {
            e.mirrorShieldActive = false;
            e.mirrorShieldTimer = 0;
            e.mirrorShieldCd = 4.5;
            e.stunTimer = 0;
        }
    },

    /**
     * TRIỆU HỒI ẤU TRÙNG TỰ BẠO CỦA MINI-BOSS HIỆN TẠI (MẪU HOÀNG ĐỘC TỐ)
     */
    _spawnMutantMinions: function (queen) {
        const activeMinions = this.list.filter(
            m => m.isSummonedMinion && !m.dead && m.hp > 0 && m.parentId === queen.id
        );
        if (activeMinions.length >= 4) return;

        const loop = (window.Game.state && window.Game.state.loopLevel) || 1;
        const hpMult = Math.pow(1.6, Math.max(0, loop - 1));
        const dmgMult = Math.pow(1.4, Math.max(0, loop - 1));

        for (let s = 0; s < 2; s++) {
            const angle = (queen.facingAngle || 0) + (s === 0 ? -0.65 : 0.65);
            const sx = queen.x + Math.cos(angle) * (queen.radius + 24);
            const sy = queen.y + Math.sin(angle) * (queen.radius + 24);
            const safePt = this._findSafePosition(sx, sy);
            const minionHp = Math.round(95 * hpMult);

            this.list.push({
                id: `mutant_minion_${performance.now()}_${Math.random()}`,
                parentId: queen.id,
                isSummonedMinion: true,
                timeline: 'PRESENT',
                type: 'mutant',
                subType: 'mutant_minion',
                role: 'melee',
                baseName: 'Ấu Trùng Tự Bạo',
                name: 'Ấu Trùng Tự Bạo',
                isBoss: false,
                isMiniBoss: false,
                isElite: false,
                isTanker: false,
                isKiter: false,
                x: safePt.x,
                y: safePt.y,
                spawnX: safePt.x,
                spawnY: safePt.y,
                baseHp: 95,
                hp: minionHp,
                maxHp: minionHp,
                baseSpeed: 220,
                speed: 220,
                baseRadius: 14,
                radius: 14,
                baseDamage: 18,
                damage: Math.round(18 * dmgMult),
                baseGoldReward: 15,
                goldReward: 15,
                baseExpReward: 12,
                expReward: 12,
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
                patrolAngle: 0,
                facingAngle: angle,
                kamikazeActive: true,
                kamikazeTimer: 3.4,
                kamikazeMaxTimer: 3.4
            });
        }

        this.healWaves.push({
            x: queen.x,
            y: queen.y,
            radius: 16,
            maxRadius: 145,
            color: 'rgba(168, 85, 247, 0.85)',
            alpha: 1.0
        });

        if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
            window.Game.Combat.spawnFloatingText(queen.x, queen.y - queen.radius - 26, '☣️ TRIỆU HỒI ẤU TRÙNG TỰ BẠO!', '#c084fc', true);
        }
    },

    /**
     * ĐẶT LẠI TRẠNG THÁI BOSS KHI HỒI PHỤC / NGƯỜI CHƠI HỒI SINH
     */
    _resetBossStateOnHeal: function (e) {
        if (e.isMiniBoss && e.subType === 'robot_miniboss') {
            e.mirrorShieldActive = false;
            e.mirrorShieldTimer = 0;
            e.mirrorShieldCd = 4.5;
            e.stunTimer = 0;
        }
        if (e.isBoss) {
            e.phase = 1;
            e.shieldTimeline = 'PAST';
            e.nextShieldTimeline = null;
            e.phaseShiftTimer = 8.0;
            e.phaseShiftWarningActive = false;
            e.shatterAvailable = true;
            e.stunTimer = 0;
        }
    },

    _onPlayerRespawnBosses: function () {
        for (let i = 0; i < this.list.length; i++) {
            const e = this.list[i];
            if (e.isBoss && !e.dead && e.hp > 0) {
                e.x = 1920;
                e.y = 1050;
                e.isDashing = false;
                e.dashTimer = 0;
                e.hp = e.maxHp;
                e.phase = 1;
                e.shieldTimeline = 'PAST';
                e.nextShieldTimeline = null;
                e.phaseShiftTimer = 8.0;
                e.phaseShiftWarningActive = false;
                e.shatterAvailable = true;
                e.stunTimer = 0;
            } else if (e.isMiniBoss && !e.dead && e.hp > 0) {
                e.x = e.spawnX;
                e.y = e.spawnY;
                e.hp = e.maxHp;
            }
        }
    },

    _onBossRespawn: function (enemy) {
        if (enemy.subType === 'ancient_miniboss') enemy.stoneArmorActive = true;
        if (enemy.subType === 'robot_miniboss') {
            enemy.mirrorShieldActive = false;
            enemy.mirrorShieldTimer = 0;
            enemy.mirrorShieldCd = 4.5;
        }
        if (enemy.isBoss) {
            enemy.phase = 1;
            enemy.shieldTimeline = 'PAST';
            enemy.nextShieldTimeline = null;
            enemy.phaseShiftTimer = 8.0;
            enemy.phaseShiftWarningActive = false;
            enemy.shatterAvailable = true;
            enemy.isDashing = false;
            enemy.dashTimer = 0;
        }
    },

    /**
     * XỬ LÝ GIÁP ĐÁ, KHIÊN GƯƠNG & KHIÊN LỆCH PHA KỶ NGUYÊN CỦA BOSS KHI NHẬN SÁT THƯƠNG
     */
    _handleBossDamageMitigation: function (enemy, amount, isThornDamage, hitDist, srcX, srcY) {
        let finalAmount = amount;
        let isVulnerableHit = false;
        let isShieldBlocked = false;

        // 1. MINI-BOSS TƯƠNG LAI: KHIÊN GƯƠNG LƯỢNG TỬ
        if (enemy.isMiniBoss && enemy.subType === 'robot_miniboss' && enemy.mirrorShieldActive && !isThornDamage) {
            const usingRangedGun = this._isPlayerUsingRangedGun();
            const isMeleeStrike = hitDist <= 150 && !usingRangedGun;

            if (isMeleeStrike) {
                // Đòn cận chiến phá vỡ Khiên Gương & gây choáng
                enemy.mirrorShieldActive = false;
                enemy.mirrorShieldTimer = 0;
                enemy.mirrorShieldCd = 8.0;
                enemy.stunTimer = 1.2;
                finalAmount *= 1.35;
                isVulnerableHit = true;

                this.healWaves.push({
                    x: enemy.x, y: enemy.y, radius: 15, maxRadius: 150,
                    color: 'rgba(0, 242, 254, 0.9)', alpha: 1.0
                });

                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 28, '💥 PHÁ VỠ KHIÊN GƯƠNG! (+35% ST)', '#00f2fe', true);
                }
            } else if (usingRangedGun || hitDist > 150) {
                // Phản xạ đạn súng laser sang người chơi
                finalAmount *= 0.08;
                isShieldBlocked = true;

                const reflectAngle = Math.atan2(srcY - enemy.y, srcX - enemy.x);
                this.projectiles.push({
                    x: enemy.x + Math.cos(reflectAngle) * (enemy.radius + 10),
                    y: enemy.y + Math.sin(reflectAngle) * (enemy.radius + 10),
                    vx: Math.cos(reflectAngle) * 520,
                    vy: Math.sin(reflectAngle) * 520,
                    radius: 9,
                    damage: Math.max(22, Math.round(enemy.damage * 1.15)),
                    color: '#ff0844',
                    timeline: enemy.timeline,
                    life: 2.2,
                    isReflectedLaser: true,
                    sourceEnemy: enemy
                });

                this.shieldDeflections.push({
                    x: enemy.x + Math.cos(reflectAngle) * (enemy.radius + 10),
                    y: enemy.y + Math.sin(reflectAngle) * (enemy.radius + 10),
                    angle: reflectAngle,
                    color: '#ff0844',
                    life: 0.4,
                    maxLife: 0.4
                });

                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 26, '⚡ PHẢN XẠ LASER LƯỢNG TỬ!', '#ff0844', true);
                }
            }
        }

        // 2. MINI-BOSS QUÁ KHỨ: GIÁP ĐÁ CỔ ĐẠI (-60% ST TẦM XA)
        if (enemy.isMiniBoss && enemy.subType === 'ancient_miniboss' && enemy.stoneArmorActive && !isThornDamage) {
            if (hitDist > 185 || this._isPlayerUsingRangedGun()) {
                finalAmount *= 0.40;
                isShieldBlocked = true;

                const deflectAngle = Math.atan2(srcY - enemy.y, srcX - enemy.x);
                this.shieldDeflections.push({
                    x: enemy.x + Math.cos(deflectAngle) * (enemy.radius + 6),
                    y: enemy.y + Math.sin(deflectAngle) * (enemy.radius + 6),
                    angle: deflectAngle,
                    color: '#f59e0b',
                    life: 0.3,
                    maxLife: 0.3
                });

                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(enemy.x, enemy.y - enemy.radius - 24, '🪨 GIÁP ĐÁ CỔ ĐẠI (-60% ST TẦM XA)', '#f59e0b', true);
                }
            }
        }

        // 4. KHIÊN LỆCH PHA CỦA CHÚA TỂ THỜI KHÔNG
        if (enemy.isBoss) {
            const currentTimeline = (window.Game.state && window.Game.state.timeline) || 'PRESENT';
            const requiredTimeline = enemy.shieldTimeline || 'PAST';

            if (currentTimeline !== requiredTimeline && !(enemy.stunTimer > 0)) {
                finalAmount *= 0.05;
                const reducedDmg = Math.max(1, Math.round(finalAmount));
                enemy.hp = Math.max(0, enemy.hp - reducedDmg);
                enemy.hitFlash = 0.08;

                if (!isThornDamage) {
                    const backlashDmg = Math.max(10, Math.round(enemy.damage * 0.45));
                    this._applyDamageToPlayer(backlashDmg, null);
                }

                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(
                        enemy.x,
                        enemy.y - enemy.radius - 18,
                        `PHẢN CHẤN LỆCH PHA! (Đổi sang ${enemy.shieldTimeline})`,
                        '#ff0844',
                        true
                    );
                }

                if (enemy.hp <= 0) this._handleEnemyDeath(enemy);
                return { handledReturn: true };
            }

            if (enemy.stunTimer > 0) {
                finalAmount *= 1.35;
                isVulnerableHit = true;
            }
        }

        return {
            handledReturn: false,
            finalAmount: finalAmount,
            isVulnerableHit: isVulnerableHit,
            isShieldBlocked: isShieldBlocked
        };
    },

    /**
     * KÍCH HOẠT HIỆU ỨNG TELEGRAPH CỦA BOSS (METEOR / BOSS_DASH)
     */
    _triggerBossTelegraph: function (tg, player) {
        if (tg.type === 'METEOR') {
            this.healWaves.push({
                x: tg.x,
                y: tg.y,
                radius: 10,
                maxRadius: tg.radius,
                color: 'rgba(244, 63, 94, 0.85)',
                alpha: 1.0
            });

            if (player && player.hp > 0) {
                const dist = Math.hypot(player.x - tg.x, player.y - tg.y);
                if (dist <= tg.radius + (player.radius || 20) - 4) {
                    this._applyDamageToPlayer(tg.damage || 45, tg.sourceBoss || null);
                }
            }
        } else if (tg.type === 'BOSS_DASH' && tg.sourceBoss && !tg.sourceBoss.dead) {
            const boss = tg.sourceBoss;
            boss.isDashing = true;
            boss.dashTimer = 0.48;
            boss.dashVx = Math.cos(tg.angle) * 640;
            boss.dashVy = Math.sin(tg.angle) * 640;
        }
    },

    // ========================================================================
    // AI 3 MINI-BOSS KỶ NGUYÊN (QUÁ KHỨ, HIỆN TẠI, TƯƠNG LAI)
    // ========================================================================
    _updateMiniBossAI: function (boss, dt, player) {
        const dx = player.x - boss.x;
        const dy = player.y - boss.y;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        boss.facingAngle = angle;

        // 1. MINI-BOSS QUÁ KHỨ: CỰ THẠCH HỘ PHÁP (Tam Trọng Địa Chấn)
        if (boss.subType === 'ancient_miniboss') {
            boss.slamComboCd = (boss.slamComboCd || 4.5) - dt;
            if (boss.slamComboCd <= 0) {
                boss.slamComboCd = 6.0;
                this._performTripleGroundSlam(boss, player);
            }

            if (dist > boss.radius + (player.radius || 20) + 12) {
                const step = boss.speed * dt;
                const nx = boss.x + Math.cos(angle) * step;
                const ny = boss.y + Math.sin(angle) * step;
                if (this._canEnemyMoveTo(boss, nx, ny)) {
                    boss.x = nx;
                    boss.y = ny;
                }
            } else {
                this._performEnemyMeleeAttack(boss, player, dt, 1.2);
            }
            return;
        }

        // 2. MINI-BOSS HIỆN TẠI: MẪU HOÀNG ĐỘC TỐ (Bão Axit 5 Tia & Triệu hồi ấu trùng)
        if (boss.subType === 'mutant_miniboss') {
            boss.acidBarrageCd = (boss.acidBarrageCd || 2.5) - dt;
            if (boss.acidBarrageCd <= 0 && dist <= 520) {
                boss.acidBarrageCd = 3.2;
                this._fireAcidBarrage(boss, angle);
            }

            boss.summonBroodCd = (boss.summonBroodCd || 8.5) - dt;
            if (boss.summonBroodCd <= 0) {
                boss.summonBroodCd = 9.0;
                this._spawnMutantMinions(boss);
            }

            this._handleKiterMovement(boss, dt, player, dist, angle, 240, 380, boss.speed);
            return;
        }

        // 3. MINI-BOSS TƯƠNG LAI: CHIẾN GIÁP PHẢN QUANG (Khiên Gương Lượng Tử)
        if (boss.subType === 'robot_miniboss') {
            if (!boss.mirrorShieldActive) {
                boss.mirrorShieldCd = (boss.mirrorShieldCd || 4.5) - dt;
                if (boss.mirrorShieldCd <= 0) {
                    boss.mirrorShieldActive = true;
                    boss.mirrorShieldTimer = 6.0;
                    if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                        window.Game.Combat.spawnFloatingText(boss.x, boss.y - boss.radius - 28, '🛡️ KHIÊN GƯƠNG LƯỢNG TỬ KÍCH HOẠT!', '#00f2fe', true);
                    }
                }
            } else {
                boss.mirrorShieldTimer -= dt;
                if (boss.mirrorShieldTimer <= 0) {
                    boss.mirrorShieldActive = false;
                    boss.mirrorShieldCd = 5.0;
                }
            }

            boss.shootCd = (boss.shootCd || 1.8) - dt;
            if (boss.shootCd <= 0 && dist <= 500) {
                boss.shootCd = 2.2;
                for (let k = -1; k <= 1; k++) {
                    const sa = angle + k * 0.18;
                    this.projectiles.push({
                        x: boss.x + Math.cos(sa) * (boss.radius + 12),
                        y: boss.y + Math.sin(sa) * (boss.radius + 12),
                        vx: Math.cos(sa) * 580,
                        vy: Math.sin(sa) * 580,
                        radius: 8,
                        damage: Math.round(boss.damage * 0.9),
                        color: '#38bdf8',
                        timeline: boss.timeline,
                        life: 2.0,
                        sourceEnemy: boss
                    });
                }
            }

            this._handleKiterMovement(boss, dt, player, dist, angle, 220, 360, boss.speed);
        }
    },

    /**
     * TAM TRỌNG ĐỊA CHẤN CỦA CỰ THẠCH HỘ PHÁP (3 ĐỢT SÓNG LAN TỎA)
     */
    _performTripleGroundSlam: function (boss, player) {
        const waves = [140, 220, 310];
        const damages = [boss.damage * 1.1, boss.damage * 1.3, boss.damage * 1.6];

        waves.forEach((radius, idx) => {
            setTimeout(() => {
                if (!boss || boss.dead || boss.hp <= 0) return;
                this.healWaves.push({
                    x: boss.x,
                    y: boss.y,
                    radius: 20,
                    maxRadius: radius,
                    color: 'rgba(245, 158, 11, 0.95)',
                    alpha: 1.0
                });

                if (player && player.hp > 0 && Math.hypot(player.x - boss.x, player.y - boss.y) <= radius + (player.radius || 20)) {
                    this._applyDamageToPlayer(damages[idx], boss);
                    this._applyPlayerSlow(1.8);
                }
            }, idx * 450);
        });
    },

    /**
     * BÃO AXIT 5 TIA CỦA MẪU HOÀNG ĐỘC TỐ
     */
    _fireAcidBarrage: function (boss, baseAngle) {
        const spreadCount = 5;
        const totalSpread = Math.PI * 0.45;

        for (let i = 0; i < spreadCount; i++) {
            const angle = baseAngle - totalSpread / 2 + (i / (spreadCount - 1)) * totalSpread;
            this.projectiles.push({
                x: boss.x + Math.cos(angle) * (boss.radius + 14),
                y: boss.y + Math.sin(angle) * (boss.radius + 14),
                vx: Math.cos(angle) * 440,
                vy: Math.sin(angle) * 440,
                radius: 8.5,
                damage: Math.round(boss.damage * 0.85),
                color: '#a855f7',
                timeline: boss.timeline,
                life: 2.5,
                isAcid: true,
                sourceEnemy: boss
            });
        }
    },

    // ========================================================================
    // AI CHÚA TỂ THỜI KHÔNG (GLOBAL BOSS CHRONOS LORD - 3 PHASES)
    // ========================================================================
    _updateChronosLordAI: function (boss, dt, player) {
        if (!player || player.hp <= 0) return;

        const dx = player.x - boss.x;
        const dy = player.y - boss.y;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        boss.facingAngle = angle;

        // Cập nhật Phase theo HP (P1: >66%, P2: 33-66%, P3: <33%)
        const hpRatio = boss.hp / boss.maxHp;
        if (hpRatio <= 0.33) boss.phase = 3;
        else if (hpRatio <= 0.66) boss.phase = 2;
        else boss.phase = 1;

        // Xoay chuyển Khiên Kỷ Nguyên theo chu kỳ 8s
        boss.phaseShiftTimer -= dt;
        if (boss.phaseShiftTimer <= 1.5 && !boss.phaseShiftWarningActive) {
            boss.phaseShiftWarningActive = true;
            const shiftOrder = ['PAST', 'PRESENT', 'FUTURE'];
            const curIdx = shiftOrder.indexOf(boss.shieldTimeline);
            boss.nextShieldTimeline = shiftOrder[(curIdx + 1) % shiftOrder.length];

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(boss.x, boss.y - boss.radius - 36, `⚠️ SẮP ĐỔI KHIÊN SANG: ${boss.nextShieldTimeline}!`, '#fde047', true);
            }
        }

        if (boss.phaseShiftTimer <= 0) {
            boss.phaseShiftTimer = 8.0;
            boss.phaseShiftWarningActive = false;
            boss.shieldTimeline = boss.nextShieldTimeline || 'PRESENT';
            boss.nextShieldTimeline = null;
            boss.shatterAvailable = true;

            this.healWaves.push({
                x: boss.x,
                y: boss.y,
                radius: 25,
                maxRadius: 320,
                color: boss.shieldTimeline === 'PAST' ? '#f59e0b' : boss.shieldTimeline === 'PRESENT' ? '#10b981' : '#00f2fe',
                alpha: 1.0
            });
        }

        // Vệ tinh xoay bảo vệ (P2 & P3)
        if (boss.phase >= 2) {
            boss.satelliteAngle = (boss.satelliteAngle || 0) + dt * 3.2;
            const satCount = boss.phase === 3 ? 4 : 2;
            const satDist = 95;

            for (let s = 0; s < satCount; s++) {
                const sa = boss.satelliteAngle + (s * Math.PI * 2) / satCount;
                const sx = boss.x + Math.cos(sa) * satDist;
                const sy = boss.y + Math.sin(sa) * satDist;

                if (Math.hypot(player.x - sx, player.y - sy) <= 22 + (player.radius || 20)) {
                    boss.satelliteHitCd = (boss.satelliteHitCd || 0) - dt;
                    if (boss.satelliteHitCd <= 0) {
                        boss.satelliteHitCd = 0.6;
                        this._applyDamageToPlayer(boss.damage * 0.75, boss);
                    }
                }
            }
        }

        // Chiêu 1: Bão đạn xoắn ốc kép (Spiral Bullet Hell)
        boss.spiralOffset = (boss.spiralOffset || 0) + dt * 2.8;
        boss.shootCd = (boss.shootCd || 1.5) - dt;
        if (boss.shootCd <= 0) {
            boss.shootCd = boss.phase === 3 ? 0.28 : boss.phase === 2 ? 0.42 : 0.65;
            for (let arm = 0; arm < 2; arm++) {
                const sAngle = boss.spiralOffset + arm * Math.PI;
                this.projectiles.push({
                    x: boss.x + Math.cos(sAngle) * (boss.radius + 16),
                    y: boss.y + Math.sin(sAngle) * (boss.radius + 16),
                    vx: Math.cos(sAngle) * 380,
                    vy: Math.sin(sAngle) * 380,
                    radius: 9,
                    damage: Math.round(boss.damage * 0.7),
                    color: '#e879f9',
                    timeline: 'ALL',
                    life: 3.2,
                    sourceBoss: boss
                });
            }
        }

        // Chiêu 2: Bão đạn hướng tâm (Radial Bursts)
        boss.radialCd = (boss.radialCd || 2.8) - dt;
        if (boss.radialCd <= 0) {
            boss.radialCd = boss.phase === 3 ? 3.0 : 4.2;
            const bolts = boss.phase === 3 ? 16 : 12;
            for (let b = 0; b < bolts; b++) {
                const bAngle = (b * Math.PI * 2) / bolts;
                this.projectiles.push({
                    x: boss.x + Math.cos(bAngle) * (boss.radius + 18),
                    y: boss.y + Math.sin(bAngle) * (boss.radius + 18),
                    vx: Math.cos(bAngle) * 420,
                    vy: Math.sin(bAngle) * 420,
                    radius: 10,
                    damage: Math.round(boss.damage * 0.85),
                    color: '#00f2fe',
                    timeline: 'ALL',
                    life: 2.8,
                    sourceBoss: boss
                });
            }
        }

        // Chiêu 3: Lướt xung kích xé toạc không gian (Dash Xung Kích)
        if (boss.isDashing) {
            boss.dashTimer -= dt;
            const nx = boss.x + boss.dashVx * dt;
            const ny = boss.y + boss.dashVy * dt;
            if (this._canEnemyMoveTo(boss, nx, ny)) {
                boss.x = nx;
                boss.y = ny;
            }

            if (Math.hypot(player.x - boss.x, player.y - boss.y) <= boss.radius + (player.radius || 20) + 12) {
                this._applyDamageToPlayer(boss.damage * 1.5, boss);
                this._applyPlayerSlow(2.0);
            }

            if (boss.dashTimer <= 0) {
                boss.isDashing = false;
            }
            return;
        }

        boss.dashCd = (boss.dashCd || 5.2) - dt;
        if (boss.dashCd <= 0 && dist > 200) {
            boss.dashCd = boss.phase === 3 ? 5.5 : 7.0;
            this.telegraphs.push({
                type: 'BOSS_DASH',
                sourceBoss: boss,
                startX: boss.x,
                startY: boss.y,
                angle: angle,
                length: 520,
                timer: 0.85,
                maxTimer: 0.85,
                color: '#ff0844'
            });
        }

        // Chiêu 4: Mưa thiên thạch thời không (Meteor Shower - P2 & P3)
        if (boss.phase >= 2) {
            boss.meteorCd = (boss.meteorCd || 4.5) - dt;
            if (boss.meteorCd <= 0) {
                boss.meteorCd = boss.phase === 3 ? 3.8 : 5.0;
                const meteorCount = boss.phase === 3 ? 4 : 2;
                for (let m = 0; m < meteorCount; m++) {
                    const targetX = player.x + (Math.random() - 0.5) * 180;
                    const targetY = player.y + (Math.random() - 0.5) * 180;
                    this.telegraphs.push({
                        type: 'METEOR',
                        sourceBoss: boss,
                        x: targetX,
                        y: targetY,
                        radius: 75,
                        damage: Math.round(boss.damage * 1.4),
                        timer: 1.1,
                        maxTimer: 1.1,
                        color: '#f43f5e'
                    });
                }
            }
        }

        // Di chuyển tiếp cận người chơi
        if (dist > 180) {
            const step = boss.speed * dt;
            const nx = boss.x + Math.cos(angle) * step;
            const ny = boss.y + Math.sin(angle) * step;
            if (this._canEnemyMoveTo(boss, nx, ny)) {
                boss.x = nx;
                boss.y = ny;
            }
        }
    },

    /**
     * DỰNG HÌNH VÒNG KHIÊN LƯỢNG TỬ & VỆ TINH CỦA BOSS TOÀN CỤC (CHRONOS LORD)
     */
    _drawBossOverlays: function (ctx, enemy, r, now) {
        ctx.save();
        const tlColor = enemy.shieldTimeline === 'PAST' ? '#f59e0b' : enemy.shieldTimeline === 'PRESENT' ? '#10b981' : '#00f2fe';
        ctx.strokeStyle = tlColor;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([10, 6]);
        ctx.rotate(now * 2);
        ctx.beginPath();
        ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Vẽ Vệ Tinh (Phase 2 & 3)
        if (enemy.phase >= 2) {
            const satCount = enemy.phase === 3 ? 4 : 2;
            for (let s = 0; s < satCount; s++) {
                const sa = (enemy.satelliteAngle || 0) + (s * Math.PI * 2) / satCount;
                const satX = Math.cos(sa) * 95;
                const satY = Math.sin(sa) * 95;
                ctx.fillStyle = '#f43f5e';
                ctx.beginPath();
                ctx.arc(satX, satY, 11, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }
        ctx.restore();
    }
});

// ----------------------------------------------------------------------------
// TỰ ĐỘNG KHỞI TẠO DANH SÁCH MINI-BOSS & BOSS TOÀN CỤC SAU KHI NẠP MODULE
// ----------------------------------------------------------------------------
if (typeof window !== 'undefined' && window.Game && window.Game.Enemies) {
    window.Game.Enemies._initBosses();
}