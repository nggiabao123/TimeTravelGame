/**
 * ============================================================================
 * GAME ENGINE: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * FILE: js/world/world_timelines.js - LOGIC KỶ NGUYÊN, CỔNG THỜI GIAN & SỰ KIỆN
 * ============================================================================
 */

(function () {
    "use strict";

    window.Game = window.Game || {};
    const WORLD_CONSTANTS = window.Game.WORLD_CONSTANTS;
    const World = window.Game.WorldClass || (window.Game.World && window.Game.World.constructor);

    if (!World || !WORLD_CONSTANTS) {
        console.error("[world_timelines.js] Thiếu World hoặc WORLD_CONSTANTS từ world_render.js!");
        return;
    }

    Object.assign(World.prototype, {
        /* ========================================================================== */
        /* I. CHUYỂN ĐỔI KỶ NGUYÊN, VA CHẠM & TƯƠNG TÁC MÔI TRƯỜNG                    */
        /* ========================================================================== */
        setEra(targetEra) {
            if (!WORLD_CONSTANTS.ERAS[targetEra] || this.currentEra === targetEra) return;
            this.targetEra = targetEra;
            this.currentEra = targetEra;

            if (window.Game.state) {
                window.Game.state.currentEra = targetEra;
                window.Game.state.timeline = targetEra;
            }

            this.addCameraShake(7.5, 0.45);

            if (this.eternityTree) {
                if (this.currentEra === WORLD_CONSTANTS.ERAS.PAST) {
                    this.eternityTree.growthStage = 0;
                } else if (this.currentEra === WORLD_CONSTANTS.ERAS.PRESENT) {
                    this.eternityTree.growthStage = 1;
                } else if (this.currentEra === WORLD_CONSTANTS.ERAS.FUTURE) {
                    this.eternityTree.growthStage = 2;
                    if (this.eternityTree.isPlanted && !this.eternityTree.fruitHarvested) {
                        this.eternityTree.hasFruit = true;
                    }
                }
            }

            for (let i = 0; i < this.autoTurrets.length; i++) {
                const turret = this.autoTurrets[i];
                turret.target = null;
                turret.laserBeamVisual = null;
            }
        },

        onTimelineChanged(newTimeline) {
            this.setEra(newTimeline);
        },

        canMoveTo(x, y, radius = 18) {
            if (x - radius < 64 || x + radius > this.width - 64 ||
                y - radius < 64 || y + radius > this.height - 64) {
                return false;
            }

            const minTx = Math.floor((x - radius) / this.tileSize);
            const maxTx = Math.floor((x + radius) / this.tileSize);
            const minTy = Math.floor((y - radius) / this.tileSize);
            const maxTy = Math.floor((y + radius) / this.tileSize);

            for (let ty = minTy; ty <= maxTy; ty++) {
                for (let tx = minTx; tx <= maxTx; tx++) {
                    if (tx < 0 || tx >= this.cols || ty < 0 || ty >= this.rows) return false;
                    const idx = ty * this.cols + tx;
                    if (this.collisionMap[idx] === 1) {
                        const tileLeft = tx * this.tileSize;
                        const tileRight = tileLeft + this.tileSize;
                        const tileTop = ty * this.tileSize;
                        const tileBottom = tileTop + this.tileSize;

                        const closestX = Math.max(tileLeft, Math.min(x, tileRight));
                        const closestY = Math.max(tileTop, Math.min(y, tileBottom));

                        const dx = x - closestX;
                        const dy = y - closestY;
                        if ((dx * dx + dy * dy) < (radius * radius)) {
                            return false;
                        }
                    }
                }
            }

            return true;
        },

        ensureSafePlayerPosition(player) {
            const p = player || window.Game.player;
            if (!p) return;
            if (this.canMoveTo(p.x, p.y, p.radius || 20)) return;

            let step = 32;
            for (let ring = 1; ring <= 10; ring++) {
                for (let i = -ring; i <= ring; i++) {
                    for (let j = -ring; j <= ring; j++) {
                        const testX = p.x + i * step;
                        const testY = p.y + j * step;
                        if (this.canMoveTo(testX, testY, p.radius || 20)) {
                            p.x = testX;
                            p.y = testY;
                            return;
                        }
                    }
                }
            }

            p.x = 2048;
            p.y = 2140;
        },

        getTerrainEffectAt(x, y) {
            const result = {
                inZeroGravity: false,
                inCursedGround: false,
                inHealingSpring: false,
                speedMultiplier: 1.0,
                damageMultiplier: 1.0,
                expMultiplier: 1.0,
                attackRangeMultiplier: 1.0,
                projectileSpeedMultiplier: 1.0
            };

            for (let i = 0; i < this.zeroGravityZones.length; i++) {
                const zg = this.zeroGravityZones[i];
                const distSq = (x - zg.x) * (x - zg.x) + (y - zg.y) * (y - zg.y);
                if (distSq <= zg.radius * zg.radius) {
                    result.inZeroGravity = true;
                    result.attackRangeMultiplier += zg.attackRangeBonus;
                    result.projectileSpeedMultiplier += zg.projectileSpeedBonus;
                    result.speedMultiplier *= 1.15;
                    break;
                }
            }

            for (let i = 0; i < this.cursedGrounds.length; i++) {
                const cg = this.cursedGrounds[i];
                const distSq = (x - cg.x) * (x - cg.x) + (y - cg.y) * (y - cg.y);
                if (distSq <= cg.radius * cg.radius) {
                    result.inCursedGround = true;
                    result.expMultiplier *= cg.expMultiplier;
                    break;
                }
            }

            if (this.currentEra === WORLD_CONSTANTS.ERAS.PRESENT) {
                for (let i = 0; i < this.healingSprings.length; i++) {
                    const hs = this.healingSprings[i];
                    const distSq = (x - hs.x) * (x - hs.x) + (y - hs.y) * (y - hs.y);
                    if (distSq <= hs.radius * hs.radius) {
                        result.inHealingSpring = true;
                        result.healPerSecond = hs.healPerSecond;
                        result.shieldPerSecond = hs.shieldPerSecond;
                        break;
                    }
                }
            }

            return result;
        },

        isPlayerInCursedGround(player) {
            const p = player || window.Game.player;
            if (!p || typeof p.x !== 'number') return false;
            for (let i = 0; i < this.cursedGrounds.length; i++) {
                const cg = this.cursedGrounds[i];
                const dx = p.x - cg.x;
                const dy = p.y - cg.y;
                if (dx * dx + dy * dy <= cg.radius * cg.radius) return true;
            }
            return false;
        },

        getNearbyInteractable(x, y, radius = WORLD_CONSTANTS.INTERACTION_RADIUS) {
            let closest = null;
            let minDistSq = radius * radius;

            for (let i = 0; i < this.shrines.length; i++) {
                const s = this.shrines[i];
                const dSq = (x - s.x) * (x - s.x) + (y - s.y) * (y - s.y);
                if (dSq < minDistSq) {
                    minDistSq = dSq;
                    closest = { type: "SHRINE", data: s, distance: Math.sqrt(dSq) };
                }
            }

            for (let i = 0; i < this.riftPortals.length; i++) {
                const p = this.riftPortals[i];
                const dSq = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
                if (dSq < minDistSq && p.cooldown <= 0) {
                    minDistSq = dSq;
                    closest = { type: "PORTAL", data: p, distance: Math.sqrt(dSq) };
                }
            }

            if (this.eternityTree) {
                const et = this.eternityTree;
                const dSq = (x - et.x) * (x - et.x) + (y - et.y) * (y - et.y);
                if (dSq < minDistSq) {
                    if (this.currentEra === WORLD_CONSTANTS.ERAS.PAST && !et.isPlanted) {
                        minDistSq = dSq;
                        closest = { type: "TREE_PLANT", data: et, distance: Math.sqrt(dSq) };
                    } else if (this.currentEra === WORLD_CONSTANTS.ERAS.FUTURE && et.hasFruit) {
                        minDistSq = dSq;
                        closest = { type: "FRUIT_HARVEST", data: et, distance: Math.sqrt(dSq) };
                    }
                }
            }

            if (this.currentEra === WORLD_CONSTANTS.ERAS.FUTURE) {
                for (let i = 0; i < this.autoTurrets.length; i++) {
                    const turret = this.autoTurrets[i];
                    if (!turret.isRepaired) {
                        const dSq = (x - turret.x) * (x - turret.x) + (y - turret.y) * (y - turret.y);
                        if (dSq < minDistSq) {
                            minDistSq = dSq;
                            closest = { type: "TURRET_REPAIR", data: turret, distance: Math.sqrt(dSq) };
                        }
                    }
                }
            }

            for (let i = 0; i < this.spikeTraps.length; i++) {
                const trap = this.spikeTraps[i];
                const lever = trap.lever;
                const dSq = (x - lever.x) * (x - lever.x) + (y - lever.y) * (y - lever.y);
                if (dSq < minDistSq) {
                    minDistSq = dSq;
                    closest = { type: "TRAP_LEVER", data: trap, distance: Math.sqrt(dSq) };
                }
            }

            if (this.paradoxVault) {
                const seal = this.paradoxVault.pillarSeals[this.currentEra];
                if (seal && !seal.activated) {
                    const dSq = (x - seal.x) * (x - seal.x) + (y - seal.y) * (y - seal.y);
                    if (dSq < minDistSq) {
                        minDistSq = dSq;
                        closest = { type: "PARADOX_SEAL", data: seal, distance: Math.sqrt(dSq) };
                    }
                }

                const pv = this.paradoxVault;
                const dSqVault = (x - pv.x) * (x - pv.x) + (y - pv.y) * (y - pv.y);
                if (dSqVault < minDistSq && pv.isUnlocked && !pv.isOpened) {
                    minDistSq = dSqVault;
                    closest = { type: "PARADOX_VAULT", data: pv, distance: Math.sqrt(dSqVault) };
                }
            }

            return closest;
        },

        interact(player) {
            const p = player || window.Game.player;
            if (!p) return false;
            const interactable = this.getNearbyInteractable(p.x, p.y);
            if (!interactable) return false;

            switch (interactable.type) {
                case "SHRINE":
                    return this._activateShrine(interactable.data, p);
                case "PORTAL":
                    return this._useRiftPortal(interactable.data, p);
                case "TREE_PLANT":
                    return this._plantEternityTree(interactable.data, p);
                case "FRUIT_HARVEST":
                    return this._harvestFruitOfEternity(interactable.data, p);
                case "TURRET_REPAIR":
                    return this._repairAutoTurret(interactable.data, p);
                case "TRAP_LEVER":
                    return this._toggleSpikeTrapReversal(interactable.data, p);
                case "PARADOX_SEAL":
                    return this._activateParadoxSeal(interactable.data, p);
                case "PARADOX_VAULT":
                    return this._openParadoxVault(interactable.data, p);
                default:
                    return false;
            }
        },

        _activateShrine(shrine, player) {
            if (shrine.cooldown > 0) {
                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(shrine.x, shrine.y - 40, `Đang hồi (${Math.ceil(shrine.cooldown)}s)`, "#aaaaaa");
                }
                return false;
            }

            shrine.cooldown = shrine.maxCooldown;
            shrine.activeBeamTimer = 2.2;

            if (shrine.buffType === "DAMAGE_BOOST") {
                if (typeof player.addBuff === "function") {
                    player.addBuff({
                        id: "shrine_war_boost",
                        name: "Thần Lực Nhân Quả (+50% ST)",
                        duration: shrine.buffDuration,
                        statModifiers: { damageMultiplier: 1.50 },
                        color: "#ff3b30"
                    });
                }
            } else if (shrine.buffType === "INVULNERABILITY") {
                if (typeof player.addBuff === "function") {
                    player.addBuff({
                        id: "shrine_immortal_boost",
                        name: "Kim Thân Bất Hoại (10s)",
                        duration: shrine.buffDuration,
                        statModifiers: { isInvulnerable: true },
                        color: "#ffd60a"
                    });
                }
            } else if (shrine.buffType === "COOLDOWN_REDUCTION") {
                if (typeof player.addBuff === "function") {
                    player.addBuff({
                        id: "shrine_space_boost",
                        name: "Gia Tốc Hư Không (-30% Hồi Chiêu)",
                        duration: shrine.buffDuration,
                        statModifiers: { cooldownReduction: 0.30 },
                        color: "#00f0ff"
                    });
                }
                player.shield = Math.min(player.maxShield || 100, (player.shield || 0) + 50);
            }

            this.addCameraShake(4.0, 0.3);

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 50, `KÍCH HOẠT: ${shrine.name.toUpperCase()}!`, shrine.color);
            }

            return true;
        },

        _useRiftPortal(portal, player) {
            if (portal.cooldown > 0) return false;

            player.x = portal.targetX;
            player.y = portal.targetY;

            portal.cooldown = portal.maxCooldown;
            const targetPortal = this.riftPortals.find(p => p.id === portal.pairId);
            if (targetPortal) {
                targetPortal.cooldown = targetPortal.maxCooldown;
            }

            this.addCameraShake(5.0, 0.25);

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 45, "🌀 DỊCH CHUYỂN TỨC THỜI!", portal.color);
            }

            return true;
        },

        _plantEternityTree(tree, player) {
            if (this.currentEra !== WORLD_CONSTANTS.ERAS.PAST) return false;

            tree.isPlanted = true;
            if (window.Game.state) {
                window.Game.state.isTreePlanted = true;
            }

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(tree.x, tree.y - 50, "🌱 ĐÃ GIEO MẦM CÂY NHÂN QUẢ!", "#70e000");
            }

            return true;
        },

        _harvestFruitOfEternity(tree, player) {
            if (this.currentEra !== WORLD_CONSTANTS.ERAS.FUTURE || !tree.hasFruit) return false;

            tree.hasFruit = false;
            tree.fruitHarvested = true;

            if (window.Game.state) {
                window.Game.state.bonusMaxHp = (window.Game.state.bonusMaxHp || 0) + 10;
            }
            player.maxHp = (player.baseMaxHp || 100) + (window.Game.state ? window.Game.state.bonusMaxHp : 10);
            player.hp = Math.min(player.maxHp, player.hp + 50);

            this.addCameraShake(4.5, 0.35);

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(player.x, player.y - 50, "🍎 QUẢ VĨNH HẰNG: +10 MAX HP VĨNH VIỄN!", "#ff4d6d");
            }

            return true;
        },

        _repairAutoTurret(turret, player) {
            if (turret.isRepaired) return false;

            const playerGold = player.gold || (window.Game.state ? window.Game.state.gold : 0) || 0;
            if (playerGold < turret.repairCost) {
                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(turret.x, turret.y - 40, `Cần ${turret.repairCost} Vàng để sửa!`, "#ff4444");
                }
                return false;
            }

            if (typeof player.spendGold === "function") {
                player.spendGold(turret.repairCost);
            } else if (window.Game.state) {
                window.Game.state.gold = Math.max(0, playerGold - turret.repairCost);
                player.gold = window.Game.state.gold;
            }

            turret.isRepaired = true;
            this.addCameraShake(3.0, 0.2);

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(turret.x, turret.y - 50, "⚡ ĐÃ SỬA CHỮA TRỤ LASER TỰ ĐỘNG!", "#00f0ff");
            }

            return true;
        },

        _toggleSpikeTrapReversal(trap, player) {
            trap.isReversed = !trap.isReversed;
            trap.lever.isActivated = trap.isReversed;

            const statusText = trap.isReversed ? "🛡️ BẪY ĐINH: ĐẢO CHIỀU DIỆT QUÁI!" : "⚠️ BẪY ĐINH: CHẾ ĐỘ THƯỜNG!";
            const statusColor = trap.isReversed ? "#00ff88" : "#ff3333";

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(trap.lever.x, trap.lever.y - 40, statusText, statusColor);
            }

            return true;
        },

        _activateParadoxSeal(seal, player) {
            if (seal.activated) return false;

            seal.activated = true;
            if (window.Game.state) {
                window.Game.state.paradoxSeals = window.Game.state.paradoxSeals || {};
                window.Game.state.paradoxSeals[this.currentEra] = true;
            }

            this.addCameraShake(5.0, 0.3);

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(seal.x, seal.y - 45, `✨ ĐÃ GIẢI ẤN KÝ: ${seal.name.toUpperCase()}!`, seal.color);
            }

            const seals = this.paradoxVault.pillarSeals;
            if (seals.PAST.activated && seals.PRESENT.activated && seals.FUTURE.activated) {
                this.paradoxVault.isUnlocked = true;
                if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                    window.Game.Combat.spawnFloatingText(this.paradoxVault.x, this.paradoxVault.y - 60, "🔓 RƯƠNG NGHỊCH LÝ ĐÃ MỞ KHÓA TẠI KHU TRUNG TÂM!", "#ffd700");
                }
            }

            return true;
        },

        _openParadoxVault(vault, player) {
            if (!vault.isUnlocked || vault.isOpened) return false;

            vault.isOpened = true;

            const bonusGold = 1000;
            if (typeof player.addGold === "function") {
                player.addGold(bonusGold);
            } else if (window.Game.state) {
                window.Game.state.gold = (window.Game.state.gold || 0) + bonusGold;
                player.gold = window.Game.state.gold;
            }

            if (window.Game.state && Array.isArray(window.Game.state.ownedWeapons)) {
                if (!window.Game.state.ownedWeapons.includes('void_scythe')) {
                    window.Game.state.ownedWeapons.push('void_scythe');
                }
            }

            this.addCameraShake(10.0, 0.7);

            if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                window.Game.Combat.spawnFloatingText(vault.x, vault.y - 70, "👑 MỞ RƯƠNG NGHỊCH LÝ: NHẬN VŨ KHÍ THẦN THOẠI & 1000 VÀNG!", "#ffd700");
            }

            return true;
        },

        /* ========================================================================== */
        /* IV. VÒNG LẶP UPDATE THẾ GIỚI & CƠ CHẾ THỜI GIAN THEO DELTA TIME           */
        /* ========================================================================== */
        update(dt, player, enemies = [], projectiles = []) {
            const p = player || window.Game.player;
            const ens = (Array.isArray(enemies) && enemies.length > 0)
                ? enemies
                : ((window.Game.Enemies && window.Game.Enemies.list) || []);

            // 1. Cập nhật Rung chấn Camera (Screen Shake)
            if (this.cameraShake.duration > 0) {
                this.cameraShake.duration -= dt;
                const progress = Math.max(0, this.cameraShake.duration);
                this.cameraShake.x = (Math.random() - 0.5) * 2 * this.cameraShake.intensity * progress;
                this.cameraShake.y = (Math.random() - 0.5) * 2 * this.cameraShake.intensity * progress;
                if (this.cameraShake.duration <= 0) {
                    this.cameraShake.x = 0;
                    this.cameraShake.y = 0;
                }
            }

            // 2. Đồng bộ trạng thái toàn cục Game.state.timeline
            if (window.Game.state && window.Game.state.timeline && this.currentEra !== window.Game.state.timeline) {
                this.setEra(window.Game.state.timeline);
            }

            // 3. Đồng bộ trạng thái Cây Nhân Quả & Rương Nghịch Lý từ Game.state
            if (window.Game.state && window.Game.state.isTreePlanted && this.eternityTree) {
                this.eternityTree.isPlanted = true;
            }

            if (window.Game.state && window.Game.state.paradoxSeals && this.paradoxVault) {
                if (window.Game.state.paradoxSeals.PAST) this.paradoxVault.pillarSeals.PAST.activated = true;
                if (window.Game.state.paradoxSeals.PRESENT) this.paradoxVault.pillarSeals.PRESENT.activated = true;
                if (window.Game.state.paradoxSeals.FUTURE) this.paradoxVault.pillarSeals.FUTURE.activated = true;

                if (this.paradoxVault.pillarSeals.PAST.activated &&
                    this.paradoxVault.pillarSeals.PRESENT.activated &&
                    this.paradoxVault.pillarSeals.FUTURE.activated) {
                    this.paradoxVault.isUnlocked = true;
                }
            }

            // 4. Update các hệ thống tương tác và môi trường
            this._updateTemporalShrines(dt);
            this._updateRiftPortals(dt, p);
            this._updateTemporalStorms(dt, p, ens);
            this._updateHealingSprings(dt, p);
            this._updateAutoTurrets(dt, ens, projectiles);
            this._updateSpikeTraps(dt, p, ens);
            this._updateParadoxVault(dt);
            this._updateWeatherAndFloatingRocks(dt);
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT IV.1: ĐÀI CẦU NGUYỆN NHÂN QUẢ                                 */
        /* ---------------------------------------------------------------------- */
        _updateTemporalShrines(dt) {
            for (let i = 0; i < this.shrines.length; i++) {
                const s = this.shrines[i];
                if (s.cooldown > 0) {
                    s.cooldown = Math.max(0, s.cooldown - dt);
                }
                if (s.activeBeamTimer > 0) {
                    s.activeBeamTimer = Math.max(0, s.activeBeamTimer - dt);
                }
                s.runeAngle = (s.runeAngle + dt * 1.2) % (Math.PI * 2);
            }
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT IV.2: CỔNG DỊCH CHUYỂN TỨC THỜI (HẠN CHẾ KẸT DỊCH CHUYỂN)     */
        /* ---------------------------------------------------------------------- */
        _updateRiftPortals(dt, player) {
            for (let i = 0; i < this.riftPortals.length; i++) {
                const p = this.riftPortals[i];
                if (p.cooldown > 0) {
                    p.cooldown = Math.max(0, p.cooldown - dt);
                }
                p.vortexRotation = (p.vortexRotation + dt * 2.8) % (Math.PI * 2);
                p.pulsePhase = (p.pulsePhase + dt * 3.5) % (Math.PI * 2);

                // Chỉ tự động dịch chuyển khi bước sâu vào tâm (<22px) và cổng đã sẵn sàng
                if (player && p.cooldown <= 0) {
                    const dx = player.x - p.x;
                    const dy = player.y - p.y;
                    if (dx * dx + dy * dy <= 22 * 22) {
                        this._useRiftPortal(p, player);
                    }
                }
            }
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT IV.3: BÃO SÉT DỊ BIẾN (STORM WARNING & LIGHTNING STRIKE)       */
        /* ---------------------------------------------------------------------- */
        _updateTemporalStorms(dt, player, enemies) {
            this.stormTimer += dt;
            if (this.stormTimer >= this.stormInterval) {
                this.stormTimer = 0;
                this._spawnTemporalStormCluster(player);
            }

            for (let i = this.storms.length - 1; i >= 0; i--) {
                const storm = this.storms[i];
                storm.timer += dt;

                if (storm.state === "WARNING") {
                    storm.warningProgress = Math.min(1.0, storm.timer / storm.warningDuration);
                    if (storm.timer >= storm.warningDuration) {
                        storm.state = "STRIKE";
                        storm.timer = 0;
                        this._executeStormStrike(storm, player, enemies);
                    }
                } else if (storm.state === "STRIKE") {
                    storm.strikeProgress = Math.min(1.0, storm.timer / storm.strikeDuration);
                    if (storm.timer >= storm.strikeDuration) {
                        this.storms.splice(i, 1);
                    }
                }
            }
        },

        _spawnTemporalStormCluster(player) {
            const stormCount = 3 + Math.floor(Math.random() * 3);
            const anchorX = player ? player.x : 2048;
            const anchorY = player ? player.y : 2048;

            for (let i = 0; i < stormCount; i++) {
                const offsetAngle = Math.random() * Math.PI * 2;
                const offsetDist = 120 + Math.random() * 480;
                const stormX = Math.max(128, Math.min(this.width - 128, anchorX + Math.cos(offsetAngle) * offsetDist));
                const stormY = Math.max(128, Math.min(this.height - 128, anchorY + Math.sin(offsetAngle) * offsetDist));

                this.storms.push({
                    x: stormX,
                    y: stormY,
                    radius: 80 + Math.random() * 40,
                    state: "WARNING",
                    timer: 0,
                    warningDuration: 1.2,
                    strikeDuration: 0.45,
                    warningProgress: 0,
                    strikeProgress: 0,
                    damage: 85,
                    color: "#00f0ff",
                    arcs: this._generateLightningBranchPoints(stormX, stormY)
                });
            }
        },

        _generateLightningBranchPoints(targetX, targetY) {
            const points = [];
            let currentX = targetX + (Math.random() - 0.5) * 80;
            let currentY = targetY - 450;
            points.push({ x: currentX, y: currentY });

            const segments = 8;
            const stepY = 450 / segments;

            for (let i = 1; i < segments; i++) {
                currentY += stepY;
                currentX += (Math.random() - 0.5) * 60;
                points.push({ x: currentX, y: currentY });
            }
            points.push({ x: targetX, y: targetY });
            return points;
        },

        _executeStormStrike(storm, player, enemies) {
            this.addCameraShake(6.5, 0.35);

            if (player) {
                const dx = player.x - storm.x;
                const dy = player.y - storm.y;
                if (dx * dx + dy * dy <= storm.radius * storm.radius) {
                    if (typeof player.takeDamage === "function") {
                        player.takeDamage(storm.damage, "LIGHTNING_STORM");
                    } else if (!player.isInvulnerable) {
                        player.hp = Math.max(0, (player.hp || 100) - storm.damage);
                    }
                    if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                        window.Game.Combat.spawnFloatingText(player.x, player.y - 30, `-${storm.damage} SẤM SÉT!`, "#ff0055");
                    }
                }
            }

            const r2 = storm.radius * storm.radius;
            for (let i = 0; i < enemies.length; i++) {
                const enemy = enemies[i];
                if (!enemy || enemy.dead || enemy.isDead) continue;
                const edx = enemy.x - storm.x;
                const edy = enemy.y - storm.y;
                if (edx * edx + edy * edy <= r2) {
                    if (window.Game.Enemies && typeof window.Game.Enemies.damageEnemy === 'function') {
                        window.Game.Enemies.damageEnemy(enemy, Math.round(storm.damage * 1.5), true, false, true);
                    } else if (typeof enemy.takeDamage === "function") {
                        enemy.takeDamage(storm.damage * 1.5, true);
                    } else {
                        enemy.hp = Math.max(0, (enemy.hp || 50) - storm.damage * 1.5);
                    }
                }
            }
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT IV.5: SUỐI NƯỚC SINH MỆNH (CHỈ KÍCH HOẠT Ở HIỆN TẠI)         */
        /* ---------------------------------------------------------------------- */
        _updateHealingSprings(dt, player) {
            if (this.currentEra !== WORLD_CONSTANTS.ERAS.PRESENT) return;

            for (let i = 0; i < this.healingSprings.length; i++) {
                const spring = this.healingSprings[i];
                spring.ripplePhase = (spring.ripplePhase + dt * 2.2) % (Math.PI * 2);

                if (player) {
                    const dx = player.x - spring.x;
                    const dy = player.y - spring.y;
                    if (dx * dx + dy * dy <= spring.radius * spring.radius) {
                        if (player.hp < player.maxHp) {
                            player.hp = Math.min(player.maxHp, player.hp + spring.healPerSecond * dt);
                        }
                        if (player.shield !== undefined && player.maxShield !== undefined && player.shield < player.maxShield) {
                            player.shield = Math.min(player.maxShield, player.shield + spring.shieldPerSecond * dt);
                        }

                        if (!this._isUltraPerformance() && Math.random() < 0.25) {
                            spring.bubbleParticles.push({
                                x: player.x + (Math.random() - 0.5) * 40,
                                y: player.y + (Math.random() - 0.5) * 40,
                                vy: -35 - Math.random() * 25,
                                life: 0.8,
                                maxLife: 0.8,
                                size: 2 + Math.random() * 3
                            });
                        }
                    }
                }

                for (let b = spring.bubbleParticles.length - 1; b >= 0; b--) {
                    const p = spring.bubbleParticles[b];
                    p.life -= dt;
                    p.y += p.vy * dt;
                    if (p.life <= 0) {
                        spring.bubbleParticles.splice(b, 1);
                    }
                }
            }
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT IV.6: TRỤ PHÁO LASER TỰ ĐỘNG (CHỈ KÍCH HOẠT Ở TƯƠNG LAI)     */
        /* ---------------------------------------------------------------------- */
        _updateAutoTurrets(dt, enemies, projectiles) {
            if (this.currentEra !== WORLD_CONSTANTS.ERAS.FUTURE) return;

            for (let i = 0; i < this.autoTurrets.length; i++) {
                const turret = this.autoTurrets[i];
                if (!turret.isRepaired) continue;

                if (turret.laserBeamVisual) {
                    turret.laserBeamVisual.timer -= dt;
                    if (turret.laserBeamVisual.timer <= 0) {
                        turret.laserBeamVisual = null;
                    }
                }

                turret.fireTimer += dt;

                let target = null;
                let minDistSq = turret.attackRange * turret.attackRange;

                for (let e = 0; e < enemies.length; e++) {
                    const enemy = enemies[e];
                    if (!enemy || enemy.dead || enemy.isDead) continue;
                    const dx = enemy.x - turret.x;
                    const dy = enemy.y - turret.y;
                    const dSq = dx * dx + dy * dy;
                    if (dSq <= minDistSq) {
                        minDistSq = dSq;
                        target = enemy;
                    }
                }

                turret.target = target;

                if (target) {
                    const targetAngle = Math.atan2(target.y - turret.y, target.x - turret.x);
                    let diff = targetAngle - turret.barrelAngle;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    turret.barrelAngle += diff * Math.min(1.0, dt * 8.0);

                    if (turret.fireTimer >= turret.fireRate) {
                        turret.fireTimer = 0;
                        turret.laserBeamVisual = {
                            startX: turret.x + Math.cos(turret.barrelAngle) * 24,
                            startY: turret.y + Math.sin(turret.barrelAngle) * 24,
                            targetX: target.x,
                            targetY: target.y,
                            timer: 0.16
                        };

                        if (window.Game.Enemies && typeof window.Game.Enemies.damageEnemy === 'function') {
                            window.Game.Enemies.damageEnemy(target, turret.damage, false);
                        } else if (typeof target.takeDamage === "function") {
                            target.takeDamage(turret.damage, false);
                        } else {
                            target.hp = Math.max(0, (target.hp || 30) - turret.damage);
                        }

                        if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                            window.Game.Combat.spawnFloatingText(target.x, target.y - 30, `-${turret.damage}`, "#00f0ff");
                        }
                    }
                }
            }
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT IV.7: BẪY ĐINH PHẢN NGHỊCH (ĐẢO CHIỀU SÁT THƯƠNG QUÁI)        */
        /* ---------------------------------------------------------------------- */
        _updateSpikeTraps(dt, player, enemies) {
            for (let i = 0; i < this.spikeTraps.length; i++) {
                const trap = this.spikeTraps[i];
                trap.cycleTimer += dt;

                const modTime = trap.cycleTimer % trap.cycleInterval;
                if (modTime < 2.0) {
                    trap.spikeState = "UP";
                } else if (modTime < 2.4) {
                    trap.spikeState = "RETRACTING";
                } else {
                    trap.spikeState = "DOWN";
                }

                if (trap.spikeState !== "UP") continue;

                const left = trap.x - trap.width / 2;
                const right = trap.x + trap.width / 2;
                const top = trap.y - trap.height / 2;
                const bottom = trap.y + trap.height / 2;

                if (!trap.isReversed && player) {
                    if (player.x >= left && player.x <= right && player.y >= top && player.y <= bottom) {
                        if (!player.isInvulnerable) {
                            const dmg = trap.damage * dt;
                            if (typeof player.takeDamage === "function") {
                                player.takeDamage(dmg, "SPIKE_TRAP");
                            } else {
                                player.hp = Math.max(0, (player.hp || 100) - dmg);
                            }
                        }
                    }
                } else if (trap.isReversed) {
                    for (let e = 0; e < enemies.length; e++) {
                        const enemy = enemies[e];
                        if (!enemy || enemy.dead || enemy.isDead) continue;
                        if (enemy.x >= left && enemy.x <= right && enemy.y >= top && enemy.y <= bottom) {
                            const totalDamage = (trap.damage * 1.8 + trap.bleedDamage) * dt;
                            if (window.Game.Enemies && typeof window.Game.Enemies.damageEnemy === 'function') {
                                window.Game.Enemies.damageEnemy(enemy, totalDamage, false);
                            } else if (typeof enemy.takeDamage === "function") {
                                enemy.takeDamage(totalDamage, false);
                            } else {
                                enemy.hp = Math.max(0, (enemy.hp || 40) - totalDamage);
                            }
                        }
                    }
                }
            }
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT IV.8: RƯƠNG BÁU NGHỊCH LÝ                                      */
        /* ---------------------------------------------------------------------- */
        _updateParadoxVault(dt) {
            if (!this.paradoxVault) return;
            this.paradoxVault.pulseAngle = (this.paradoxVault.pulseAngle + dt * 2.5) % (Math.PI * 2);
        },

        /* ---------------------------------------------------------------------- */
        /* CẬP NHẬT HẠT THỜI TIẾT VÀ ĐÁ NỔI                                       */
        /* ---------------------------------------------------------------------- */
        _updateWeatherAndFloatingRocks(dt) {
            if (!this._isUltraPerformance()) {
                for (let i = 0; i < this.weatherParticles.length; i++) {
                    const p = this.weatherParticles[i];
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    if (p.y > this.height) {
                        p.y = 0;
                        p.x = Math.random() * this.width;
                    }
                    if (p.x < 0) p.x = this.width;
                    if (p.x > this.width) p.x = 0;
                }
            }

            for (let i = 0; i < this.floatingRocks.length; i++) {
                const rock = this.floatingRocks[i];
                rock.phase = (rock.phase + dt * rock.floatSpeed) % (Math.PI * 2);
                rock.rotation = (rock.rotation + dt * rock.rotSpeed) % (Math.PI * 2);
                rock.x = rock.baseX + Math.cos(rock.phase) * (rock.amplitude * 0.4);
                rock.y = rock.baseY + Math.sin(rock.phase) * rock.amplitude;
            }
        }
    });
})();