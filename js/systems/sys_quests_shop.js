/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/systems/sys_quests_shop.js - QUESTS, SHOP UI & SECRET GIFTCODES
 * ============================================================================
 */

Object.assign(GameSystems.prototype, {
    // ========================================================================
    // 1. HỆ THỐNG NHIỆM VỤ CHÍNH, NHIỆM VỤ PHỤ & SỰ KIỆN TIÊU DIỆT QUÁI
    // ========================================================================
    updateQuestProgress(questId, increment = 1) {
        const quest = this.quests.find(q => q.id === questId);
        if (!quest || quest.done) return;

        quest.cur = Math.min(quest.target, (quest.cur || 0) + increment);
        if (quest.cur >= quest.target) {
            quest.done = true;
            Game.state.gold += quest.reward;
            this.addExp(quest.expReward || 100);
            this.notify(`✅ Hoàn thành: ${quest.title}! (+${quest.reward}G, +${quest.expReward}EXP)`, '#4ade80');
            if (Game.Audio && typeof Game.Audio.playCoin === 'function') Game.Audio.playCoin();
        }

        this.renderQuestList();
        this.updateUI();
        this.saveGame();
    },

    checkAndGenerateSideQuest() {
        if (this.activeSideQuest && !this.activeSideQuest.done) return;

        const sidePool = [
            { id: 'sq_kill_10', title: 'Tiêu diệt 10 Quái bất kỳ', target: 10, cur: 0, reward: 400, expReward: 80, done: false },
            { id: 'sq_shift_3', title: 'Thực hiện 3 lần Dịch chuyển Thời gian', target: 3, cur: 0, reward: 350, expReward: 70, done: false },
            { id: 'sq_collect_gold', title: 'Thu thập 500 Vàng rơi trên chiến trường', target: 500, cur: 0, reward: 600, expReward: 120, done: false }
        ];

        const pick = sidePool[Math.floor(Math.random() * sidePool.length)];
        this.activeSideQuest = Object.assign({}, pick);
    },

    onEnemyKilled(type, isBoss, isElite, expEarned, isMiniBoss) {
        this.addExp(expEarned || 30);
        if (type === 'ancient' && Game.state.timeline === 'PAST') {
            this.updateQuestProgress(1, 1);
        }
        if (isBoss) {
            this.updateQuestProgress(3, 1);
        }
        if (isMiniBoss) {
            this.updateQuestProgress(4, 1);
        }
        if (Game.AbyssAndBounties && Game.AbyssAndBounties.abyssState.isActive) {
            Game.AbyssAndBounties.onEnemyKilledInAbyss({
                tier: isBoss ? 'overlord' : isMiniBoss ? 'miniboss' : isElite ? 'elite' : 'normal',
                era: Game.state.timeline
            });
        }
    },

    renderBounties() {
        if (!Game.AbyssAndBounties) return;
        const listEl = document.getElementById('daily-bounties-list');
        if (!listEl) return;
        const bounties = Game.AbyssAndBounties.dailyBountiesState.activeBounties || [];
        listEl.innerHTML = bounties.map(b => {
            const pct = Math.min(100, Math.floor((b.currentValue / b.targetValue) * 100));
            return `
                <div class="bounty-card" style="margin-bottom: 10px;">
                    <div style="font-size: 24px;">${b.icon}</div>
                    <div class="bounty-details">
                        <div class="bounty-name">${b.title}</div>
                        <div style="font-size: 11px; color: #94a3b8;">${b.description}</div>
                        <div class="bounty-progress-bar-bg" style="margin-top: 4px;">
                            <div class="bounty-progress-bar-fill" style="width: ${pct}%;"></div>
                        </div>
                    </div>
                    <div style="text-align: right; font-size: 11px;">
                        <div style="color: #ffd740; font-weight: bold;">+${b.reward.gold}G | +${b.reward.shards}💎</div>
                        ${b.isClaimed
                            ? `<button class="btn-action" disabled style="margin-top:4px; opacity:0.5;">Đã Nhận</button>`
                            : b.isCompleted
                            ? `<button class="btn-action" style="margin-top:4px; background:#10b981;" onclick="Game.AbyssAndBounties.claimBountyReward('${b.id}'); Game.Systems.renderBounties();">Nhận Thưởng</button>`
                            : `<span style="color:#38bdf8;">${b.currentValue}/${b.targetValue}</span>`
                        }
                    </div>
                </div>
            `;
        }).join('');
    },

    checkEmergencyGoldRelief() {
        const currentGold = Game.state.gold || 0;
        const now = Date.now();
        const lastRelief = Game.state.lastEmergencyReliefTimestamp || 0;

        if (currentGold < 30 && (now - lastRelief > 45000)) {
            Game.state.gold += 150;
            Game.state.lastEmergencyReliefTimestamp = now;
            this.notify('✨ VIỆN TRỢ THỜI KHÔNG: +150G Trợ cấp tân thủ!', '#4ade80');
            if (Game.Audio && typeof Game.Audio.playCoin === 'function') {
                Game.Audio.playCoin();
            }
            this.updateShopButtons();
            this.updateUI();
            this.saveGame();
        }
    },

    // ========================================================================
    // 2. HỆ THỐNG CỬA HÀNG (SHOP MODAL & TRẠNG THÁI NÚT MUA BÁN)
    // ========================================================================
    toggleShopModal(forceShow) {
        let modal = document.getElementById('shop-modal');
        if (!modal) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            this.updateShopButtons();
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    },

    toggleShop(force) {
        const modal = document.getElementById('shop-modal');
        if (!modal) return;
        const shouldShow = typeof force === 'boolean' ? force : modal.classList.contains('hidden');
        this.toggleShopModal(shouldShow);
        Game.state.isPaused = shouldShow;
    },

    updateShopButtons() {
        const state = Game.state;
        const currentGold = state.gold || 0;

        // 1. CẬP NHẬT 5 VŨ KHÍ
        Object.keys(this.weaponsConfig).forEach(wId => {
            const btnMain = document.getElementById(`btn-${wId}`) || document.getElementById(`btn-buy-${wId}`);
            const btnEnh = document.getElementById(`btn-enhance-${wId}`);
            const btnMulti = document.getElementById(`btn-enhance-multi-${wId}`);
            const lvlTag = document.getElementById(`w-lvl-${wId}`);
            const isOwned = state.ownedWeapons.includes(wId);
            const isEquipped = state.currentWeapon === wId;
            const curLevel = (state.weaponLevels && state.weaponLevels[wId]) || 0;

            if (lvlTag) lvlTag.textContent = `+${curLevel}`;

            if (btnMain) {
                if (isEquipped) {
                    btnMain.textContent = 'Đang Trang Bị';
                    btnMain.disabled = true;
                    btnMain.style.background = '#059669';
                } else if (isOwned) {
                    btnMain.textContent = 'Trang Bị';
                    btnMain.disabled = false;
                    btnMain.style.background = '#0284c7';
                } else {
                    const price = this.weaponsConfig[wId].price;
                    btnMain.textContent = `Mua (${price.toLocaleString()}G)`;
                    btnMain.disabled = currentGold < price;
                    btnMain.style.background = currentGold >= price ? '#d97706' : '#475569';
                }
            }

            if (btnEnh) {
                btnEnh.classList.toggle('hidden', !isOwned);
                const enhanceCost = Math.round(this.weaponsConfig[wId].baseEnhanceCost * Math.pow(1.35, curLevel));
                btnEnh.textContent = `Cường Hóa (+1) - ${enhanceCost.toLocaleString()}G`;
                btnEnh.disabled = currentGold < enhanceCost;
            }
            if (btnMulti) {
                btnMulti.classList.toggle('hidden', !isOwned);
            }
        });

        // 2. CẬP NHẬT 3 CHỈ SỐ NÂNG CẤP & BÌNH MÁU
        ['hp', 'speed', 'damage'].forEach(stat => {
            const lvlEl = document.getElementById(`upg-lvl-${stat}`);
            const btnEl = document.getElementById(`btn-upg-${stat}`);
            const curLvl = (state.upgradeLevels && state.upgradeLevels[stat]) || 0;
            const cost = Math.round(this.upgradesConfig[stat].baseCost * Math.pow(1.3, curLvl));
            if (lvlEl) lvlEl.textContent = `Cấp ${curLvl}`;
            if (btnEl) {
                btnEl.textContent = `Nâng cấp (${cost.toLocaleString()}G)`;
                btnEl.disabled = currentGold < cost;
            }
        });
        const btnHeal = document.getElementById('btn-upg-heal');
        if (btnHeal) {
            btnHeal.textContent = `Bình Máu (50G)`;
            btnHeal.disabled = currentGold < 50;
        }

        // 3. CẬP NHẬT CẢ 10 CỔ VẬT THEO ĐÚNG domId
        Object.values(this.relicsConfig).forEach(cfg => {
            const domId = cfg.domId || cfg.id.replace('relic_', '');
            const btnRelic = document.getElementById(`btn-relic-${domId}`) || document.getElementById(`btn-relic-${cfg.id}`);
            if (!btnRelic) return;

            const isEquipped = this.hasEquippedRelic(cfg.id);
            const isOwned = Array.isArray(state.ownedRelics) && state.ownedRelics.includes(cfg.id);

            if (isEquipped) {
                btnRelic.textContent = 'Đang Dùng (Tháo)';
                btnRelic.disabled = false;
                btnRelic.style.background = '#16a34a';
                btnRelic.style.color = '#ffffff';
                btnRelic.onclick = () => Game.Systems.unequipRelic(cfg.id);
            } else if (isOwned) {
                btnRelic.textContent = 'Trong Balo (Trang Bị)';
                btnRelic.disabled = false;
                btnRelic.style.background = '#2563eb';
                btnRelic.style.color = '#ffffff';
                btnRelic.onclick = () => Game.Systems.equipRelic(cfg.id);
            } else {
                btnRelic.textContent = `Mua (${cfg.price.toLocaleString()}G)`;
                btnRelic.disabled = currentGold < cfg.price;
                btnRelic.style.background = currentGold >= cfg.price ? '#d97706' : '#475569';
                btnRelic.style.color = '#ffffff';
                btnRelic.onclick = () => Game.Systems.buyRelic(cfg.id);
            }
        });

        // 4. CẬP NHẬT CẤP ĐỘ & NÚT CỦA 10 HIỆU ỨNG VŨ KHÍ
        Object.keys(this.weaponEffectsConfig).forEach(effId => {
            const cfg = this.weaponEffectsConfig[effId];
            const lvlEl = document.getElementById(`weff-lvl-${effId}`);
            const btnEl = document.getElementById(`btn-weff-${effId}`);
            const curLvl = (state.weaponEffectLevels && state.weaponEffectLevels[effId]) || 0;

            if (lvlEl) {
                lvlEl.textContent = `Cấp ${curLvl}/${cfg.maxLevel}`;
            }

            if (btnEl) {
                if (curLvl >= cfg.maxLevel) {
                    btnEl.textContent = 'TỐI ĐA (MAX)';
                    btnEl.disabled = true;
                    btnEl.style.background = '#64748b';
                } else {
                    const cost = Math.round(cfg.baseCost * Math.pow(1.5, curLvl));
                    btnEl.textContent = `Nâng cấp (${cost.toLocaleString()}G)`;
                    btnEl.disabled = currentGold < cost;
                    btnEl.style.background = currentGold >= cost ? '#9333ea' : '#475569';
                    btnEl.onclick = () => Game.Systems.upgradeWeaponEffect(effId);
                }
            }
        });

        // 5. CẬP NHẬT TINH LINH HỘ TRỢ & DRONE NHẶT ĐỒ
        const btnBuyPet = document.getElementById('btn-buy-pet');
        const btnEvolvePet = document.getElementById('btn-evolve-pet');
        const petStageText = document.getElementById('pet-evolution-stage');

        if (petStageText) {
            if (!state.hasPet) {
                petStageText.textContent = 'Chưa Chiêu Mộ';
                petStageText.style.color = '#94a3b8';
            } else {
                const petTitles = ['', 'Sơ Sinh', 'Trưởng Thành', 'Hộ Vệ', 'Thần Thú', 'Thần Thoại'];
                const lvl = state.petEvolutionLevel || 1;
                petStageText.textContent = `Bậc ${lvl} - ${petTitles[lvl] || 'Thần Thoại'}`;
                petStageText.style.color = '#10b981';
            }
        }

        if (btnBuyPet) {
            if (state.hasPet) {
                btnBuyPet.style.display = 'none';
            } else {
                btnBuyPet.style.display = 'inline-block';
                btnBuyPet.textContent = 'Chiêu Mộ Tinh Linh (1.500G)';
                btnBuyPet.disabled = currentGold < 1500;
            }
        }

        if (btnEvolvePet) {
            if (!state.hasPet) {
                btnEvolvePet.style.display = 'none';
            } else {
                btnEvolvePet.style.display = 'inline-block';
                const curLvl = state.petEvolutionLevel || 1;
                if (curLvl >= 5) {
                    btnEvolvePet.textContent = 'Đạt Bậc Tối Đa';
                    btnEvolvePet.disabled = true;
                } else {
                    const cost = Math.round(1200 * Math.pow(1.6, curLvl));
                    btnEvolvePet.textContent = `Tiến Hóa Bậc ${curLvl + 1} (${cost.toLocaleString()}G)`;
                    btnEvolvePet.disabled = currentGold < cost;
                }
            }
        }

        const btnLootDrone = document.getElementById('btn-buy-loot-drone');
        if (btnLootDrone) {
            if (state.lootCompanion || (state.hasPet && (state.petEvolutionLevel || 0) >= 3)) {
                btnLootDrone.textContent = 'Đã Kích Hoạt Drone';
                btnLootDrone.disabled = true;
                btnLootDrone.style.background = '#059669';
            } else {
                btnLootDrone.textContent = 'Drone Nhặt Đồ (Cần Tinh Linh Bậc 3)';
                btnLootDrone.disabled = false;
            }
        }
    },

    // ========================================================================
    // 3. HỆ THỐNG GIFTCODE BÍ MẬT
    // ========================================================================
    setupSecretGiftcodeTrigger() {
        const goldDisplay = document.getElementById('hud-gold') || document.getElementById('stat-gold');
        if (!goldDisplay) return;

        goldDisplay.style.cursor = 'pointer';
        goldDisplay.title = 'Chạm liên tục 5 lần để mở ô nhập Giftcode Bí Mật!';
        goldDisplay.onclick = () => {
            const now = Date.now();
            this.goldClickTimestamps.push(now);
            this.goldClickTimestamps = this.goldClickTimestamps.filter(t => now - t < 2500);

            if (this.goldClickTimestamps.length >= 5) {
                this.goldClickTimestamps = [];
                this.toggleGiftcodeModal(true);
            }
        };
    },

    toggleGiftcodeModal(forceShow) {
        let modal = document.getElementById('giftcode-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'giftcode-modal';
            modal.className = 'modal-backdrop hidden';
            modal.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                background: rgba(8, 10, 20, 0.90); backdrop-filter: blur(8px);
                z-index: 99999; display: none; justify-content: center; align-items: center;
                font-family: 'Segoe UI', Tahoma, sans-serif;
            `;
            modal.innerHTML = `
                <div style="background: rgba(18, 24, 38, 0.96); border: 1px solid rgba(255, 215, 64, 0.4); border-radius: 12px; padding: 22px; width: 340px; box-shadow: 0 10px 35px rgba(0,0,0,0.8); text-align: center;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 12px;">
                        <h3 style="color: #ffd740; margin: 0; font-size: 16px;">🎁 KÍCH HOẠT GIFTCODE THỜI KHÔNG</h3>
                        <button type="button" onclick="Game.Systems.toggleGiftcodeModal(false)" style="background:transparent; border:none; color:#94a3b8; font-size:18px; cursor:pointer;">✕</button>
                    </div>
                    <p style="color: #94a3b8; font-size: 12px; margin-bottom: 14px;">Nhập mã tri ân để nhận ngay Vàng, Mảnh Thời Không và Trang Bị Thần Khí!</p>
                    <input type="text" id="giftcode-input" placeholder="Nhập mã quà tặng..." style="width: 100%; box-sizing: border-box; padding: 10px; background: rgba(0,0,0,0.6); border: 1px solid #475569; border-radius: 6px; color: #fff; font-weight: bold; text-align: center; font-size: 14px; text-transform: uppercase; margin-bottom: 14px;" />
                    <button type="button" onclick="Game.Systems.submitGiftcode()" style="width: 100%; padding: 10px; background: linear-gradient(135deg, #f59e0b, #d97706); border: none; border-radius: 6px; color: #fff; font-weight: bold; cursor: pointer; font-size: 14px;">
                        XÁC NHẬN NHẬN QUÀ
                    </button>
                </div>
            `;
            document.body.appendChild(modal);

            const inp = document.getElementById('giftcode-input');
            if (inp) {
                inp.addEventListener('keydown', e => {
                    if (e.key === 'Enter') Game.Systems.submitGiftcode();
                });
            }
        }

        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            const inp = document.getElementById('giftcode-input');
            if (inp) {
                inp.value = '';
                setTimeout(() => inp.focus(), 100);
            }
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    },

    submitGiftcode(customCode) {
        const inputEl = document.getElementById('giftcode-input');
        const rawVal = typeof customCode === 'string' ? customCode.trim() : (inputEl ? inputEl.value.trim() : '');
        if (!rawVal) return false;

        const normalizedCode = rawVal.toUpperCase();
        if (!Array.isArray(Game.state.usedGiftcodes)) {
            Game.state.usedGiftcodes = [];
        }

        const normalizedHistory = Game.state.usedGiftcodes.map(c => String(c).toUpperCase());
        if (normalizedHistory.includes(normalizedCode)) {
            this.notify(`Mã "${normalizedCode}" đã được sử dụng trước đó!`, '#f87171');
            return false;
        }

        let isSuccess = false;
        let successMessage = '';

        switch (normalizedCode) {
            case 'UPDATE2026':
                Game.state.gold += 30000;
                Game.state.timeShards = (Game.state.timeShards || 0) + 35;
                this._grantRelicFree('relic_magnet');
                this._grantRelicFree('relic_greed');
                this._grantRelicFree('relic_aero_boots');
                this.recalculateMaxStats();
                successMessage = '🚀 UPDATE2026: +30k Vàng, +35💎 & Nhận 3 Cổ Vật Tốc Độ / Thu Hoạch!';
                isSuccess = true;
                break;

            case 'MELEEKING':
                Game.state.gold += 20000;
                if (!Game.state.ownedWeapons.includes('cyber_sword')) Game.state.ownedWeapons.push('cyber_sword');
                if (!Game.state.ownedWeapons.includes('void_scythe')) Game.state.ownedWeapons.push('void_scythe');
                Game.state.weaponLevels.cyber_sword = Math.max((Game.state.weaponLevels.cyber_sword || 0), 10);
                Game.state.weaponLevels.void_scythe = Math.max((Game.state.weaponLevels.void_scythe || 0), 10);
                Game.state.currentWeapon = 'void_scythe';
                this._grantRelicFree('relic_blood_claws');
                this.recalculateMaxStats();
                successMessage = '👑 MELEEKING: +20k Vàng, Kiếm Điện Tử +10, Lưỡi Hái +10 & Móng Vuốt Ma Cà Rồng!';
                isSuccess = true;
                break;

            case 'BAODEPZAI':
                Game.state.gold += 5000;
                Game.state.timeShards = (Game.state.timeShards || 0) + 5;
                successMessage = '🎁 BAODEPZAI: +5.000 Vàng & +5💎 Mảnh Thời Không!';
                isSuccess = true;
                break;

            case 'BAO28102010@@':
                Game.state.gold += 100000;
                Game.state.timeShards = (Game.state.timeShards || 0) + 150;
                this.unlockCharacter('shadow_assassin');
                this.unlockCharacter('iron_juggernaut');
                this.unlockTitle('🔥 Chiến Binh Tinh Anh Thời Không');
                successMessage = '🎁 VIP GIFT: +100.000 Vàng, +150💎 & Mở Khóa Tướng!';
                isSuccess = true;
                break;

            case 'SHADOW2026':
            case 'ASSASSINVIP':
                this.unlockCharacter('shadow_assassin');
                Game.state.gold += 12000;
                Game.state.timeShards = (Game.state.timeShards || 0) + 15;
                Game.state.bonusSpeed = (Game.state.bonusSpeed || 0) + 20;
                this._grantRelicFree('relic_haste_matrix');
                this.recalculateMaxStats();
                successMessage = '🗡️ Mở khóa Nữ Sát Thủ Bóng Đêm, +12k Vàng, +15💎 & Lõi Gia Tốc!';
                isSuccess = true;
                break;

            case 'JUGGERNAUT99':
            case 'TANKERPRO':
                this.unlockCharacter('iron_juggernaut');
                Game.state.gold += 15000;
                Game.state.timeShards = (Game.state.timeShards || 0) + 20;
                Game.state.bonusMaxShield = (Game.state.bonusMaxShield || 0) + 60;
                this._grantRelicFree('relic_last_stand');
                this._grantRelicFree('relic_regen_ring');
                this.recalculateMaxStats();
                successMessage = '🛡️ Mở khóa Hộ Vệ Tinh Vân, +15k Vàng, +20💎, Nhẫn Hồi Sinh & Dây Chuyền Bất Khuất!';
                isSuccess = true;
                break;

            case 'ADMIN2026':
                Game.state.gold += 10000;
                Game.state.timeShards = (Game.state.timeShards || 0) + 10;
                Game.state.bonusMaxShield = (Game.state.bonusMaxShield || 0) + 30;
                Game.state.bonusSpeed = (Game.state.bonusSpeed || 0) + 10;
                this._grantRelicFree('relic_sniper_scope');
                this.unlockTitle('🔥 Chiến Binh Sinh Tồn');
                this.recalculateMaxStats();
                successMessage = '🔥 ADMIN2026: +10k Vàng, +10💎 & Kính Hồng Ngoại Cảnh Báo!';
                isSuccess = true;
                break;

            case 'SIEUCAPVIP':
                Game.state.gold += 3500;
                Game.state.timeShards = (Game.state.timeShards || 0) + 30;
                Game.state.hasPet = true;
                Game.state.petEvolutionLevel = 2;
                this.unlockCharacter('shadow_assassin');
                this._grantRelicFree('relic_quantum_battery');
                this._grantRelicFree('relic_frost_heart');
                this.recalculateMaxStats();
                successMessage = '👑 SIEUCAPVIP: +3500 Vàng, Tinh Linh Bậc 2, Bộ Lưu Trữ 200 Nộ & Trái Tim Băng!';
                isSuccess = true;
                break;

            case 'THOIKHONG999':
                Game.state.gold += 9999;
                Game.state.timeShards = (Game.state.timeShards || 0) + 30;
                for (let i = 0; i < 3; i++) this.addExp(Game.state.maxExp || 100);
                Game.state.rage = Game.state.maxRage || 100;
                Game.state.secondChanceAvailable = true;
                successMessage = '⏳ THOIKHONG999: +9.999G, +30💎, Tăng 3 Cấp & Đầy Nộ!';
                isSuccess = true;
                break;

            case 'TANTHU2026':
                Game.state.gold += 8888;
                Game.state.timeShards = (Game.state.timeShards || 0) + 10;
                Game.state.bonusMaxShield = (Game.state.bonusMaxShield || 0) + 25;
                if (!Game.state.ownedWeapons.includes('cyber_sword')) {
                    Game.state.ownedWeapons.push('cyber_sword');
                }
                Game.state.weaponLevels.cyber_sword = Math.max(Game.state.weaponLevels.cyber_sword || 0, 5);
                Game.state.currentWeapon = 'cyber_sword';
                this.recalculateMaxStats();
                successMessage = '🗡️ TANTHU2026: +8.888G, +10💎 & Kiếm Điện Tử +5!';
                isSuccess = true;
                break;

            case 'SANBOSSMAX':
                Game.state.gold += 25000;
                Game.state.timeShards = (Game.state.timeShards || 0) + 25;
                Game.state.unlockedWaypoints = [true, true, true];
                this.unlockCharacter('iron_juggernaut');
                this._grantRelicFree('relic_frost_heart');
                this._grantRelicFree('relic_haste_matrix');
                this.recalculateMaxStats();
                successMessage = '⚔️ SANBOSSMAX: +25k Vàng, +25💎, Mở Toàn Bộ Trụ & 2 Cổ Vật Cao Cấp!';
                isSuccess = true;
                break;

            default:
                this.notify('Mã Giftcode không hợp lệ hoặc đã hết hạn!', '#ef4444');
                return false;
        }

        if (isSuccess) {
            if (!normalizedHistory.includes(normalizedCode)) {
                Game.state.usedGiftcodes.push(normalizedCode);
            }
            if (inputEl) inputEl.value = '';
            if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') {
                Game.Audio.playLevelUp();
            }
            this.notify(successMessage, '#fde047');
            this.toggleGiftcodeModal(false);
            if (typeof this.syncAdminInputs === 'function') {
                this.syncAdminInputs();
            }
            this.updateShopButtons();
            this.updateUI();
            this.saveGame();
            return true;
        }
        return false;
    }
});

// Đồng bộ lại các phương thức mới thêm vào prototype cho instance Game.Systems hiện tại
if (Game.Systems && !(Game.Systems instanceof GameSystems)) {
    Object.assign(Game.Systems, GameSystems.prototype);
}