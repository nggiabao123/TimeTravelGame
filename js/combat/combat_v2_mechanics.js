/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/combat/combat_v2_mechanics.js - CƠ CHẾ CHIẾN ĐẤU MỞ RỘNG V2
 * TÍNH NĂNG:
 *   1. Parry Thời Không (Chrono Phase Parry - Nghịch Lý Phản Chấn)
 *   2. Hệ thống Xếp Hạng Chuỗi Combo (Combo Rank D -> C -> B -> A -> S -> SSS)
 * CHUẨN HIỆU NĂNG: ZERO-GC RUNTIME, TÁI SỬ DỤNG 100% OBJECT POOL CỦA COMBAT_CORE
 * ============================================================================
 */

(function () {
    'use strict';

    window.Game = window.Game || {};

    // ------------------------------------------------------------------------
    // CẤU HÌNH & CỜ BẬT/TẮT ĐỘC LẬP (FEATURE FLAGS)
    // ------------------------------------------------------------------------
    const V2_CONFIG = {
        enabled: true,
        chronoParry: {
            enabled: true,
            detectRadius: 130,      // Bán kính phát hiện đạn/quái áp sát (px)
            blastRadius: 180,       // Bán kính xóa đạn & làm chậm Nghịch Lý Phản Chấn (px)
            parryWindow: 0.35,      // Cửa sổ thời gian phản đòn sau khi đổi kỷ nguyên (s)
            cooldown: 4.0,          // Hồi chiêu nội tại (s)
            slowDuration: 2.0,      // Thời gian làm chậm quái (s)
            slowAmount: 0.5,        // Mức làm chậm (50%)
            shieldRestorePct: 0.15, // Hồi 15% maxShield
            rageGain: 20            // Cộng +20 điểm Nộ
        },
        comboRank: {
            enabled: true,
            hasteBonusS: 0.10,      // +10% tốc độ hồi chiêu ở hạng S
            hasteBonusSSS: 0.18     // +18% tốc độ hồi chiêu ở hạng SSS
        }
    };

    // Bảng định nghĩa tĩnh cấp bậc Combo (Zero-GC, không cấp phát trong vòng lặp)
    const RANK_TIERS = [
        { id: 'SSS', minHits: 60, color: '#ff0844', borderColor: '#fde047', bgColor: 'rgba(69, 10, 26, 0.92)', hasteBonus: 0.18, label: 'SSS · THẦN THỜI KHÔNG' },
        { id: 'S',   minHits: 40, color: '#e879f9', borderColor: '#f0abfc', bgColor: 'rgba(59, 7, 100, 0.90)', hasteBonus: 0.10, label: 'S · SIÊU VIỆT' },
        { id: 'A',   minHits: 25, color: '#facc15', borderColor: '#fef08a', bgColor: 'rgba(66, 32, 6, 0.88)',  hasteBonus: 0.00, label: 'A · ÁP ĐẢO' },
        { id: 'B',   minHits: 15, color: '#38bdf8', borderColor: '#bae6fd', bgColor: 'rgba(12, 74, 110, 0.88)', hasteBonus: 0.00, label: 'B · CHUẨN XÁC' },
        { id: 'C',   minHits: 8,  color: '#4ade80', borderColor: '#bbf7d0', bgColor: 'rgba(6, 78, 59, 0.88)',  hasteBonus: 0.00, label: 'C · NHỊP ĐỘ' },
        { id: 'D',   minHits: 3,  color: '#e2e8f0', borderColor: '#94a3b8', bgColor: 'rgba(15, 23, 42, 0.85)', hasteBonus: 0.00, label: 'D · KHỞI ĐẦU' }
    ];

    // Trạng thái nội bộ của Module V2
    const v2State = {
        parryWindowTimer: 0,
        parryCooldownTimer: 0,
        lastRankId: null,
        rankScalePop: 1.0,
        rankHasteAppliedThisFrame: false,
        hooksInstalled: {
            combatUpdate: false,
            combatDraw: false,
            combatInit: false,
            worldSetEra: false
        }
    };

    // ------------------------------------------------------------------------
    // HÀM HỖ TRỢ TRUY XUẤT HẠNG COMBO TỪ Game.Combat.comboHits
    // ------------------------------------------------------------------------
    function getCurrentComboRank(combat) {
        if (!combat || combat.comboTimer <= 0 || combat.comboHits < 3) {
            return null;
        }
        const hits = combat.comboHits;
        for (let i = 0; i < RANK_TIERS.length; i++) {
            if (hits >= RANK_TIERS[i].minHits) {
                return RANK_TIERS[i];
            }
        }
        return null;
    }

    // ------------------------------------------------------------------------
    // CƠ CHẾ 1: PARRY THỜI KHÔNG (CHRONO PHASE PARRY)
    // ------------------------------------------------------------------------
    function hasThreatInDetectRadius(player, radius) {
        const currentTimeline = (window.Game.state && window.Game.state.timeline) || 'PRESENT';
        const rSq = radius * radius;

        // 1. Kiểm tra đạn địch trong bán kính 130px
        const enemiesModule = window.Game.Enemies;
        if (enemiesModule && Array.isArray(enemiesModule.projectiles)) {
            const projs = enemiesModule.projectiles;
            for (let i = 0; i < projs.length; i++) {
                const proj = projs[i];
                if (!proj || proj.dead || proj.hp <= 0 || proj.friendly) continue;
                if (proj.timeline && proj.timeline !== 'ALL' && proj.timeline !== 'NONE' && proj.timeline !== currentTimeline) {
                    continue;
                }
                const dx = proj.x - player.x;
                const dy = proj.y - player.y;
                const effR = radius + (proj.radius || 8);
                if (dx * dx + dy * dy <= effR * effR) {
                    return true;
                }
            }
        }

        // 2. Kiểm tra quái áp sát trong bán kính 130px
        const activeEnemies = (enemiesModule && typeof enemiesModule.getActiveList === 'function')
            ? enemiesModule.getActiveList()
            : (enemiesModule && Array.isArray(enemiesModule.list) ? enemiesModule.list : null);

        if (activeEnemies) {
            for (let i = 0; i < activeEnemies.length; i++) {
                const enemy = activeEnemies[i];
                if (!enemy || enemy.dead || enemy.hp <= 0) continue;
                const dx = enemy.x - player.x;
                const dy = enemy.y - player.y;
                const effR = radius + (enemy.radius || 20);
                if (dx * dx + dy * dy <= effR * effR || dx * dx + dy * dy <= rSq) {
                    return true;
                }
            }
        }

        return false;
    }

    function executeChronoPhaseParry() {
        const combat = window.Game.Combat;
        const player = window.Game.player;
        if (!combat || !player || player.hp <= 0) return false;

        const cfg = V2_CONFIG.chronoParry;
        const blastR = cfg.blastRadius;
        const blastRSq = blastR * blastR;
        const enemiesModule = window.Game.Enemies;
        const state = window.Game.state || {};

        // Đặt lại cửa sổ phản đòn & kích hoạt hồi chiêu nội tại 4.0s
        v2State.parryWindowTimer = 0;
        v2State.parryCooldownTimer = cfg.cooldown;

        // 1. Xóa sổ toàn bộ đạn địch trong bán kính 180px
        if (enemiesModule && Array.isArray(enemiesModule.projectiles)) {
            const projs = enemiesModule.projectiles;
            for (let i = 0; i < projs.length; i++) {
                const proj = projs[i];
                if (!proj || proj.dead || proj.hp <= 0 || proj.friendly) continue;
                const dx = proj.x - player.x;
                const dy = proj.y - player.y;
                const effR = blastR + (proj.radius || 8);
                if (dx * dx + dy * dy <= effR * effR) {
                    if (typeof combat._spawnParticles === 'function') {
                        combat._spawnParticles(proj.x, proj.y, '#00f2fe', 6, 150);
                    }
                    if (typeof combat.recordBulletDeflected === 'function') {
                        combat.recordBulletDeflected(true);
                    }
                    proj.dead = true;
                    proj.hp = 0;
                    if (typeof proj.destroy === 'function') {
                        proj.destroy();
                    }
                }
            }
        }

        // 2. Làm chậm quái xung quanh (slowTimer = 2.0, slowAmount = 0.5)
        const activeEnemies = (enemiesModule && typeof enemiesModule.getActiveList === 'function')
            ? enemiesModule.getActiveList()
            : (enemiesModule && Array.isArray(enemiesModule.list) ? enemiesModule.list : null);

        if (activeEnemies) {
            for (let i = 0; i < activeEnemies.length; i++) {
                const enemy = activeEnemies[i];
                if (!enemy || enemy.dead || enemy.hp <= 0) continue;
                const dx = enemy.x - player.x;
                const dy = enemy.y - player.y;
                const effR = blastR + (enemy.radius || 20);
                if (dx * dx + dy * dy <= effR * effR || dx * dx + dy * dy <= blastRSq) {
                    enemy.slowTimer = Math.max(enemy.slowTimer || 0, cfg.slowDuration);
                    enemy.slowAmount = cfg.slowAmount;
                    enemy.slowFactor = 1.0 - cfg.slowAmount;
                    if (typeof combat._spawnParticles === 'function') {
                        combat._spawnParticles(enemy.x, enemy.y, '#38bdf8', 5, 110);
                    }
                }
            }
        }

        // 3. Hồi lại 15% maxShield
        const maxShield = player.maxShield || 100;
        const shieldGain = Math.max(1, Math.round(maxShield * cfg.shieldRestorePct));
        player.shield = Math.min(maxShield, (player.shield || 0) + shieldGain);

        // 4. Cộng +20 điểm Nộ (Game.state.rage)
        const maxRageCap = state.maxRage || (typeof combat._hasRelic === 'function' && combat._hasRelic('relic_quantum_battery') ? 200 : 100);
        state.rage = Math.min(maxRageCap, (state.rage || 0) + cfg.rageGain);

        // 5. Hiệu ứng chữ nổi, sóng xung kích từ Object Pool & hạt ánh sáng
        if (typeof combat.spawnFloatingText === 'function') {
            combat.spawnFloatingText(player.x, player.y - 45, '⏳ PARRY THỜI KHÔNG!', '#00f2fe', true);
        }

        if (typeof combat._getFreeShockwave === 'function') {
            const sw = combat._getFreeShockwave();
            if (sw) {
                sw.x = player.x;
                sw.y = player.y;
                sw.radius = 18;
                sw.maxRadius = blastR;
                sw.color = '#00f2fe';
                sw.life = 0.36;
                sw.maxLife = 0.36;
            }
        }

        if (typeof combat._spawnParticles === 'function') {
            combat._spawnParticles(player.x, player.y, '#00f2fe', 20, 220);
            combat._spawnParticles(player.x, player.y, '#fde047', 12, 180);
        }

        if (window.Game.Audio && typeof window.Game.Audio.playTimeShift === 'function') {
            window.Game.Audio.playTimeShift();
        }

        player.screenShake = Math.max(player.screenShake || 0, 0.24);
        return true;
    }

    function onEraTransitionAttempt() {
        if (!V2_CONFIG.enabled || !V2_CONFIG.chronoParry.enabled) return;
        if (v2State.parryCooldownTimer > 0) return;

        const player = window.Game.player;
        if (!player || player.hp <= 0) return;

        // Kiểm tra ngay lập tức tại thời điểm chuyển đổi kỷ nguyên
        if (hasThreatInDetectRadius(player, V2_CONFIG.chronoParry.detectRadius)) {
            executeChronoPhaseParry();
        } else {
            // Mở cửa sổ phản đòn 0.35s nếu đạn/quái lao vào ngay sau khi bấm đổi pha
            v2State.parryWindowTimer = V2_CONFIG.chronoParry.parryWindow;
        }
    }

    // ------------------------------------------------------------------------
    // CÀI ĐẶT HOOK AN TOÀN VÀO World.prototype.setEra, Combat.update & Combat.draw
    // ------------------------------------------------------------------------
    function installWorldHook() {
        if (v2State.hooksInstalled.worldSetEra) return;

        const WorldCtor = window.Game.WorldClass || (window.Game.World && window.Game.World.constructor);
        if (!WorldCtor || !WorldCtor.prototype || typeof WorldCtor.prototype.setEra !== 'function') {
            return;
        }

        const origSetEra = WorldCtor.prototype.setEra;
        WorldCtor.prototype.setEra = function (targetEra) {
            const prevEra = this.currentEra;
            const result = origSetEra.apply(this, arguments);

            if (this.currentEra !== prevEra) {
                onEraTransitionAttempt();
            }
            return result;
        };

        v2State.hooksInstalled.worldSetEra = true;
    }

    function installCombatHooks() {
        const combat = window.Game.Combat;
        if (!combat) return;

        // 1. Hook Game.Combat.init để reset trạng thái V2 khi bắt đầu màn mới
        if (!v2State.hooksInstalled.combatInit && typeof combat.init === 'function') {
            const origInit = combat.init;
            combat.init = function () {
                const res = origInit.apply(this, arguments);
                v2State.parryWindowTimer = 0;
                v2State.parryCooldownTimer = 0;
                v2State.lastRankId = null;
                v2State.rankScalePop = 1.0;
                v2State.rankHasteAppliedThisFrame = false;
                installWorldHook();
                return res;
            };
            v2State.hooksInstalled.combatInit = true;
        }

        // 2. Hook Game.Combat.update (Zero-GC)
        if (!v2State.hooksInstalled.combatUpdate && typeof combat.update === 'function') {
            const origUpdate = combat.update;
            combat.update = function (dt) {
                // Đảm bảo hook World đã được gắn nếu World tải sau Combat
                if (!v2State.hooksInstalled.worldSetEra) {
                    installWorldHook();
                }

                const isPaused = window.Game.state && window.Game.state.isPaused;
                const hadExternalHaste = (this.cdHasteTimer || 0) > 0;

                // Gọi hàm update gốc của combat_core.js trước
                const res = origUpdate.apply(this, arguments);

                if (isPaused || !V2_CONFIG.enabled) {
                    return res;
                }

                // A. Cập nhật hồi chiêu & cửa sổ Parry Thời Không
                if (V2_CONFIG.chronoParry.enabled) {
                    if (v2State.parryCooldownTimer > 0) {
                        v2State.parryCooldownTimer = Math.max(0, v2State.parryCooldownTimer - dt);
                    }

                    if (v2State.parryWindowTimer > 0) {
                        v2State.parryWindowTimer = Math.max(0, v2State.parryWindowTimer - dt);
                        const player = window.Game.player;
                        if (player && player.hp > 0 && v2State.parryCooldownTimer <= 0) {
                            if (hasThreatInDetectRadius(player, V2_CONFIG.chronoParry.detectRadius)) {
                                executeChronoPhaseParry();
                            }
                        }
                    }
                }

                // B. Cập nhật Xếp Hạng Chuỗi Combo & Cộng Haste Hồi Chiêu ở hạng S / SSS
                if (V2_CONFIG.comboRank.enabled) {
                    const rank = getCurrentComboRank(this);
                    const currentRankId = rank ? rank.id : null;

                    if (currentRankId !== v2State.lastRankId) {
                        if (rank) {
                            v2State.rankScalePop = 1.38;
                        }
                        v2State.lastRankId = currentRankId;
                    }

                    if (v2State.rankScalePop > 1.0) {
                        v2State.rankScalePop = Math.max(1.0, v2State.rankScalePop - dt * 2.2);
                    }

                    if (rank && (rank.id === 'S' || rank.id === 'SSS')) {
                        const bonusRate = rank.id === 'SSS'
                            ? V2_CONFIG.comboRank.hasteBonusSSS
                            : V2_CONFIG.comboRank.hasteBonusS;

                        // Kích hoạt cdHasteTimer để đồng bộ trạng thái haste toàn hệ thống
                        this.cdHasteTimer = Math.max(this.cdHasteTimer || 0, 0.25);

                        // Bù trừ chính xác tốc độ hồi chiêu (+10% cho S, +18% cho SSS)
                        // Nếu trước đó không có haste ngoài, origUpdate đã cộng +35% (1.35x) khi cdHasteTimer > 0,
                        // ta điều chỉnh lại để tổng tốc độ hồi chiêu đúng bằng (1 + bonusRate) * anomalyMult.
                        // Nếu đã có haste ngoài, ta cộng thêm đúng +bonusRate * dt.
                        const anomalyMult = Math.max(1.0, this.terrainCdrMultiplier || 1.0);
                        const deltaCorrection = hadExternalHaste
                            ? (bonusRate * anomalyMult * dt)
                            : ((bonusRate - 0.35) * anomalyMult * dt);

                        const skills = this.getActiveSkills();
                        for (let i = 0; i < skills.length; i++) {
                            const sk = skills[i];
                            if (sk.maxCharges) {
                                if (sk.charges < sk.maxCharges && sk.chargeCd > 0) {
                                    sk.chargeCd = Math.max(0, sk.chargeCd - deltaCorrection);
                                    sk.cd = sk.chargeCd;
                                }
                            } else if (sk.cd > 0) {
                                sk.cd = Math.max(0, sk.cd - deltaCorrection);
                            }
                        }
                    }
                }

                return res;
            };
            v2State.hooksInstalled.combatUpdate = true;
        }

        // 3. Hook Game.Combat.draw (Zero ShadowBlur, Tọa độ nguyên | 0)
        if (!v2State.hooksInstalled.combatDraw && typeof combat.draw === 'function') {
            const origDraw = combat.draw;
            combat.draw = function (ctx, camera) {
                const res = origDraw.apply(this, arguments);

                if (!V2_CONFIG.enabled || !ctx) {
                    return res;
                }

                const player = window.Game.player;
                if (!player || player.hp <= 0) {
                    return res;
                }

                const camX = ((camera && camera.x) || 0) | 0;
                const camY = ((camera && camera.y) || 0) | 0;
                const hx = (player.x - camX) | 0;
                const hy = (player.y - camY) | 0;
                const pRadius = (player.radius || 20) | 0;

                // A. Vẽ vòng tín hiệu cửa sổ Parry Thời Không (0.35s) nếu đang mở
                if (V2_CONFIG.chronoParry.enabled && v2State.parryWindowTimer > 0) {
                    const ratio = Math.max(0, v2State.parryWindowTimer / V2_CONFIG.chronoParry.parryWindow);
                    ctx.save();
                    ctx.strokeStyle = '#00f2fe';
                    ctx.globalAlpha = 0.45 + ratio * 0.45;
                    ctx.lineWidth = 2;
                    ctx.setLineDash([6, 4]);
                    ctx.beginPath();
                    ctx.arc(hx, hy, (pRadius + 14) | 0, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                // B. Vẽ Huy Hiệu Xếp Hạng Chuỗi Combo ngay phía dưới thanh Combo của nhân vật
                if (V2_CONFIG.comboRank.enabled && this.comboHits >= 3 && this.comboTimer > 0) {
                    const rank = getCurrentComboRank(this);
                    if (rank) {
                        // headerY trong combat_core.js là (hy - pRadius - 36) | 0
                        // Đặt huy hiệu ngay phía dưới dòng chữ Combo tại (hy - pRadius - 20) | 0
                        const badgeY = (hy - pRadius - 20) | 0;
                        const pop = v2State.rankScalePop;
                        const timerRatio = Math.max(0, Math.min(1, this.comboTimer / (this.comboMaxTimer || 3.5)));

                        const badgeW = rank.id === 'SSS' ? 128 : (rank.id === 'S' ? 104 : 88);
                        const badgeH = 15;
                        const halfW = (badgeW * 0.5) | 0;
                        const halfH = (badgeH * 0.5) | 0;

                        ctx.save();
                        ctx.translate(hx, badgeY);
                        if (pop > 1.001) {
                            ctx.scale(pop, pop);
                        }

                        // Nền huy hiệu sắc nét
                        ctx.fillStyle = rank.bgColor;
                        ctx.fillRect(-halfW, -halfH, badgeW, badgeH);

                        // Viền huy hiệu
                        ctx.strokeStyle = rank.borderColor;
                        ctx.lineWidth = rank.id === 'SSS' ? 1.5 : 1;
                        ctx.strokeRect(-halfW, -halfH, badgeW, badgeH);

                        // Thanh tiến trình thời gian duy trì Combo nằm sát đáy huy hiệu
                        const barW = ((badgeW - 2) * timerRatio) | 0;
                        if (barW > 0) {
                            ctx.fillStyle = rank.color;
                            ctx.fillRect(-halfW + 1, halfH - 2, barW, 2);
                        }

                        // Nhãn xếp hạng & phần trăm Haste (nếu đạt S hoặc SSS)
                        ctx.font = '900 10px sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillStyle = rank.color;

                        const badgeText = rank.id === 'SSS'
                            ? 'RANK SSS · +18% CDR'
                            : (rank.id === 'S' ? 'RANK S · +10% CDR' : `RANK ${rank.id}`);

                        ctx.fillText(badgeText, 0, -1);
                        ctx.restore();
                    }
                }

                return res;
            };
            v2State.hooksInstalled.combatDraw = true;
        }
    }

    // Kích hoạt cài đặt hook ngay khi file được nạp
    installWorldHook();
    installCombatHooks();

    // Xuất API điều khiển bật/tắt & kiểm tra trạng thái ra namespace toàn cục
    window.Game.CombatV2 = {
        config: V2_CONFIG,
        state: v2State,
        setEnabled: function (flag) {
            V2_CONFIG.enabled = Boolean(flag);
        },
        setChronoParryEnabled: function (flag) {
            V2_CONFIG.chronoParry.enabled = Boolean(flag);
        },
        setComboRankEnabled: function (flag) {
            V2_CONFIG.comboRank.enabled = Boolean(flag);
        },
        getCurrentRank: function () {
            return getCurrentComboRank(window.Game.Combat);
        },
        reinstallHooks: function () {
            installWorldHook();
            installCombatHooks();
        }
    };
})();