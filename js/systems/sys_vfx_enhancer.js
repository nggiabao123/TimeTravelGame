/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/systems/sys_vfx_enhancer.js - NON-DESTRUCTIVE GAME FEEL & VFX
 * CHUẨN HIỆU NĂNG: ZERO-GC, 60-120 FPS MOBILE, INTEGER COORDS (x | 0)
 * ============================================================================
 */

window.Game = window.Game || {};

(function () {
    'use strict';

    // ------------------------------------------------------------------------
    // 1. CẤP PHÁT TĨNH OBJECT POOLS (ZERO GARBAGE COLLECTION TRONG VÒNG LẶP)
    // ------------------------------------------------------------------------
    const POOL_SIZE = 20;
    const vfxPool = new Array(POOL_SIZE);
    for (let i = 0; i < POOL_SIZE; i++) {
        vfxPool[i] = {
            active: false,
            type: 0, // 0: Energy Shockwave, 1: Blink Afterimage
            x: 0,
            y: 0,
            radius: 0,
            maxRadius: 120,
            angle: 0,
            color: '#00f2fe',
            coreColor: '#ffffff',
            life: 0,
            maxLife: 0.35,
            lineWidth: 3
        };
    }

    // Pool tĩnh theo dõi Ghost HP cho tối đa 6 Boss/MiniBoss cùng lúc (Zero-GC)
    const BOSS_TRACK_SLOTS = 6;
    const bossHpTrackers = new Array(BOSS_TRACK_SLOTS);
    for (let i = 0; i < BOSS_TRACK_SLOTS; i++) {
        bossHpTrackers[i] = {
            enemyRef: null,
            ghostHp: 0,
            lastHp: 0,
            holdTimer: 0,
            hitFlashTimer: 0
        };
    }

    // Trạng thái nội bộ theo dõi chuyển đổi kỷ nguyên & lướt
    const runtimeState = {
        combatHooked: false,
        mainHooked: false,
        lastTimeline: null,
        wasDashing: false,
        dashGhostTimer: 0
    };

    // ------------------------------------------------------------------------
    // 2. HÀM TIỆN ÍCH NỘI BỘ (KHÔNG TẠO OBJECT MỚI)
    // ------------------------------------------------------------------------
    function isLowPerformance() {
        const g = window.Game;
        if (!g) return false;
        if (g.isLowPerformanceMode === true) return true;
        if (g.state && g.state.lowGraphicsMode === true) return true;
        if (g.Runtime && g.Runtime.isLowPerformanceMode === true) return true;
        return false;
    }

    function getTimelineColor(timeline) {
        if (timeline === 'PAST') return '#f59e0b';
        if (timeline === 'FUTURE') return '#00f2fe';
        if (timeline === 'VOID') return '#a855f7';
        return '#10b981'; // PRESENT
    }

    function spawnPoolItem(type, x, y, radius, maxRadius, angle, color, coreColor, maxLife, lineWidth) {
        for (let i = 0; i < POOL_SIZE; i++) {
            const item = vfxPool[i];
            if (!item.active) {
                item.active = true;
                item.type = type;
                item.x = x;
                item.y = y;
                item.radius = radius;
                item.maxRadius = maxRadius;
                item.angle = angle;
                item.color = color;
                item.coreColor = coreColor;
                item.life = maxLife;
                item.maxLife = maxLife;
                item.lineWidth = lineWidth;
                return item;
            }
        }
        return null;
    }

    function spawnEraWaveAndAfterimage(x, y, angle, color, isRevive) {
        if (isLowPerformance()) return;

        // Sóng năng lượng chính
        spawnPoolItem(
            0,
            x,
            y,
            isRevive ? 24 : 14,
            isRevive ? 260 : 125,
            angle,
            color,
            '#ffffff',
            isRevive ? 0.52 : 0.32,
            isRevive ? 4 : 3
        );

        // Sóng cộng hưởng thứ cấp nếu là Hồi Sinh Lượng Tử hoặc Đổi Kỷ Nguyên
        if (isRevive) {
            spawnPoolItem(
                0,
                x,
                y,
                10,
                180,
                angle,
                '#fbbf24',
                '#00f2fe',
                0.42,
                2
            );
        }

        // Dư ảnh tốc biến tại vị trí xuất phát
        const pRadius = (window.Game.player && window.Game.player.radius) ? window.Game.player.radius : 20;
        spawnPoolItem(
            1,
            x,
            y,
            pRadius,
            pRadius,
            angle,
            color,
            '#ffffff',
            0.28,
            2
        );
    }

    function getBossTracker(boss) {
        let freeSlot = null;
        for (let i = 0; i < BOSS_TRACK_SLOTS; i++) {
            const slot = bossHpTrackers[i];
            if (slot.enemyRef === boss) {
                return slot;
            }
            if (!freeSlot && (!slot.enemyRef || slot.enemyRef.dead || slot.enemyRef.hp <= 0)) {
                freeSlot = slot;
            }
        }
        if (!freeSlot) {
            freeSlot = bossHpTrackers[0];
        }
        freeSlot.enemyRef = boss;
        freeSlot.ghostHp = boss.hp;
        freeSlot.lastHp = boss.hp;
        freeSlot.holdTimer = 0;
        freeSlot.hitFlashTimer = 0;
        return freeSlot;
    }

    // ------------------------------------------------------------------------
    // 3. NON-DESTRUCTIVE HOOKS CHO Game.Combat & Game.Main
    // ------------------------------------------------------------------------
    function installCombatHooks() {
        const combat = window.Game.Combat;
        if (!combat || runtimeState.combatHooked) return;
        runtimeState.combatHooked = true;

        // Hook 1: Directional Hitstop & Camera Shake khi Crit hoặc Đòn kết liễu (comboStep === 2)
        if (typeof combat._applyDamageToEnemy === 'function') {
            const origApplyDamage = combat._applyDamageToEnemy;
            combat._applyDamageToEnemy = function (enemy, rawAmount, hitAngle, knockback, hitColor, weaponKey, sourceSkill) {
                const prevCrits = (this.recap && typeof this.recap.totalCrits === 'number') ? this.recap.totalCrits : 0;
                const isFinisher = (this.comboStep === 2);

                const result = origApplyDamage.apply(this, arguments);

                const enhancer = window.Game.VfxEnhancer;
                if (!enhancer || !enhancer.enabled) return result;

                const player = window.Game.player;
                if (!player) return result;

                const didCrit = (this.recap && typeof this.recap.totalCrits === 'number') && (this.recap.totalCrits > prevCrits);

                if (isLowPerformance()) {
                    player.screenShake = 0;
                    return result;
                }

                if (didCrit || isFinisher) {
                    // Kích hoạt Hitstop chuẩn 0.032s
                    if (player.hitStopTimer < 0.032) {
                        player.hitStopTimer = 0.032;
                    }

                    // Rung & đẩy nhẹ camera theo hướng đánh (hitAngle)
                    const angle = (typeof hitAngle === 'number') ? hitAngle : (player.angle || 0);
                    const targetShake = isFinisher ? 0.22 : 0.17;
                    if ((player.screenShake || 0) < targetShake) {
                        player.screenShake = targetShake;
                    }

                    if (window.Game.camera && typeof window.Game.camera.x === 'number') {
                        const kickDist = isFinisher ? 7 : 4.5;
                        window.Game.camera.x += Math.cos(angle) * kickDist;
                        window.Game.camera.y += Math.sin(angle) * kickDist;
                    }
                }

                return result;
            };
        }

        // Hook 2: Tự động cập nhật VfxEnhancer trong vòng lặp Combat.update(dt)
        if (typeof combat.update === 'function') {
            const origCombatUpdate = combat.update;
            combat.update = function (dt) {
                const res = origCombatUpdate.apply(this, arguments);
                const enhancer = window.Game.VfxEnhancer;
                if (enhancer && enhancer.enabled && typeof enhancer.update === 'function') {
                    enhancer.update(dt);
                }
                return res;
            };
        }

        // Hook 3: Tự động render VfxEnhancer trong vòng lặp Combat.draw(ctx, camera)
        if (typeof combat.draw === 'function') {
            const origCombatDraw = combat.draw;
            combat.draw = function (ctx, camera) {
                const res = origCombatDraw.apply(this, arguments);
                const enhancer = window.Game.VfxEnhancer;
                if (enhancer && enhancer.enabled && typeof enhancer.draw === 'function') {
                    enhancer.draw(ctx, camera);
                }
                return res;
            };
        }
    }

    function installMainHooks() {
        const main = window.Game.Main;
        if (!main || runtimeState.mainHooked) return;
        runtimeState.mainHooked = true;

        // Hook 4: Bọc triggerQuantumRevive để kích hoạt sóng năng lượng & dư ảnh hồi sinh
        if (typeof main.triggerQuantumRevive === 'function') {
            const origQuantumRevive = main.triggerQuantumRevive;
            main.triggerQuantumRevive = function () {
                const res = origQuantumRevive.apply(this, arguments);
                const enhancer = window.Game.VfxEnhancer;
                const player = window.Game.player;
                if (enhancer && enhancer.enabled && player) {
                    spawnEraWaveAndAfterimage(player.x, player.y, player.angle || 0, '#00f2fe', true);
                }
                return res;
            };
        }
    }

    function ensureHooksInstalled() {
        if (!runtimeState.combatHooked) installCombatHooks();
        if (!runtimeState.mainHooked) installMainHooks();
    }

    // ------------------------------------------------------------------------
    // 4. VÒNG LẶP CẬP NHẬT TRẠNG THÁI (UPDATE)
    // ------------------------------------------------------------------------
    function updateEnhancer(dt) {
        ensureHooksInstalled();
        if (!window.Game.VfxEnhancer || !window.Game.VfxEnhancer.enabled) return;

        const player = window.Game.player;
        const state = window.Game.state;
        const combat = window.Game.Combat;
        const lowPerf = isLowPerformance();

        // Tắt rung màn hình ngay lập tức nếu người chơi bật chế độ tiết kiệm/đồ họa thấp
        if (lowPerf && player && player.screenShake > 0) {
            player.screenShake = 0;
        }

        // Phát hiện đổi Kỷ Nguyên (PAST / PRESENT / FUTURE / VOID) -> Bùng sóng năng lượng
        if (state && player) {
            const curTl = state.timeline || 'PRESENT';
            if (runtimeState.lastTimeline !== null && runtimeState.lastTimeline !== curTl) {
                spawnEraWaveAndAfterimage(player.x, player.y, player.angle || 0, getTimelineColor(curTl), false);
            }
            runtimeState.lastTimeline = curTl;
        }

        // Phát hiện trạng thái Lướt (dashState) -> Tạo sóng xung kích khởi hành & dư ảnh tốc biến
        if (combat && player) {
            const isDashing = Boolean(combat.dashState) || (player.dashTime > 0);
            if (isDashing && !runtimeState.wasDashing) {
                const dashAngle = (combat.dashState && typeof combat.dashState.angle === 'number')
                    ? combat.dashState.angle
                    : (player.angle || 0);
                const dashColor = (combat.dashState && combat.dashState.dashColor)
                    ? combat.dashState.dashColor
                    : getTimelineColor(state ? state.timeline : 'PRESENT');

                spawnEraWaveAndAfterimage(player.x, player.y, dashAngle, dashColor, false);
                runtimeState.dashGhostTimer = 0.045;
            } else if (isDashing && !lowPerf) {
                runtimeState.dashGhostTimer -= dt;
                if (runtimeState.dashGhostTimer <= 0) {
                    runtimeState.dashGhostTimer = 0.045;
                    const dashAngle = (combat.dashState && typeof combat.dashState.angle === 'number')
                        ? combat.dashState.angle
                        : (player.angle || 0);
                    const dashColor = (combat.dashState && combat.dashState.dashColor)
                        ? combat.dashState.dashColor
                        : '#00f2fe';
                    const pRadius = player.radius || 20;
                    spawnPoolItem(1, player.x, player.y, pRadius, pRadius, dashAngle, dashColor, '#ffffff', 0.24, 2);
                }
            }
            runtimeState.wasDashing = isDashing;
        }

        // Cập nhật Pool sóng năng lượng & dư ảnh
        for (let i = 0; i < POOL_SIZE; i++) {
            const item = vfxPool[i];
            if (!item.active) continue;

            item.life -= dt;
            if (item.life <= 0) {
                item.active = false;
                continue;
            }

            if (item.type === 0) {
                const progress = 1 - (item.life / item.maxLife);
                // Easing mượt (easeOutQuad)
                const eased = 1 - (1 - progress) * (1 - progress);
                item.radius = 12 + (item.maxRadius - 12) * eased;
            }
        }

        // Cập nhật Delayed Ghost HP Bar cho Boss/MiniBoss gần nhất
        const enemies = (window.Game.Enemies && Array.isArray(window.Game.Enemies.list)) ? window.Game.Enemies.list : null;
        if (enemies && player) {
            let targetBoss = null;
            let minDist = 900;

            for (let i = 0; i < enemies.length; i++) {
                const e = enemies[i];
                if (!e || e.dead || e.hp <= 0) continue;
                if (e.isBoss || e.isMiniBoss) {
                    const dist = Math.hypot(e.x - player.x, e.y - player.y);
                    if (dist <= minDist) {
                        minDist = dist;
                        targetBoss = e;
                    }
                }
            }

            if (targetBoss) {
                const tracker = getBossTracker(targetBoss);
                if (targetBoss.hp < tracker.lastHp) {
                    tracker.holdTimer = 0.28; // Giữ vệt trắng/vàng trong 0.28s trước khi tụt
                    tracker.hitFlashTimer = 0.12;
                } else if (targetBoss.hp > tracker.ghostHp) {
                    tracker.ghostHp = targetBoss.hp;
                }
                tracker.lastHp = targetBoss.hp;

                if (tracker.hitFlashTimer > 0) {
                    tracker.hitFlashTimer = Math.max(0, tracker.hitFlashTimer - dt);
                }

                if (tracker.holdTimer > 0) {
                    tracker.holdTimer -= dt;
                } else if (tracker.ghostHp > targetBoss.hp) {
                    const drainSpeed = Math.max(targetBoss.maxHp * 0.38, (tracker.ghostHp - targetBoss.hp) * 4.5);
                    tracker.ghostHp = Math.max(targetBoss.hp, tracker.ghostHp - drainSpeed * dt);
                }
            }
        }
    }

    // ------------------------------------------------------------------------
    // 5. VẼ HIỆU ỨNG & THANH MÁU BOSS PHÂN ĐOẠN (ZERO SHADOWBLUR, (x | 0))
    // ------------------------------------------------------------------------
    function drawWorldVfx(ctx, camera) {
        const camX = ((camera && camera.x) || 0) | 0;
        const camY = ((camera && camera.y) || 0) | 0;
        const camW = ((camera && camera.width) || window.innerWidth || 1280) | 0;
        const camH = ((camera && camera.height) || window.innerHeight || 720) | 0;

        for (let i = 0; i < POOL_SIZE; i++) {
            const item = vfxPool[i];
            if (!item.active) continue;

            const sx = (item.x - camX) | 0;
            const sy = (item.y - camY) | 0;
            const r = item.radius | 0;

            if (sx < -r - 40 || sx > camW + r + 40 || sy < -r - 40 || sy > camH + r + 40) {
                continue;
            }

            const alpha = Math.max(0, Math.min(1, item.life / item.maxLife));

            ctx.save();
            if (item.type === 0) {
                // Vòng sóng năng lượng chuyển kỷ nguyên / lướt
                ctx.globalAlpha = alpha * 0.85;
                ctx.strokeStyle = item.color;
                ctx.lineWidth = Math.max(1, (item.lineWidth * alpha + 1) | 0);
                ctx.beginPath();
                ctx.arc(sx, sy, r, 0, Math.PI * 2);
                ctx.stroke();

                // Vành lõi sáng bên trong
                const innerR = (r * 0.82) | 0;
                if (innerR > 4) {
                    ctx.globalAlpha = alpha * 0.45;
                    ctx.strokeStyle = item.coreColor;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.arc(sx, sy, innerR, 0, Math.PI * 2);
                    ctx.stroke();
                }
            } else {
                // Dư ảnh tốc biến (Silhouette + Vệt định hướng)
                ctx.translate(sx, sy);
                ctx.rotate(item.angle);
                ctx.globalAlpha = alpha * 0.45;
                ctx.fillStyle = item.color;
                ctx.beginPath();
                ctx.arc(0, 0, r, 0, Math.PI * 2);
                ctx.fill();

                ctx.globalAlpha = alpha * 0.75;
                ctx.strokeStyle = item.coreColor;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, (r + 2) | 0, -0.85, 0.85);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    function drawSegmentedBossGhostBar(ctx) {
        const player = window.Game.player;
        const enemies = (window.Game.Enemies && Array.isArray(window.Game.Enemies.list)) ? window.Game.Enemies.list : null;
        if (!player || !enemies) return;

        let targetBoss = null;
        let minDist = 900;

        for (let i = 0; i < enemies.length; i++) {
            const e = enemies[i];
            if (!e || e.dead || e.hp <= 0) continue;
            if (e.isBoss || e.isMiniBoss) {
                const dist = Math.hypot(e.x - player.x, e.y - player.y);
                if (dist <= minDist) {
                    minDist = dist;
                    targetBoss = e;
                }
            }
        }

        if (!targetBoss) return;

        const tracker = getBossTracker(targetBoss);
        const width = window.innerWidth || 1280;
        const isMainBoss = Boolean(targetBoss.isBoss);

        // Khớp chính xác tọa độ thanh máu Boss của main.js (bx, by, barW, barH)
        const barW = Math.min(420, width * 0.58) | 0;
        const barH = isMainBoss ? 16 : 13;
        const bx = ((width * 0.5) - (barW * 0.5)) | 0;
        const by = 54;

        const maxHp = Math.max(1, targetBoss.maxHp);
        const hpRatio = Math.max(0, Math.min(1, targetBoss.hp / maxHp));
        const ghostRatio = Math.max(hpRatio, Math.min(1, tracker.ghostHp / maxHp));

        const dpr = (window.Game.Runtime && window.Game.Runtime.currentDpr) || window.devicePixelRatio || 1;

        ctx.save();
        // Chuyển về hệ tọa độ màn hình chuẩn (DPR) để vẽ đè khớp thanh HUD Boss
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // 1. Nền tối thanh máu
        ctx.fillStyle = '#090d18';
        ctx.fillRect(bx, by, barW, barH);

        // 2. Lớp Delayed Ghost HP Bar (Vàng/Trắng tụt trễ phía sau)
        if (ghostRatio > hpRatio) {
            const ghostW = (barW * ghostRatio) | 0;
            ctx.fillStyle = tracker.hitFlashTimer > 0 ? '#ffffff' : '#fde047';
            ctx.fillRect(bx, by, ghostW, barH);
        }

        // 3. Thanh máu chính hiện tại
        const fillW = (barW * hpRatio) | 0;
        const fillColor = isMainBoss
            ? (targetBoss.phase === 3 ? '#dc2626' : targetBoss.phase === 2 ? '#f97316' : '#ec4899')
            : '#9333ea';
        ctx.fillStyle = fillColor;
        ctx.fillRect(bx, by, fillW, barH);

        // 4. Vạch chia phân đoạn ngưỡng chuyển pha 25% - 50% - 75% HP
        const q25 = (bx + barW * 0.25) | 0;
        const q50 = (bx + barW * 0.50) | 0;
        const q75 = (bx + barW * 0.75) | 0;

        ctx.fillStyle = 'rgba(9, 13, 24, 0.85)';
        ctx.fillRect(q25, by, 2, barH);
        ctx.fillRect(q50 - 1, by, 3, barH); // Mốc 50% đậm hơn một chút
        ctx.fillRect(q75, by, 2, barH);

        // Điểm sáng nhỏ trên đỉnh vạch chia pha để dễ nhìn trên mobile
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(q25, by, 1, 3);
        ctx.fillRect(q50, by, 1, 4);
        ctx.fillRect(q75, by, 1, 3);

        // 5. Viền khung thanh máu & Chỉ số HP rõ nét
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, barW, barH);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(
            Math.ceil(targetBoss.hp) + ' / ' + targetBoss.maxHp + ' HP',
            (width * 0.5) | 0,
            by + barH - 3
        );

        ctx.restore();
    }

    function drawEnhancer(ctx, camera) {
        ensureHooksInstalled();
        if (!ctx || !window.Game.VfxEnhancer || !window.Game.VfxEnhancer.enabled) return;

        drawWorldVfx(ctx, camera);
        drawSegmentedBossGhostBar(ctx);
    }

    // ------------------------------------------------------------------------
    // 6. XUẤT MODULE CÔNG KHAI & KÍCH HOẠT HOOK AN TOÀN
    // ------------------------------------------------------------------------
    window.Game.VfxEnhancer = {
        enabled: true,
        update: updateEnhancer,
        draw: drawEnhancer
    };

    // Gắn hook ngay nếu Combat/Main đã tồn tại, và kiểm tra lại sau khi DOM/Window tải xong
    ensureHooksInstalled();
    if (typeof window.addEventListener === 'function') {
        window.addEventListener('DOMContentLoaded', ensureHooksInstalled);
        window.addEventListener('load', ensureHooksInstalled);
    }
})();