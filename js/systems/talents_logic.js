/**
 * ============================================================================
 * TRÒ CHƠI: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER ACTION RPG)
 * FILE: js/systems/talents_logic.js (Logic xử lý Thiên Phú, Danh Hiệu, Kỹ Năng & Tinh Linh)
 * PHIÊN BẢN: 2026 Engine Overhaul - 120Hz Ultra Performance Edition
 * ============================================================================
 * LƯU Ý THỨ TỰ NẠP SCRIPT TRONG index.html:
 * 1. <script src="js/systems/talents_data.js"></script>
 * 2. <script src="js/systems/talents_logic.js"></script>
 * ============================================================================
 */

(function () {
    'use strict';

    window.Game = window.Game || {};
    window.Game.TalentsAndTitles = window.Game.TalentsAndTitles || {};

    const TalentsLogic = {
        initialized: false,
        activeTab: 'berserk', // 'berserk' | 'bulwark' | 'utility'

        // ====================================================================
        // KHỞI TẠO & ĐỒNG BỘ DỮ LIỆU BAN ĐẦU
        // ====================================================================
        init: function () {
            if (this.initialized) return;

            if (!window.Game.state) {
                window.Game.state = {};
            }

            if (!window.Game.state.talents) {
                window.Game.state.talents = {};
            }

            // Điền giá trị mặc định cấp 0 cho toàn bộ 24 thiên phú
            Object.keys(this.TALENTS_CONFIG).forEach((talentId) => {
                if (typeof window.Game.state.talents[talentId] !== 'number') {
                    window.Game.state.talents[talentId] = 0;
                }
            });

            // Danh hiệu đã mở khóa và đang trang bị
            if (!window.Game.state.unlockedTitles) {
                window.Game.state.unlockedTitles = ['title_swordmaster'];
            }
            if (!window.Game.state.equippedTitle) {
                window.Game.state.equippedTitle = 'title_swordmaster';
            }

            // Nhánh kỹ năng nhân vật (III.1 - III.10)
            if (!window.Game.state.unlockedSkills) {
                window.Game.state.unlockedSkills = [];
            }

            // Bậc tiến hóa tinh linh (Mặc định Stage 1)
            if (typeof window.Game.state.petEvolutionStage !== 'number') {
                window.Game.state.petEvolutionStage = 1;
            }

            // Thống kê thành tựu để check danh hiệu
            if (!window.Game.state.achievementStats) {
                window.Game.state.achievementStats = {
                    totalMeleeHits: 0,
                    totalParries: 0,
                    killsWithScythe: 0,
                    perfectDodges: 0,
                    totalDamageTaken: 0,
                    bossChronoKills: 0,
                    longRangeLaserHits: 0,
                    multiKillsCannon: 0,
                    lifetimeGold: 0,
                    lifetimeShards: 0,
                    maxAbyssFloor: 0,
                    totalMiniBossKills: 0,
                    flawlessSurvivals: 0,
                    rageMaxTimeRecord: 0,
                    quantumRewindSaves: 0
                };
            }

            this.bindDomEvents();
            this.applyAllTalentsToPlayer();
            this.applyEquippedTitleStats();

            this.initialized = true;
            console.log('✅ [TalentsAndTitles] Khởi tạo thành công hệ thống Thiên Phú, Danh Hiệu & Tiến Hóa Tinh Linh.');
        },

        bindDomEvents: function () {
            const btnOpenTalents = document.getElementById('btn-open-talents');
            if (btnOpenTalents) {
                btnOpenTalents.addEventListener('click', () => {
                    this.openTalentsModal();
                });
            }

            const btnOpenTitles = document.getElementById('btn-open-titles');
            if (btnOpenTitles) {
                btnOpenTitles.addEventListener('click', () => {
                    this.openTitlesModal();
                });
            }

            const btnResetTalents = document.getElementById('btn-reset-talents');
            if (btnResetTalents) {
                btnResetTalents.addEventListener('click', () => {
                    this.resetAllTalents();
                });
            }
        },

        // ====================================================================
        // TÍNH TOÁN CHI PHÍ NÂNG CẤP THIÊN PHÚ
        // ====================================================================
        getTalentCost: function (talentId) {
            const config = this.TALENTS_CONFIG[talentId];
            if (!config) return { gold: 0, shards: 0 };

            const currentLvl = window.Game.state.talents[talentId] || 0;
            if (currentLvl >= config.maxLevel) {
                return { gold: 0, shards: 0, maxed: true };
            }

            const multiplier = Math.pow(config.costMultiplier, currentLvl);
            const goldCost = Math.round(config.costGoldPerLevel * multiplier);
            const shardCost = config.costShardsPerLevel > 0 
                ? Math.round(config.costShardsPerLevel + currentLvl * 1.2) 
                : 0;

            return {
                gold: goldCost,
                shards: shardCost,
                maxed: false
            };
        },

        canUpgradeTalent: function (talentId) {
            const config = this.TALENTS_CONFIG[talentId];
            if (!config) return { canUpgrade: false, reason: 'Không tìm thấy thiên phú!' };

            const currentLvl = window.Game.state.talents[talentId] || 0;
            if (currentLvl >= config.maxLevel) {
                return { canUpgrade: false, reason: 'Thiên phú đã đạt cấp tối đa!' };
            }

            if (config.requires) {
                const parentLvl = window.Game.state.talents[config.requires] || 0;
                const reqLevel = config.reqLevel || 1;
                if (parentLvl < reqLevel) {
                    const parentConfig = this.TALENTS_CONFIG[config.requires];
                    return {
                        canUpgrade: false,
                        reason: `Cần nâng cấp [${parentConfig ? parentConfig.name : config.requires}] lên cấp ${reqLevel}!`
                    };
                }
            }

            const cost = this.getTalentCost(talentId);
            const currentGold = window.Game.state.gold || 0;
            const currentShards = window.Game.state.timeShards || 0;

            if (currentGold < cost.gold) {
                return {
                    canUpgrade: false,
                    reason: `Không đủ Vàng (Cần: ${cost.gold.toLocaleString('vi-VN')} G)!`
                };
            }

            if (currentShards < cost.shards) {
                return {
                    canUpgrade: false,
                    reason: `Không đủ Mảnh Thời Không (Cần: ${cost.shards} 💎)!`
                };
            }

            return { canUpgrade: true, cost: cost };
        },

        upgradeTalent: function (talentId) {
            const check = this.canUpgradeTalent(talentId);
            if (!check.canUpgrade) {
                if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                    window.Game.Systems.showToastNotification(`⚠️ ${check.reason}`, 'warning');
                }
                return false;
            }

            const cost = check.cost;
            window.Game.state.gold -= cost.gold;
            window.Game.state.timeShards -= cost.shards;
            window.Game.state.talents[talentId] = (window.Game.state.talents[talentId] || 0) + 1;

            if (window.Game.Systems && typeof window.Game.Systems.saveGame === 'function') {
                window.Game.Systems.saveGame();
            }

            this.applyAllTalentsToPlayer();

            if (window.Game.Systems && typeof window.Game.Systems.playSound === 'function') {
                window.Game.Systems.playSound('upgrade_success');
            }

            const talentInfo = this.TALENTS_CONFIG[talentId];
            if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                window.Game.Systems.showToastNotification(
                    `✨ Đã nâng cấp [${talentInfo.name}] lên Cấp ${window.Game.state.talents[talentId]}!`,
                    'success'
                );
            }

            this.renderTalentsTree();

            if (window.Game.Systems && typeof window.Game.Systems.updateLobbyUI === 'function') {
                window.Game.Systems.updateLobbyUI();
            }

            return true;
        },

        // ====================================================================
        // HOÀN TRẢ TOÀN BỘ ĐIỂM THIÊN PHÚ (RESET TALENTS & REFUND 100%)
        // ====================================================================
        resetAllTalents: function () {
            if (!confirm('Bạn có chắc chắn muốn TẨY ĐIỂM toàn bộ Cây Thiên Phú? Toàn bộ Vàng và Mảnh Thời Không 💎 đã dùng sẽ được hoàn trả 100%!')) {
                return;
            }

            let totalRefundGold = 0;
            let totalRefundShards = 0;

            Object.keys(this.TALENTS_CONFIG).forEach((talentId) => {
                const config = this.TALENTS_CONFIG[talentId];
                const allocatedLvl = window.Game.state.talents[talentId] || 0;

                for (let lvl = 0; lvl < allocatedLvl; lvl++) {
                    const multiplier = Math.pow(config.costMultiplier, lvl);
                    const g = Math.round(config.costGoldPerLevel * multiplier);
                    const s = config.costShardsPerLevel > 0 
                        ? Math.round(config.costShardsPerLevel + lvl * 1.2) 
                        : 0;
                    totalRefundGold += g;
                    totalRefundShards += s;
                }

                window.Game.state.talents[talentId] = 0;
            });

            window.Game.state.gold = (window.Game.state.gold || 0) + totalRefundGold;
            window.Game.state.timeShards = (window.Game.state.timeShards || 0) + totalRefundShards;

            if (window.Game.Systems && typeof window.Game.Systems.saveGame === 'function') {
                window.Game.Systems.saveGame();
            }

            this.applyAllTalentsToPlayer();
            this.renderTalentsTree();

            if (window.Game.Systems && typeof window.Game.Systems.updateLobbyUI === 'function') {
                window.Game.Systems.updateLobbyUI();
            }

            if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                window.Game.Systems.showToastNotification(
                    `♻️ Tẩy điểm thành công! Đã hoàn trả: +${totalRefundGold.toLocaleString('vi-VN')} G và +${totalRefundShards} 💎.`,
                    'info'
                );
            }
        },

        // ====================================================================
        // TÍNH TOÁN & ÁP DỤNG CHỈ SỐ THIÊN PHÚ VÀO PLAYER VĨNH VIỄN
        // ====================================================================
        applyAllTalentsToPlayer: function () {
            const player = window.Game.player;
            const state = window.Game.state;
            if (!state || !state.talents) return;

            const bonuses = {
                meleeDamagePercent: 0,
                rangedDamagePercent: 0,
                critRate: 0,
                critDamage: 0,
                lifeStealPercent: 0,
                armorPenetrationPercent: 0,
                swordWaveSpeedPercent: 0,
                swordWaveDamagePercent: 0,
                parryReflectBonusPercent: 0,
                parryRageGain: 0,
                executeThreshold: 0,
                slaughterBonusAttack: 0,

                maxHpBonus: 0,
                maxShieldBonus: 0,
                baseArmor: 0,
                hpRegenPerSecond: 0,
                thornReflectDamagePercent: 0,
                damageReductionPercent: 0,
                shieldBreakStunSeconds: 0,
                shieldBreakAoeDamage: 0,
                lowHpArmorBoostPercent: 0,
                lowHpDamageBoostPercent: 0,
                cheatDeathCooldownSec: 0,
                cheatDeathInvulnerableSec: 0,

                moveSpeedBonus: 0,
                magnetRadiusBonus: 0,
                doubleGoldExpChance: 0,
                cooldownReductionPercent: 0,
                heatCooldownRateBonus: 0,
                dashCostRageDiscount: 0,
                bonusShardDropChance: 0,
                orbSpawnMultiplier: 1.0,
                freezeDurationBonusSec: 0,
                slowEffectBoostPercent: 0,
                globalVacuumEvery20s: false,
                allItemBuffDurationSec: 0
            };

            Object.keys(this.TALENTS_CONFIG).forEach((talentId) => {
                const lvl = state.talents[talentId] || 0;
                if (lvl <= 0) return;

                const config = this.TALENTS_CONFIG[talentId];
                const stats = config.statsPerLevel;

                Object.keys(stats).forEach((statKey) => {
                    const val = stats[statKey];
                    if (typeof val === 'number') {
                        if (bonuses[statKey] !== undefined) {
                            bonuses[statKey] += val * lvl;
                        }
                    } else if (typeof val === 'boolean') {
                        bonuses[statKey] = val;
                    }
                });
            });

            state.talentBonuses = bonuses;

            if (player) {
                const baseHp = player.characterBaseHp || 100;
                player.maxHp = baseHp + bonuses.maxHpBonus;
                if (player.hp > player.maxHp) player.hp = player.maxHp;

                const baseShield = player.characterBaseShield || 50;
                player.maxShield = baseShield + bonuses.maxShieldBonus;

                player.armor = (player.characterBaseArmor || 0) + bonuses.baseArmor;

                const baseSpeed = player.characterBaseSpeed || 190;
                player.speed = baseSpeed + bonuses.moveSpeedBonus;

                player.critChance = 0.05 + bonuses.critRate;
                player.critMultiplier = 1.5 + bonuses.critDamage;

                // Giới hạn bán kính nam châm tối đa 450px
                player.pickupRadius = Math.min(450, 120 + bonuses.magnetRadiusBonus);
                player.hpRegenRate = bonuses.hpRegenPerSecond;
                player.doubleDropChance = bonuses.doubleGoldExpChance;
                player.cooldownReduction = Math.min(0.60, bonuses.cooldownReductionPercent / 100);
                player.armorPenetration = bonuses.armorPenetrationPercent;
                player.lifeSteal = bonuses.lifeStealPercent;
                player.heatCoolBonus = bonuses.heatCooldownRateBonus;
            }
        },

        applyEquippedTitleStats: function () {
            const state = window.Game.state;
            const player = window.Game.player;
            if (!state || !state.equippedTitle) return;

            const titleConfig = this.TITLES_CONFIG[state.equippedTitle];
            if (!titleConfig) return;

            state.activeTitleStats = titleConfig.stats || {};
            state.activeTitleAura = titleConfig.auraType || null;

            if (player && state.activeTitleStats.allStatsPercent) {
                const bonusRatio = 1 + (state.activeTitleStats.allStatsPercent / 100);
                player.maxHp = Math.round(player.maxHp * bonusRatio);
                player.maxShield = Math.round(player.maxShield * bonusRatio);
                player.speed = Math.round(player.speed * bonusRatio);
            }
        },

        renderTalentsTree: function () {
            const modalBody = document.querySelector('#talent-tree-modal .modal-body') || 
                              document.getElementById('talent-tree-container');
            if (!modalBody) return;

            const state = window.Game.state;
            const currentGold = state.gold || 0;
            const currentShards = state.timeShards || 0;

            let html = `
                <div class="talents-header-bar">
                    <div class="talents-currency-display">
                        <span class="currency-badge gold-badge">💰 ${currentGold.toLocaleString('vi-VN')} G</span>
                        <span class="currency-badge shard-badge">💎 ${currentShards.toLocaleString('vi-VN')} Mảnh</span>
                    </div>
                    <div class="talents-branch-tabs">
                        <button class="branch-tab-btn ${this.activeTab === 'berserk' ? 'active red-glow' : ''}" 
                                onclick="window.Game.TalentsAndTitles.switchBranchTab('berserk')">
                            ⚔️ Cuồng Chiến
                        </button>
                        <button class="branch-tab-btn ${this.activeTab === 'bulwark' ? 'active blue-glow' : ''}" 
                                onclick="window.Game.TalentsAndTitles.switchBranchTab('bulwark')">
                            🛡️ Pháo Đài Thời Không
                        </button>
                        <button class="branch-tab-btn ${this.activeTab === 'utility' ? 'active green-glow' : ''}" 
                                onclick="window.Game.TalentsAndTitles.switchBranchTab('utility')">
                            🧲 Thần Tốc Thu Hoạch
                        </button>
                    </div>
                    <button class="btn-cyber-outline btn-reset-talents" onclick="window.Game.TalentsAndTitles.resetAllTalents()">
                        ♻️ Tẩy Điểm (100% Hoàn Lại)
                    </button>
                </div>
                <div class="talents-nodes-grid branch-${this.activeTab}">
            `;

            const talentsInBranch = Object.values(this.TALENTS_CONFIG).filter(
                (item) => item.branch === this.activeTab
            );
            talentsInBranch.sort((a, b) => a.tier - b.tier);

            talentsInBranch.forEach((talent) => {
                const currentLvl = state.talents[talent.id] || 0;
                const isMaxed = currentLvl >= talent.maxLevel;
                const check = this.canUpgradeTalent(talent.id);
                const cost = this.getTalentCost(talent.id);

                let statusClass = 'locked';
                if (isMaxed) {
                    statusClass = 'maxed';
                } else if (check.canUpgrade) {
                    statusClass = 'available';
                }

                let reqHtml = '';
                if (talent.requires) {
                    const parentConfig = this.TALENTS_CONFIG[talent.requires];
                    const parentLvl = state.talents[talent.requires] || 0;
                    const isMet = parentLvl >= (talent.reqLevel || 1);
                    reqHtml = `
                        <div class="talent-requirement ${isMet ? 'met' : 'unmet'}">
                            ${isMet ? '✔' : '🔒'} Cần ${parentConfig.name} (Lv.${talent.reqLevel})
                        </div>
                    `;
                }

                html += `
                    <div class="talent-card ${statusClass} tier-${talent.tier}">
                        <div class="talent-card-header">
                            <span class="talent-icon">${talent.icon}</span>
                            <div class="talent-title-wrap">
                                <h4 class="talent-name">${talent.name}</h4>
                                <span class="talent-tier-badge">Bậc ${talent.tier}</span>
                            </div>
                            <div class="talent-level-badge ${isMaxed ? 'level-maxed' : ''}">
                                ${currentLvl} / ${talent.maxLevel}
                            </div>
                        </div>

                        <p class="talent-desc">${talent.description}</p>
                        ${reqHtml}

                        <div class="talent-card-footer">
                            ${isMaxed ? `
                                <div class="talent-status-maxed">✨ ĐÃ ĐẠT TỐI ĐA</div>
                            ` : `
                                <div class="talent-cost-display">
                                    <span class="cost-gold ${currentGold < cost.gold ? 'cost-short' : ''}">
                                        💰 ${cost.gold.toLocaleString('vi-VN')}
                                    </span>
                                    ${cost.shards > 0 ? `
                                        <span class="cost-shard ${currentShards < cost.shards ? 'cost-short' : ''}">
                                            💎 ${cost.shards}
                                        </span>
                                    ` : ''}
                                </div>
                                <button class="btn-upgrade-talent ${check.canUpgrade ? 'btn-can-upgrade' : 'btn-disabled'}" 
                                        ${!check.canUpgrade ? 'disabled' : ''}
                                        onclick="window.Game.TalentsAndTitles.upgradeTalent('${talent.id}')">
                                    Nâng Cấp
                                </button>
                            `}
                        </div>
                    </div>
                `;
            });

            html += `</div>`;
            modalBody.innerHTML = html;
        },

        switchBranchTab: function (branch) {
            this.activeTab = branch;
            this.renderTalentsTree();
        },

        openTalentsModal: function () {
            this.renderTalentsTree();
            const modal = document.getElementById('talent-tree-modal');
            if (modal) {
                modal.classList.add('active');
                modal.style.display = 'flex';
            }
        },

        closeTalentsModal: function () {
            const modal = document.getElementById('talent-tree-modal');
            if (modal) {
                modal.classList.remove('active');
                modal.style.display = 'none';
            }
        },

        // ====================================================================
        // V. HỆ THỐNG DANH HIỆU: KIỂM TRA MỞ KHÓA, TRANG BỊ & RENDER MODAL
        // ====================================================================
        checkTitleUnlocks: function () {
            const state = window.Game.state;
            if (!state || !state.achievementStats) return;

            if (!Array.isArray(state.unlockedTitles)) {
                state.unlockedTitles = ['title_swordmaster'];
            }

            const stats = state.achievementStats;
            let newlyUnlocked = [];

            Object.keys(this.TITLES_CONFIG).forEach((titleId) => {
                if (!state.unlockedTitles.includes(titleId)) {
                    const config = this.TITLES_CONFIG[titleId];
                    if (config && typeof config.checkUnlock === 'function') {
                        if (config.checkUnlock(stats)) {
                            state.unlockedTitles.push(titleId);
                            newlyUnlocked.push(config);
                        }
                    }
                }
            });

            if (newlyUnlocked.length > 0) {
                newlyUnlocked.forEach((title) => {
                    if (window.Game.Systems && typeof window.Game.Systems.showToastNotification === 'function') {
                        window.Game.Systems.showToastNotification(
                            `🏆 VINH DANH! Đã mở khóa Danh Hiệu Mới: [${title.name}]!`,
                            'legendary'
                        );
                    }
                    if (window.Game.Systems && typeof window.Game.Systems.playSound === 'function') {
                        window.Game.Systems.playSound('title_unlocked');
                    }
                });

                if (window.Game.Systems && typeof window.Game.Systems.saveGame === 'function') {
                    window.Game.Systems.saveGame();
                }

                this.renderTitlesModal();
            }
        },

        equipTitle: function (titleId) {
            const state = window.Game.state;
            if (!state || !state.unlockedTitles) return false;

            if (!state.unlockedTitles.includes(titleId)) {
                if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                    window.Game.Systems.showToastNotification('🔒 Danh hiệu này chưa được mở khóa!', 'warning');
                }
                return false;
            }

            state.equippedTitle = titleId;
            this.applyEquippedTitleStats();

            if (window.Game.Systems && typeof window.Game.Systems.saveGame === 'function') {
                window.Game.Systems.saveGame();
            }

            const config = this.TITLES_CONFIG[titleId];
            if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                window.Game.Systems.showToastNotification(
                    `🎖️ Đã trang bị Danh Hiệu: [${config.name}]!`,
                    'success'
                );
            }
            if (window.Game.Systems && typeof window.Game.Systems.playSound === 'function') {
                window.Game.Systems.playSound('equip_title');
            }

            this.renderTitlesModal();
            return true;
        },

        unequipTitle: function () {
            const state = window.Game.state;
            if (!state) return;

            state.equippedTitle = null;
            state.activeTitleStats = {};
            state.activeTitleAura = null;

            if (window.Game.Systems && typeof window.Game.Systems.saveGame === 'function') {
                window.Game.Systems.saveGame();
            }

            if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                window.Game.Systems.showToastNotification('Đã tháo Danh Hiệu.', 'info');
            }

            this.renderTitlesModal();
        },

        renderTitlesModal: function () {
            const modalBody = document.querySelector('#titles-modal .modal-body') || 
                              document.getElementById('titles-container');
            if (!modalBody) return;

            const state = window.Game.state;
            const equippedId = state.equippedTitle || null;
            const unlockedList = state.unlockedTitles || [];

            let html = `
                <div class="titles-header-summary">
                    <div class="titles-equipped-display">
                        <span class="label">Danh hiệu đang đeo:</span>
                        ${equippedId && this.TITLES_CONFIG[equippedId] ? `
                            <span class="current-title-badge" style="color: ${this.TITLES_CONFIG[equippedId].color}; text-shadow: 0 0 10px ${this.TITLES_CONFIG[equippedId].color};">
                                ${this.TITLES_CONFIG[equippedId].icon} ${this.TITLES_CONFIG[equippedId].name}
                            </span>
                            <button class="btn-unequip-title" onclick="window.Game.TalentsAndTitles.unequipTitle()">Tháo</button>
                        ` : `
                            <span class="no-title-badge">(Chưa trang bị danh hiệu nào)</span>
                        `}
                    </div>
                    <div class="titles-count-stat">
                        Đã sở hữu: <strong>${unlockedList.length} / ${Object.keys(this.TITLES_CONFIG).length}</strong>
                    </div>
                </div>
                <div class="titles-grid-container">
            `;

            Object.values(this.TITLES_CONFIG).forEach((title) => {
                const isUnlocked = unlockedList.includes(title.id);
                const isEquipped = (equippedId === title.id);

                let statsBuffText = [];
                if (title.stats.meleeDamagePercent) statsBuffText.push(`+${title.stats.meleeDamagePercent}% Cận chiến`);
                if (title.stats.swordWaveSpeedPercent) statsBuffText.push(`+${title.stats.swordWaveSpeedPercent}% Tốc độ kiếm khí`);
                if (title.stats.parryDamageBonusPercent) statsBuffText.push(`+${title.stats.parryDamageBonusPercent}% Đạn phản xạ`);
                if (title.stats.parryRageGain) statsBuffText.push(`+${title.stats.parryRageGain} Nộ khi Parry`);
                if (title.stats.lifeStealPercent) statsBuffText.push(`+${title.stats.lifeStealPercent}% Hút máu`);
                if (title.stats.scytheRadiusPercent) statsBuffText.push(`+${title.stats.scytheRadiusPercent}% Phạm vi Lưỡi Hái`);
                if (title.stats.moveSpeedPercent) statsBuffText.push(`+${title.stats.moveSpeedPercent}% Tốc chạy`);
                if (title.stats.perfectDodgeRageGain) statsBuffText.push(`+${title.stats.perfectDodgeRageGain} Nộ khi né chuẩn`);
                if (title.stats.maxShieldPercent) statsBuffText.push(`+${title.stats.maxShieldPercent}% Khiên tối đa`);
                if (title.stats.reflectLightningDamage) statsBuffText.push(`Phản sét ${title.stats.reflectLightningDamage} DMG`);
                if (title.stats.allStatsPercent) statsBuffText.push(`+${title.stats.allStatsPercent}% Toàn bộ chỉ số`);
                if (title.stats.timeFreezeDurationSec) statsBuffText.push(`+${title.stats.timeFreezeDurationSec}s Đóng băng`);
                if (title.stats.rangedDamagePercent) statsBuffText.push(`+${title.stats.rangedDamagePercent}% Sát thương xa`);
                if (title.stats.laserPierceChance) statsBuffText.push(`+${Math.round(title.stats.laserPierceChance * 100)}% Xuyên thấu`);
                if (title.stats.cannonAoeRadiusPercent) statsBuffText.push(`+${title.stats.cannonAoeRadiusPercent}% Bán kính nổ`);
                if (title.stats.cannonBurnDamagePercent) statsBuffText.push(`+${title.stats.cannonBurnDamagePercent}% Thiêu đốt`);
                if (title.stats.goldDropMultiplier) statsBuffText.push(`+${Math.round((title.stats.goldDropMultiplier - 1) * 100)}% Vàng rơi`);
                if (title.stats.expDropMultiplier) statsBuffText.push(`+${Math.round((title.stats.expDropMultiplier - 1) * 100)}% EXP nhận`);
                if (title.stats.damageToBossesPercent) statsBuffText.push(`+${title.stats.damageToBossesPercent}% Sát thương Boss`);
                if (title.stats.abyssResistancePercent) statsBuffText.push(`+${title.stats.abyssResistancePercent}% Kháng Vực Thẳm`);
                if (title.stats.damageToMiniBossPercent) statsBuffText.push(`+${title.stats.damageToMiniBossPercent}% Sát thương Mini-Boss`);
                if (title.stats.miniBossLootChance) statsBuffText.push(`+${Math.round(title.stats.miniBossLootChance * 100)}% Rơi đồ Mini-Boss`);
                if (title.stats.evasionChance) statsBuffText.push(`+${Math.round(title.stats.evasionChance * 100)}% Tỉ lệ né tránh`);
                if (title.stats.attackSpeedPercent) statsBuffText.push(`+${title.stats.attackSpeedPercent}% Tốc đánh`);
                if (title.stats.critRate) statsBuffText.push(`+${Math.round(title.stats.critRate * 100)}% Tỉ lệ Crit`);
                if (title.stats.critDamage) statsBuffText.push(`+${Math.round(title.stats.critDamage * 100)}% Sát thương Crit`);
                if (title.stats.petAttackCooldownDiscountPercent) statsBuffText.push(`-${title.stats.petAttackCooldownDiscountPercent}% Hồi chiêu Pet`);
                if (title.stats.petShieldBoostPercent) statsBuffText.push(`+${title.stats.petShieldBoostPercent}% Khiên Pet`);
                if (title.stats.quantumRewindHealBonusPercent) statsBuffText.push(`+${title.stats.quantumRewindHealBonusPercent}% Hồi máu tua lại`);
                if (title.stats.cooldownReductionPercent) statsBuffText.push(`-${title.stats.cooldownReductionPercent}% Hồi chiêu`);

                html += `
                    <div class="title-badge-card ${isUnlocked ? 'unlocked' : 'locked'} ${isEquipped ? 'equipped-border' : ''}">
                        <div class="title-card-top">
                            <span class="title-rarity-pill rarity-${title.rarity.toLowerCase()}">${title.rarity}</span>
                            <span class="title-card-icon">${title.icon}</span>
                        </div>
                        <h4 class="title-card-name" style="color: ${isUnlocked ? title.color : '#888'};">
                            ${title.name}
                        </h4>
                        <div class="title-card-buffs">
                            ${statsBuffText.map(b => `<span class="buff-chip">⭐ ${b}</span>`).join('')}
                        </div>
                        <div class="title-card-requirement">
                            <span class="req-title">Điều kiện:</span> ${title.reqDescription}
                        </div>
                        <div class="title-card-action">
                            ${isEquipped ? `
                                <button class="btn-title-action btn-is-equipped" disabled>Đang Trang Bị</button>
                            ` : isUnlocked ? `
                                <button class="btn-title-action btn-equip" onclick="window.Game.TalentsAndTitles.equipTitle('${title.id}')">
                                    Trang Bị
                                </button>
                            ` : `
                                <button class="btn-title-action btn-locked" disabled>🔒 Chưa Đạt</button>
                            `}
                        </div>
                    </div>
                `;
            });

            html += `</div>`;
            modalBody.innerHTML = html;
        },

        openTitlesModal: function () {
            this.checkTitleUnlocks();
            this.renderTitlesModal();
            const modal = document.getElementById('titles-modal');
            if (modal) {
                modal.classList.add('active');
                modal.style.display = 'flex';
            }
        },

        closeTitlesModal: function () {
            const modal = document.getElementById('titles-modal');
            if (modal) {
                modal.classList.remove('active');
                modal.style.display = 'none';
            }
        },

        // ====================================================================
        // VI. HIỆU ỨNG HÀO QUANG THỰC CHIẾN (CANVAS AURA VFX - 120HZ OPTIMIZED)
        // ====================================================================
        renderPlayerTitleAura: function (ctx, player, camera) {
            const state = window.Game.state;
            if (!state || !state.equippedTitle || !player) return;

            const titleConfig = this.TITLES_CONFIG[state.equippedTitle];
            if (!titleConfig || !titleConfig.auraType) return;

            const px = ((player.x - (camera ? camera.x : 0)) | 0);
            const py = ((player.y - (camera ? camera.y : 0)) | 0);
            const time = performance.now() * 0.003;
            const isUltra = !!(window.Game.ultraPerformanceMode || (state && state.ultraPerformanceMode));

            ctx.save();

            switch (titleConfig.auraType) {
                case 'cyan_blades': { // Bậc Thầy Kiếm Khí: 3 lưỡi kiếm khí lục lam xoay quanh
                    const bladeCount = 3;
                    const orbitRadius = 38;
                    for (let i = 0; i < bladeCount; i++) {
                        const angle = time * 2.2 + (i * (Math.PI * 2 / bladeCount));
                        const bx = (px + Math.cos(angle) * orbitRadius) | 0;
                        const by = (py + Math.sin(angle) * orbitRadius) | 0;

                        ctx.save();
                        ctx.translate(bx, by);
                        ctx.rotate(angle + Math.PI / 2);
                        ctx.strokeStyle = '#00e5ff';
                        ctx.lineWidth = 2.5;
                        if (!isUltra) {
                            ctx.shadowColor = '#00e5ff';
                            ctx.shadowBlur = 8;
                        }
                        ctx.beginPath();
                        ctx.moveTo(0, -9);
                        ctx.lineTo(3, 7);
                        ctx.lineTo(-3, 7);
                        ctx.closePath();
                        ctx.stroke();
                        ctx.restore();
                    }
                    break;
                }

                case 'golden_sparks': { // Kẻ Phản Đòn Siêu Việt: Vòng tròn bảo hộ vàng kim phát tia sét
                    const r = 34 + Math.sin(time * 6) * 3;
                    ctx.strokeStyle = 'rgba(255, 234, 0, 0.7)';
                    ctx.lineWidth = 2;
                    ctx.setLineDash([8, 6]);
                    ctx.lineDashOffset = -time * 25;
                    ctx.beginPath();
                    ctx.arc(px, py, r, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    const sparkAngle = (time * 8) % (Math.PI * 2);
                    const sx = px + Math.cos(sparkAngle) * (r + 4);
                    const sy = py + Math.sin(sparkAngle) * (r + 4);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect((sx - 2) | 0, (sy - 2) | 0, 4, 4);
                    break;
                }

                case 'crimson_mist': { // Huyết Nguyệt Tử Thần: Sương mù huyết sắc & lưỡi liềm đỏ
                    const pulse = (Math.sin(time * 3.5) + 1) * 0.5;
                    const grad = ctx.createRadialGradient(px, py, 15, px, py, 42);
                    grad.addColorStop(0, 'rgba(255, 23, 68, 0)');
                    grad.addColorStop(0.7, `rgba(255, 23, 68, ${0.15 + pulse * 0.15})`);
                    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(px, py, 42, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = 'rgba(255, 23, 68, 0.6)';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.arc(px, py, 36, time * 2, time * 2 + Math.PI * 0.75);
                    ctx.stroke();
                    break;
                }

                case 'wind_afterimages': { // Bóng Ma Tốc Độ: Luồng gió lục bảo vần vũ
                    for (let j = 0; j < 4; j++) {
                        const a = time * 4 + j * (Math.PI / 2);
                        const dist = 28 + Math.cos(time * 3 + j) * 8;
                        const wx = (px + Math.cos(a) * dist) | 0;
                        const wy = (py + Math.sin(a) * (dist * 0.65)) | 0;
                        ctx.fillStyle = 'rgba(118, 255, 3, 0.45)';
                        ctx.beginPath();
                        ctx.arc(wx, wy, 3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    break;
                }

                case 'electric_shield': { // Pháo Đài Bất Hoại: Lồng khiên lục giác điện tử
                    const sides = 6;
                    const hexR = 36;
                    ctx.strokeStyle = 'rgba(41, 121, 255, 0.75)';
                    ctx.lineWidth = 2.2;
                    if (!isUltra) {
                        ctx.shadowColor = '#2979ff';
                        ctx.shadowBlur = 10;
                    }
                    ctx.beginPath();
                    for (let s = 0; s < sides; s++) {
                        const ang = (s * (Math.PI * 2 / sides)) + (time * 0.5);
                        const hx = (px + Math.cos(ang) * hexR) | 0;
                        const hy = (py + Math.sin(ang) * hexR) | 0;
                        if (s === 0) ctx.moveTo(hx, hy);
                        else ctx.lineTo(hx, hy);
                    }
                    ctx.closePath();
                    ctx.stroke();
                    break;
                }

                case 'quantum_halo': { // Chúa Tể Thời Không: Vòng Halo lượng tử cực đại 2 tầng
                    const haloR1 = 44;
                    const haloR2 = 30;

                    ctx.strokeStyle = 'rgba(213, 0, 249, 0.85)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(px, py, haloR1, time * 1.5, time * 1.5 + Math.PI * 1.3);
                    ctx.stroke();

                    ctx.strokeStyle = 'rgba(0, 229, 255, 0.85)';
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.arc(px, py, haloR2, -time * 2, -time * 2 + Math.PI * 1.3);
                    ctx.stroke();

                    const qx = (px + Math.cos(time * 3) * haloR1) | 0;
                    const qy = (py + Math.sin(time * 3) * haloR1) | 0;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(qx - 2, qy - 2, 4, 4);
                    break;
                }

                case 'laser_crosshair': { // Xạ Thủ Lượng Tử: Tâm nhắm laser xoay quanh chân
                    ctx.strokeStyle = 'rgba(0, 230, 118, 0.6)';
                    ctx.lineWidth = 1.5;
                    const cr = 32;
                    ctx.beginPath();
                    ctx.arc(px, py, cr, 0, Math.PI * 2);
                    ctx.stroke();

                    for (let k = 0; k < 4; k++) {
                        const kang = (k * Math.PI / 2) + (time * 0.8);
                        ctx.beginPath();
                        ctx.moveTo(px + Math.cos(kang) * (cr - 6), py + Math.sin(kang) * (cr - 6));
                        ctx.lineTo(px + Math.cos(kang) * (cr + 6), py + Math.sin(kang) * (cr + 6));
                        ctx.stroke();
                    }
                    break;
                }

                case 'ember_flames': { // Chuyên Gia Oanh Tạc: Tàn lửa cam bay lượn
                    for (let e = 0; e < 5; e++) {
                        const eAng = time * 3 + e * 1.25;
                        const eDist = 22 + (e * 4);
                        const ex = px + Math.cos(eAng) * eDist;
                        const ey = py - 10 + Math.sin(time * 4 + e) * 16;
                        ctx.fillStyle = (e % 2 === 0) ? '#ff9100' : '#ff3d00';
                        ctx.fillRect((ex | 0), (ey | 0), 3, 3);
                    }
                    break;
                }

                case 'gold_glitter': { // Đại Phú Hào Thời Gian: Tiền vàng & ánh kim lấp lánh
                    for (let g = 0; g < 4; g++) {
                        const gang = time * 2 + g * (Math.PI / 2);
                        const gx = (px + Math.cos(gang) * 35) | 0;
                        const gy = (py + Math.sin(gang) * 28) | 0;
                        ctx.fillStyle = '#ffd700';
                        ctx.beginPath();
                        ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    break;
                }

                case 'void_portal_swirl': { // Kẻ Chinh Phục Vực Thẳm: Vòng xoáy hư không
                    ctx.strokeStyle = 'rgba(224, 64, 251, 0.7)';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    for (let a = 0; a < Math.PI * 3; a += 0.3) {
                        const rad = 14 + a * 5;
                        const vx = px + Math.cos(a + time * 3) * rad;
                        const vy = py + Math.sin(a + time * 3) * rad * 0.7;
                        if (a === 0) ctx.moveTo(vx, vy);
                        else ctx.lineTo(vx, vy);
                    }
                    ctx.stroke();
                    break;
                }

                case 'skull_sigil': { // Khắc Tinh Thủ Lĩnh: Huyết phù đầu lâu
                    ctx.fillStyle = 'rgba(255, 82, 82, 0.2)';
                    ctx.beginPath();
                    ctx.arc(px, py + 14, 26, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = '#ff5252';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    break;
                }

                case 'prismatic_feather': { // Tuyệt Đối Vô Thương: Hào quang bạch kim
                    const pR = 36 + Math.sin(time * 4) * 4;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(px, py, pR, 0, Math.PI * 2);
                    ctx.stroke();
                    break;
                }

                case 'berserk_flame_pillar': { // Cuồng Đế Diệt Thế: Cột lửa đỏ bốc cháy
                    for (let f = 0; f < 6; f++) {
                        const fx = px + ((Math.sin(time * 5 + f) * 20) | 0);
                        const fy = py + 10 - ((time * 40 + f * 12) % 45);
                        ctx.fillStyle = (f % 2 === 0) ? '#ff3d00' : '#ffea00';
                        ctx.beginPath();
                        ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    break;
                }

                case 'fairy_dust': { // Bậc Thầy Tinh Linh: Bụi tiên xanh ngọc rải rác
                    for (let d = 0; d < 5; d++) {
                        const dang = time * 2.5 + d * 1.3;
                        const dx = px + Math.cos(dang) * 32;
                        const dy = py + Math.sin(dang * 0.8) * 25;
                        ctx.fillStyle = 'rgba(24, 255, 255, 0.75)';
                        ctx.fillRect((dx | 0), (dy | 0), 3, 3);
                    }
                    break;
                }

                case 'quantum_singularity': { // Nghịch Lý Bất Hoại: Lỗ đen lượng tử nghịch đảo
                    ctx.strokeStyle = 'rgba(101, 31, 255, 0.9)';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(px, py, 38, -time * 4, -time * 4 + Math.PI * 1.5);
                    ctx.stroke();
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.arc(px, py, 24, time * 5, time * 5 + Math.PI);
                    ctx.stroke();
                    break;
                }

                default:
                    break;
            }

            ctx.restore();
        },

        // ====================================================================
        // VII. NHÁNH KỸ NĂNG NHÂN VẬT (CHARACTER SKILLS III.1 -> III.10)
        // ====================================================================
        hasSkill: function (skillId) {
            const state = window.Game.state;
            if (!state || !Array.isArray(state.unlockedSkills)) return false;
            return state.unlockedSkills.includes(skillId);
        },

        canUnlockSkill: function (skillId) {
            const config = this.SKILLS_CONFIG[skillId];
            if (!config) return { canUnlock: false, reason: 'Kỹ năng không tồn tại!' };

            const state = window.Game.state;
            if (this.hasSkill(skillId)) {
                return { canUnlock: false, reason: 'Kỹ năng này đã được mở khóa!' };
            }

            if (config.characterReq !== 'all') {
                const currentHero = state.selectedCharacterId || (window.Game.player && window.Game.player.characterId);
                if (currentHero && currentHero !== config.characterReq) {
                    return {
                        canUnlock: false,
                        reason: `Kỹ năng này chỉ dành riêng cho hệ phái [${config.characterReq}]!`
                    };
                }
            }

            const curGold = state.gold || 0;
            const curShards = state.timeShards || 0;

            if (curGold < config.goldCost) {
                return { canUnlock: false, reason: `Cần ${config.goldCost.toLocaleString('vi-VN')} Vàng!` };
            }
            if (curShards < config.shardsCost) {
                return { canUnlock: false, reason: `Cần ${config.shardsCost} Mảnh Thời Không 💎!` };
            }

            return { canUnlock: true, config: config };
        },

        unlockSkill: function (skillId) {
            const check = this.canUnlockSkill(skillId);
            if (!check.canUnlock) {
                if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                    window.Game.Systems.showToastNotification(`⚠️ ${check.reason}`, 'warning');
                }
                return false;
            }

            const config = check.config;
            const state = window.Game.state;

            state.gold -= config.goldCost;
            state.timeShards -= config.shardsCost;
            state.unlockedSkills.push(skillId);

            if (window.Game.player && config.effectKey) {
                window.Game.player[config.effectKey] = true;
            }

            if (window.Game.Systems && typeof window.Game.Systems.saveGame === 'function') {
                window.Game.Systems.saveGame();
            }

            if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                window.Game.Systems.showToastNotification(
                    `⚡ Đã giác ngộ Kỹ Năng: [${config.name}]!`,
                    'success'
                );
            }
            if (window.Game.Systems && typeof window.Game.Systems.playSound === 'function') {
                window.Game.Systems.playSound('skill_unlocked');
            }

            this.renderSkillsModal();
            return true;
        },

        renderSkillsModal: function () {
            const container = document.getElementById('character-skills-container') || 
                              document.querySelector('#skills-modal .modal-body');
            if (!container) return;

            let html = `
                <div class="skills-modal-header">
                    <h3>Cổ Thư Kỹ Năng Tuyệt Học (III.1 - III.10)</h3>
                    <p class="subtitle">Khai phá tiềm năng tối thượng của từng hệ phái Thời Không</p>
                </div>
                <div class="skills-grid-list">
            `;

            Object.values(this.SKILLS_CONFIG).forEach((sk) => {
                const isUnlocked = this.hasSkill(sk.id);
                const check = this.canUnlockSkill(sk.id);

                html += `
                    <div class="skill-item-row ${isUnlocked ? 'skill-learned' : 'skill-locked'}">
                        <div class="skill-slot-number">#${sk.slotIndex}</div>
                        <div class="skill-icon-badge">${sk.icon}</div>
                        <div class="skill-details">
                            <div class="skill-name-row">
                                <span class="skill-title">${sk.name}</span>
                                <span class="skill-class-badge">${sk.characterReq.toUpperCase()}</span>
                            </div>
                            <div class="skill-desc-text">${sk.description}</div>
                        </div>
                        <div class="skill-action-col">
                            ${isUnlocked ? `
                                <span class="skill-badge-active">✔ ĐÃ THÀNH THỤC</span>
                            ` : `
                                <div class="skill-cost-tags">
                                    <span class="cost-tag gold">💰 ${sk.goldCost.toLocaleString('vi-VN')}</span>
                                    <span class="cost-tag shard">💎 ${sk.shardsCost}</span>
                                </div>
                                <button class="btn-learn-skill ${check.canUnlock ? 'btn-can-learn' : 'btn-disabled'}"
                                        ${!check.canUnlock ? 'disabled' : ''}
                                        onclick="window.Game.TalentsAndTitles.unlockSkill('${sk.id}')">
                                    Học Kỹ Năng
                                </button>
                            `}
                        </div>
                    </div>
                `;
            });

            html += `</div>`;
            container.innerHTML = html;
        },

        // ====================================================================
        // VIII. TIẾN HÓA TINH LINH & LOOT COMPANION (PET EVOLUTION - V.1, V.2)
        // ====================================================================
        getPetCurrentConfig: function () {
            const state = window.Game.state;
            const stageIndex = ((state ? state.petEvolutionStage : 1) || 1) - 1;
            return this.PET_EVOLUTION_STAGES[stageIndex] || this.PET_EVOLUTION_STAGES[0];
        },

        canEvolvePet: function () {
            const state = window.Game.state;
            const curStage = (state && state.petEvolutionStage) ? state.petEvolutionStage : 1;
            if (curStage >= 3) {
                return { canEvolve: false, reason: 'Tinh Linh đã đạt Bậc 3 Tối Thượng (Apex)!' };
            }

            const nextConfig = this.PET_EVOLUTION_STAGES[curStage];
            const curGold = state.gold || 0;
            const curShards = state.timeShards || 0;

            if (curGold < nextConfig.goldCost) {
                return { canEvolve: false, reason: `Cần ${nextConfig.goldCost.toLocaleString('vi-VN')} Vàng!` };
            }
            if (curShards < nextConfig.shardsCost) {
                return { canEvolve: false, reason: `Cần ${nextConfig.shardsCost} Mảnh Thời Không 💎!` };
            }

            return { canEvolve: true, nextConfig: nextConfig };
        },

        evolvePet: function () {
            const check = this.canEvolvePet();
            if (!check.canEvolve) {
                if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                    window.Game.Systems.showToastNotification(`⚠️ ${check.reason}`, 'warning');
                }
                return false;
            }

            const state = window.Game.state;
            const nextConfig = check.nextConfig;

            state.gold -= nextConfig.goldCost;
            state.timeShards -= nextConfig.shardsCost;
            state.petEvolutionStage += 1;

            if (window.Game.Systems && typeof window.Game.Systems.saveGame === 'function') {
                window.Game.Systems.saveGame();
            }

            this.checkTitleUnlocks();

            if (window.Game.Systems && window.Game.Systems.showToastNotification) {
                window.Game.Systems.showToastNotification(
                    `✨ CHÚC MỪNG! Tinh Linh Thời Không đã tiến hóa lên [${nextConfig.name}]!`,
                    'legendary'
                );
            }
            if (window.Game.Systems && typeof window.Game.Systems.playSound === 'function') {
                window.Game.Systems.playSound('pet_evolve');
            }

            this.renderPetEvolutionUI();
            return true;
        },

        renderPetEvolutionUI: function () {
            const container = document.getElementById('pet-evolution-container') || 
                              document.querySelector('#shop-modal .pet-evolution-tab');
            if (!container) return;

            const state = window.Game.state;
            const curStage = state.petEvolutionStage || 1;
            const curConfig = this.getPetCurrentConfig();
            const check = this.canEvolvePet();

            let html = `
                <div class="pet-evolution-card stage-${curStage}">
                    <div class="pet-hero-banner">
                        <div class="pet-avatar-circle">
                            <span class="pet-big-icon">${curConfig.icon}</span>
                        </div>
                        <div class="pet-hero-info">
                            <span class="pet-stage-tag">BẬC ${curStage} / 3</span>
                            <h3 class="pet-hero-name">${curConfig.name}</h3>
                            <p class="pet-hero-desc">${curConfig.description}</p>
                        </div>
                    </div>

                    <div class="pet-features-matrix">
                        <div class="pet-feature-row">
                            <span class="feat-name">💚 Hồi máu chủ nhân:</span>
                            <span class="feat-val">+${curConfig.features.baseHeal} HP mỗi ${curConfig.features.healIntervalSec}s</span>
                        </div>
                        <div class="pet-feature-row">
                            <span class="feat-name">🛡️ Khiên Lượng Tử:</span>
                            <span class="feat-val">${curConfig.features.hasShieldProjection ? `Hấp thụ ${curConfig.features.shieldAmount} sát thương (Hồi ${curConfig.features.shieldCooldownSec}s)` : 'Chưa mở khóa (Bậc 2)'}</span>
                        </div>
                        <div class="pet-feature-row">
                            <span class="feat-name">🧲 Tinh Linh Nhặt Đồ Xa (Loot Companion):</span>
                            <span class="feat-val">${curConfig.features.lootCompanion ? `Tự động bay bán kính ${curConfig.features.lootDistance}px nhặt đồ` : 'Chưa mở khóa (Bậc 3 Apex)'}</span>
                        </div>
                    </div>

                    <div class="pet-upgrade-footer">
                        ${curStage >= 3 ? `
                            <div class="pet-max-level-alert">👑 TINH LINH ĐÃ ĐẠT BẬC TỐI THƯỢNG APEX</div>
                        ` : `
                            <div class="pet-next-cost">
                                <span>Tiến hóa lên Bậc ${curStage + 1}:</span>
                                <span class="cost-gold">💰 ${check.nextConfig.goldCost.toLocaleString('vi-VN')} G</span>
                                <span class="cost-shard">💎 ${check.nextConfig.shardsCost} Mảnh</span>
                            </div>
                            <button class="btn-cyber-primary btn-evolve-pet ${check.canEvolve ? 'ready' : 'disabled'}"
                                    ${!check.canEvolve ? 'disabled' : ''}
                                    onclick="window.Game.TalentsAndTitles.evolvePet()">
                                ⚡ TIẾN HÓA TINH LINH
                            </button>
                        `}
                    </div>
                </div>
            `;

            container.innerHTML = html;
        },

        // ====================================================================
        // IX. LOGIC BAY & HÀNH VI TINH LINH TRONG TRẬN ĐẤU (PET COMPANION AI)
        // ====================================================================
        petEntity: {
            x: 0,
            y: 0,
            targetX: 0,
            targetY: 0,
            vx: 0,
            vy: 0,
            healTimer: 0,
            shieldTimer: 0,
            isLooting: false,
            targetDrop: null,
            floatingAngle: 0
        },

        updatePetCompanion: function (dt) {
            const player = window.Game.player;
            if (!player || player.hp <= 0) return;

            const petConfig = this.getPetCurrentConfig();
            const pet = this.petEntity;

            if (pet.x === 0 && pet.y === 0) {
                pet.x = player.x - 30;
                pet.y = player.y - 30;
            }

            pet.floatingAngle += dt * 3;

            // 1. Logic hồi máu
            pet.healTimer += dt;
            if (pet.healTimer >= petConfig.features.healIntervalSec) {
                pet.healTimer = 0;
                if (player.hp < player.maxHp) {
                    player.hp = Math.min(player.maxHp, player.hp + petConfig.features.baseHeal);
                    if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                        window.Game.Combat.spawnFloatingText(
                            player.x, 
                            player.y - 20, 
                            `+${petConfig.features.baseHeal} HP`, 
                            '#00e676'
                        );
                    }
                }
            }

            // 2. Logic phóng khiên lượng tử (Bậc 2+)
            if (petConfig.features.hasShieldProjection) {
                pet.shieldTimer += dt;
                if (pet.shieldTimer >= petConfig.features.shieldCooldownSec) {
                    if ((player.shield || 0) < petConfig.features.shieldAmount) {
                        player.shield = petConfig.features.shieldAmount;
                        pet.shieldTimer = 0;
                        if (window.Game.Combat && typeof window.Game.Combat.spawnFloatingText === 'function') {
                            window.Game.Combat.spawnFloatingText(
                                player.x, 
                                player.y - 35, 
                                `🛡️ KHIÊN TINH LINH +${petConfig.features.shieldAmount}`, 
                                '#2979ff'
                            );
                        }
                    }
                }
            }

            // 3. Logic nhặt đồ xa (Loot Companion - Bậc 3 Apex bán kính 650px)
            let targetFound = false;

            if (petConfig.features.lootCompanion) {
                const drops = window.Game.state.activeDrops || 
                              (window.Game.world && window.Game.world.drops) || [];
                const maxLootDistSq = petConfig.features.lootDistance * petConfig.features.lootDistance;

                let closestDrop = null;
                let minDistSq = maxLootDistSq;

                for (let i = 0; i < drops.length; i++) {
                    const drop = drops[i];
                    if (!drop || drop.collected) continue;

                    const dx = drop.x - player.x;
                    const dy = drop.y - player.y;
                    const distToPlayerSq = dx * dx + dy * dy;

                    // Chỉ bay đi nhặt đồ ở ngoài tầm với bình thường của player
                    if (distToPlayerSq > 16900 && distToPlayerSq <= maxLootDistSq) {
                        const pdx = drop.x - pet.x;
                        const pdy = drop.y - pet.y;
                        const distToPetSq = pdx * pdx + pdy * pdy;

                        if (distToPetSq < minDistSq) {
                            minDistSq = distToPetSq;
                            closestDrop = drop;
                        }
                    }
                }

                if (closestDrop) {
                    targetFound = true;
                    pet.isLooting = true;
                    pet.targetDrop = closestDrop;

                    const flySpeed = petConfig.features.petFlySpeed || 420;
                    const angle = Math.atan2(closestDrop.y - pet.y, closestDrop.x - pet.x);
                    pet.x += Math.cos(angle) * flySpeed * dt;
                    pet.y += Math.sin(angle) * flySpeed * dt;

                    const collectDx = closestDrop.x - pet.x;
                    const collectDy = closestDrop.y - pet.y;
                    if (collectDx * collectDx + collectDy * collectDy < 625) { // < 25px
                        if (window.Game.Systems && typeof window.Game.Systems.collectDropItem === 'function') {
                            window.Game.Systems.collectDropItem(closestDrop);
                        } else {
                            closestDrop.collected = true;
                        }
                        pet.targetDrop = null;
                    }
                }
            }

            // Bay lơ lửng hộ tống cạnh player khi rảnh rỗi
            if (!targetFound) {
                pet.isLooting = false;
                pet.targetDrop = null;

                const hoverOffsetX = Math.cos(pet.floatingAngle) * 35 - 32;
                const hoverOffsetY = Math.sin(pet.floatingAngle) * 20 - 38;
                const idealX = player.x + hoverOffsetX;
                const idealY = player.y + hoverOffsetY;

                pet.x += (idealX - pet.x) * 6.5 * dt;
                pet.y += (idealY - pet.y) * 6.5 * dt;
            }
        },

        renderPetCompanion: function (ctx, camera) {
            const player = window.Game.player;
            if (!player || player.hp <= 0) return;

            const pet = this.petEntity;
            const petConfig = this.getPetCurrentConfig();

            const screenX = ((pet.x - (camera ? camera.x : 0)) | 0);
            const screenY = ((pet.y - (camera ? camera.y : 0)) | 0);
            const wingFlap = Math.sin(pet.floatingAngle * 4) * 8;

            ctx.save();

            // Vẽ tia dẫn hướng khi nhặt đồ xa
            if (pet.isLooting) {
                const playerScreenX = ((player.x - (camera ? camera.x : 0)) | 0);
                const playerScreenY = ((player.y - (camera ? camera.y : 0)) | 0);

                ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.moveTo(playerScreenX, playerScreenY - 20);
                ctx.lineTo(screenX, screenY);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Hào quang Tinh Linh
            const auraGrad = ctx.createRadialGradient(screenX, screenY, 3, screenX, screenY, 18);
            if (petConfig.stage === 1) {
                auraGrad.addColorStop(0, 'rgba(0, 230, 118, 0.8)');
                auraGrad.addColorStop(1, 'rgba(0, 230, 118, 0)');
            } else if (petConfig.stage === 2) {
                auraGrad.addColorStop(0, 'rgba(41, 121, 255, 0.85)');
                auraGrad.addColorStop(1, 'rgba(41, 121, 255, 0)');
            } else {
                auraGrad.addColorStop(0, 'rgba(213, 0, 249, 0.9)');
                auraGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
            }
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.arc(screenX, screenY, 18, 0, Math.PI * 2);
            ctx.fill();

            // Đôi cánh tinh linh
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.beginPath();
            ctx.ellipse(screenX - 7, screenY - 2, 7, Math.abs(wingFlap) + 2, Math.PI / 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.ellipse(screenX + 7, screenY - 2, 7, Math.abs(wingFlap) + 2, -Math.PI / 4, 0, Math.PI * 2);
            ctx.fill();

            // Thân thể tinh linh
            ctx.fillStyle = (petConfig.stage === 3) ? '#ffd700' : '#ffffff';
            ctx.beginPath();
            ctx.arc(screenX, screenY, 5, 0, Math.PI * 2);
            ctx.fill();

            // Vương miện nhỏ Bậc 3 Tối Thượng
            if (petConfig.stage === 3) {
                ctx.fillStyle = '#ffea00';
                ctx.beginPath();
                ctx.moveTo(screenX - 4, screenY - 6);
                ctx.lineTo(screenX - 2, screenY - 10);
                ctx.lineTo(screenX, screenY - 7);
                ctx.lineTo(screenX + 2, screenY - 10);
                ctx.lineTo(screenX + 4, screenY - 6);
                ctx.closePath();
                ctx.fill();
            }

            ctx.restore();
        }
    };

    // Gắn toàn bộ logic vào window.Game.TalentsAndTitles và alias window.Game.TalentsLogic
    Object.assign(window.Game.TalentsAndTitles, TalentsLogic);
    window.Game.TalentsLogic = TalentsLogic;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.Game.TalentsAndTitles.init();
        });
    } else {
        window.Game.TalentsAndTitles.init();
    }

})();