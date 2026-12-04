/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/systems/sys_ui_modals.js - UI RENDERING, MODALS, DPS RECAP & TOASTS
 * ============================================================================
 */

// ============================================================================
// 1. GIAO DIỆN & MODAL BẢNG XẾP HẠNG CHIẾN LỰC (Game.Leaderboard UI)
// ============================================================================
Object.assign(Game.Leaderboard, {
    renderLeaderboardUI: function (list) {
        const tbody = document.getElementById('leaderboard-tbody');
        if (!tbody) return;

        if (!list || list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 12px;">Chưa có dữ liệu Chiến Lực.</td></tr>`;
            return;
        }

        tbody.innerHTML = list.map((item, idx) => {
            const rank = idx + 1;
            const rankBadge = rank === 1 ? '🥇 #1' : rank === 2 ? '🥈 #2' : rank === 3 ? '🥉 #3' : `#${rank}`;
            const rankColor = rank === 1 ? '#ffd740' : rank === 2 ? '#e2e8f0' : rank === 3 ? '#ea580c' : '#94a3b8';
            const isMe = Game.Auth.currentUser && Game.Auth.currentUser.uid === item.uid;

            return `
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.06); ${isMe ? 'background: rgba(56, 189, 248, 0.12);' : ''}">
                    <td style="padding: 8px 6px; font-weight: bold; color: ${rankColor}; text-align: center;">${rankBadge}</td>
                    <td style="padding: 8px 6px; font-weight: bold; color: ${isMe ? '#38bdf8' : '#ffffff'};">
                        ${item.username || 'Chiến Binh'} ${isMe ? '<span style="font-size:10px; color:#38bdf8;">(Bạn)</span>' : ''}
                    </td>
                    <td style="padding: 8px 6px; text-align: center; color: #fde047;">${item.level || 1}</td>
                    <td style="padding: 8px 6px; text-align: center; color: #a5b4fc;">${item.characterName || 'Chiến Binh'}</td>
                    <td style="padding: 8px 6px; text-align: right; font-weight: bold; color: #00e5ff;">
                        ${(item.combatPower || 0).toLocaleString()} ⚡
                    </td>
                </tr>
            `;
        }).join('');
    },

    toggleLeaderboardModal: function (forceShow) {
        let modal = document.getElementById('leaderboard-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'leaderboard-modal';
            modal.className = 'modal-backdrop hidden';
            modal.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                background: rgba(8, 10, 20, 0.90); backdrop-filter: blur(8px);
                z-index: 99998; display: none; justify-content: center; align-items: center;
                font-family: 'Segoe UI', Tahoma, sans-serif;
            `;
            modal.innerHTML = `
                <div style="background: rgba(18, 24, 38, 0.96); border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 12px; padding: 22px; width: 92%; max-width: 580px; box-shadow: 0 10px 30px rgba(0,0,0,0.8);">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;">
                        <h2 style="color: #ffd740; margin: 0; font-size: 18px; letter-spacing: 1px;">🏆 BẢNG XẾP HẠNG CHIẾN LỰC TOÀN SERVER</h2>
                        <button type="button" onclick="Game.Leaderboard.toggleLeaderboardModal(false)" style="background: transparent; border: none; color: #94a3b8; font-size: 20px; cursor: pointer;">✕</button>
                    </div>
                    <div style="max-height: 380px; overflow-y: auto;">
                        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
                            <thead>
                                <tr style="border-bottom: 1px solid rgba(255,255,255,0.2); color: #94a3b8; font-size: 11px;">
                                    <th style="padding: 6px; text-align: center;">Hạng</th>
                                    <th style="padding: 6px;">Chiến Binh</th>
                                    <th style="padding: 6px; text-align: center;">Cấp</th>
                                    <th style="padding: 6px; text-align: center;">Tướng</th>
                                    <th style="padding: 6px; text-align: right;">Chiến Lực</th>
                                </tr>
                            </thead>
                            <tbody id="leaderboard-tbody">
                                <tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 12px;">Đang nạp dữ liệu...</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            this.syncCombatPowerToLeaderboard();
            this.listenTopLeaderboard();
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
        }
    }
});

// ============================================================================
// 2. TOÀN BỘ HÀM RENDER UI/MODAL, BALO, DPS RECAP & TOAST TRÊN GameSystems
// ============================================================================
Object.assign(GameSystems.prototype, {
    // ------------------------------------------------------------------------
    // THÔNG BÁO TOAST NỔI TRÊN MÀN HÌNH
    // ------------------------------------------------------------------------
    notify(message, color = '#38bdf8') {
        let container = document.getElementById('notification-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notification-container';
            container.style.cssText = `
                position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
                z-index: 999999; display: flex; flex-direction: column; gap: 8px;
                pointer-events: none; align-items: center; font-family: 'Segoe UI', Tahoma, sans-serif;
            `;
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.style.cssText = `
            background: rgba(15, 23, 42, 0.94); border: 1px solid ${color};
            color: ${color}; padding: 8px 18px; border-radius: 20px; font-size: 13px;
            font-weight: bold; box-shadow: 0 4px 15px rgba(0,0,0,0.5); backdrop-filter: blur(4px);
            opacity: 0; transform: translateY(-12px); transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        `;
        toast.textContent = message;
        container.appendChild(toast);

        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0)';
        });

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-10px)';
            setTimeout(() => toast.remove(), 250);
        }, 2800);
    },

    // ------------------------------------------------------------------------
    // CẬP NHẬT HUY HIỆU KỶ NGUYÊN & GIAO DIỆN CHÍNH (HUD)
    // ------------------------------------------------------------------------
    updateTimelineBadge() {
        const badge = document.getElementById('timeline-badge') || document.getElementById('current-timeline-txt');
        if (!badge) return;

        const timeline = Game.state.timeline || 'PRESENT';
        const config = {
            PAST: { text: 'Quá Khứ (Cổ Đại)', color: '#10b981', bg: 'rgba(16, 185, 129, 0.2)' },
            PRESENT: { text: 'Hiện Tại (Thực Tại)', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.2)' },
            FUTURE: { text: 'Tương Lai (Cơ Giới)', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.2)' }
        };

        const currentCfg = config[timeline] || config.PRESENT;
        badge.textContent = currentCfg.text;
        badge.style.color = currentCfg.color;
        badge.style.backgroundColor = currentCfg.bg;
    },

    updateUI() {
        const player = Game.player;
        const state = Game.state;
        if (!player || !state) return;

        // Thanh Máu
        const hpBar = document.getElementById('hp-bar');
        const hpTxt = document.getElementById('hp-text');
        const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
        if (hpBar) hpBar.style.width = hpPct + '%';
        if (hpTxt) hpTxt.textContent = `HP: ${Math.ceil(player.hp)} / ${Math.round(player.maxHp)}`;

        // Thanh Khiên
        const shieldBar = document.getElementById('shield-bar');
        const shieldTxt = document.getElementById('shield-text');
        const shieldPct = Math.max(0, Math.min(100, (player.shield / Math.max(1, player.maxShield)) * 100));
        if (shieldBar) shieldBar.style.width = shieldPct + '%';
        if (shieldTxt) shieldTxt.textContent = `KHIÊN: ${Math.ceil(player.shield)} / ${Math.round(player.maxShield)}`;

        // Thanh Nộ
        const rageBar = document.getElementById('rage-bar');
        const rageTxt = document.getElementById('rage-text');
        const maxRage = state.maxRage || 100;
        const ragePct = Math.max(0, Math.min(100, ((state.rage || 0) / maxRage) * 100));
        if (rageBar) rageBar.style.width = ragePct + '%';
        if (rageTxt) rageTxt.textContent = `NỘ THỜI KHÔNG: ${Math.floor(state.rage || 0)}%`;

        // Thanh EXP
        const expBar = document.getElementById('exp-bar');
        const expTxt = document.getElementById('exp-text');
        const expPct = Math.max(0, Math.min(100, ((state.exp || 0) / Math.max(1, state.maxExp || 100)) * 100));
        if (expBar) expBar.style.width = expPct + '%';
        if (expTxt) expTxt.textContent = `EXP: ${Math.floor(state.exp || 0)} / ${state.maxExp || 100}`;

        // Chỉ số Vàng, Mảnh & Chiến Lực
        const goldEl = document.getElementById('gold-text') || document.getElementById('hud-gold') || document.getElementById('stat-gold');
        if (goldEl) goldEl.textContent = (state.gold || 0).toLocaleString();

        const shardEl = document.getElementById('shard-text') || document.getElementById('hud-shards') || document.getElementById('stat-shards');
        if (shardEl) shardEl.textContent = (state.timeShards || 0).toLocaleString();

        const cp = this.calculateCombatPower();
        const cpEl = document.getElementById('combat-power-text') || document.getElementById('hud-combat-power');
        const shopCpEl = document.getElementById('shop-combat-power');
        if (cpEl) cpEl.textContent = cp.toLocaleString();
        if (shopCpEl) shopCpEl.textContent = cp.toLocaleString();

        // Badges trong Drawer & HUD
        const lvlBadge = document.getElementById('level-badge');
        if (lvlBadge) lvlBadge.textContent = `Lv.${state.level || 1}`;

        const loopBadge = document.getElementById('loop-badge');
        if (loopBadge) loopBadge.textContent = `Chu Kỳ ${state.loopLevel || 1}`;

        const titleBadge = document.getElementById('title-badge') || document.getElementById('hud-title');
        if (titleBadge) titleBadge.textContent = `✨ ${state.currentTitle || 'Kẻ Du Hành Tân Thủ'}`;

        const wKey = state.currentWeapon || 'iron_sword';
        const wCfg = this.weaponsConfig[wKey] || this.weaponsConfig.iron_sword;
        const wLvl = (state.weaponLevels && state.weaponLevels[wKey]) || 0;
        const weaponBadge = document.getElementById('weapon-hud-badge');
        if (weaponBadge) weaponBadge.textContent = `${wCfg.icon} ${wCfg.name} +${wLvl}`;

        // Đánh dấu nút Kỷ Nguyên đang hoạt động
        const tl = state.timeline || 'PRESENT';
        document.querySelectorAll('.timeline-switcher .time-btn').forEach(btn => {
            btn.classList.remove('active');
            if (tl === 'PAST' && btn.classList.contains('btn-past')) btn.classList.add('active');
            if (tl === 'PRESENT' && btn.classList.contains('btn-present')) btn.classList.add('active');
            if (tl === 'FUTURE' && btn.classList.contains('btn-future')) btn.classList.add('active');
        });
    },

    // ------------------------------------------------------------------------
    // RENDER DANH SÁCH NHIỆM VỤ TRÊN HUD
    // ------------------------------------------------------------------------
    renderQuestList() {
        const container = document.getElementById('quest-list') || document.getElementById('hud-quest-container');
        if (!container) return;

        let html = '';
        this.quests.forEach(q => {
            const statusColor = q.done ? '#4ade80' : '#fde047';
            const statusText = q.done ? '✓ Xong' : `${q.cur}/${q.target}`;
            html += `
                <div style="font-size: 11px; margin-bottom: 6px; padding: 4px; background: rgba(0,0,0,0.3); border-radius: 4px; border-left: 3px solid ${q.done ? '#22c55e' : '#38bdf8'};">
                    <div style="color: #e2e8f0; font-weight: bold;">${q.title}</div>
                    <div style="display: flex; justify-content: space-between; color: #94a3b8; font-size: 10px; margin-top: 2px;">
                        <span>Thưởng: +${q.reward}G</span>
                        <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span>
                    </div>
                </div>
            `;
        });

        if (this.activeSideQuest) {
            const sq = this.activeSideQuest;
            html += `
                <div style="font-size: 11px; margin-top: 8px; padding: 4px; background: rgba(168, 85, 247, 0.15); border-radius: 4px; border-left: 3px solid #c084fc;">
                    <div style="color: #e9d5ff; font-weight: bold;">[Phụ] ${sq.title}</div>
                    <div style="display: flex; justify-content: space-between; color: #cbd5e1; font-size: 10px; margin-top: 2px;">
                        <span>Thưởng: +${sq.reward}G</span>
                        <span style="color: ${sq.done ? '#4ade80' : '#fde047'}; font-weight: bold;">${sq.done ? '✓ Xong' : `${sq.cur}/${sq.target}`}</span>
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
    },

    // ------------------------------------------------------------------------
    // MODAL & RENDER BALO QUẢN LÝ CỔ VẬT THỜI KHÔNG
    // ------------------------------------------------------------------------
    toggleBackpackModal(forceShow) {
        let modal = document.getElementById('backpack-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'backpack-modal';
            modal.className = 'modal-backdrop hidden';
            modal.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                background: rgba(8, 10, 20, 0.92); backdrop-filter: blur(8px);
                z-index: 99998; display: none; justify-content: center; align-items: center;
                font-family: 'Segoe UI', Tahoma, sans-serif;
            `;
            modal.innerHTML = `
                <div style="background: rgba(18, 24, 38, 0.98); border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 14px; padding: 22px; width: 92%; max-width: 620px; box-shadow: 0 10px 40px rgba(0,0,0,0.85); max-height: 90vh; display: flex; flex-direction: column;">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 10px; margin-bottom: 12px;">
                        <h2 style="color: #38bdf8; margin: 0; font-size: 18px; letter-spacing: 1px;">🎒 BALO QUẢN LÝ CỔ VẬT THỜI KHÔNG</h2>
                        <button type="button" onclick="Game.Systems.toggleBackpackModal(false)" style="background: transparent; border: none; color: #94a3b8; font-size: 22px; cursor: pointer; padding: 0 4px;">✕</button>
                    </div>
                    <div id="backpack-content-area" style="overflow-y: auto; flex: 1; padding-right: 4px;">
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            Game.state.isPaused = true;
            this.renderBackpackUI();
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            Game.state.isPaused = false;
        }
    },

    renderBackpackUI() {
        const area = document.getElementById('backpack-content-area');
        if (!area) return;

        const state = Game.state;
        if (!Array.isArray(state.ownedRelics)) state.ownedRelics = [];
        if (!Array.isArray(state.equippedRelics)) state.equippedRelics = [];

        // 1. Render 4 ô Cổ Vật đang trang bị
        let equippedHtml = '';
        for (let i = 0; i < 4; i++) {
            const relicKey = state.equippedRelics[i];
            if (relicKey && this.relicsConfig[relicKey]) {
                const rCfg = this.relicsConfig[relicKey];
                equippedHtml += `
                    <div style="flex: 1; min-width: 120px; background: rgba(16, 185, 129, 0.12); border: 1px solid #10b981; border-radius: 8px; padding: 10px; text-align: center; position: relative;">
                        <div style="font-size: 28px; margin-bottom: 4px;">${rCfg.icon}</div>
                        <div style="font-weight: bold; font-size: 12px; color: #4ade80; margin-bottom: 4px;">${rCfg.name}</div>
                        <div style="font-size: 10px; color: #cbd5e1; margin-bottom: 8px; line-height: 1.3;">${rCfg.desc}</div>
                        <button type="button" class="btn-action" style="background: #dc2626; color: #fff; font-size: 11px; padding: 4px 10px; border-radius: 4px; border: none; cursor: pointer; font-weight: bold;" onclick="Game.Systems.unequipRelic('${relicKey}')">
                            Tháo Ra Balo
                        </button>
                    </div>
                `;
            } else {
                equippedHtml += `
                    <div style="flex: 1; min-width: 120px; background: rgba(0,0,0,0.3); border: 1px dashed rgba(255,255,255,0.2); border-radius: 8px; padding: 12px; text-align: center; display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: 110px;">
                        <span style="font-size: 24px; opacity: 0.3; margin-bottom: 4px;">🛡️</span>
                        <span style="font-size: 11px; color: #64748b; font-weight: bold;">Ô Trống ${i + 1}/4</span>
                    </div>
                `;
            }
        }

        // 2. Render Kho Cổ Vật còn lại trong Balo
        const unequippedRelics = state.ownedRelics.filter(r => !state.equippedRelics.includes(r));
        let storageHtml = '';
        if (unequippedRelics.length === 0) {
            storageHtml = `<div style="text-align: center; color: #64748b; font-size: 12px; padding: 16px;">Kho Balo chưa có Cổ Vật dự bị nào (Mở Cửa Hàng để mua thêm).</div>`;
        } else {
            storageHtml = unequippedRelics.map(rKey => {
                const rCfg = this.relicsConfig[rKey];
                if (!rCfg) return '';
                const isFull = state.equippedRelics.length >= 4;
                const btnActionText = isFull ? 'Đổi Chỗ Ô 1' : 'Trang Bị Ngay';
                const btnActionBg = isFull ? '#d97706' : '#2563eb';

                return `
                    <div style="display: flex; align-items: center; justify-content: space-between; background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.08); border-radius: 8px; padding: 8px 12px; margin-bottom: 6px;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span style="font-size: 26px;">${rCfg.icon}</span>
                            <div>
                                <div style="font-weight: bold; color: #e2e8f0; font-size: 12px;">${rCfg.name}</div>
                                <div style="font-size: 11px; color: #94a3b8;">${rCfg.desc}</div>
                            </div>
                        </div>
                        <button type="button" class="btn-action" style="background: ${btnActionBg}; color: #fff; font-size: 11px; padding: 5px 12px; border-radius: 4px; border: none; cursor: pointer; font-weight: bold; white-space: nowrap;" onclick="Game.Systems.backpackEquipOrSwap('${rKey}')">
                            ${btnActionText}
                        </button>
                    </div>
                `;
            }).join('');
        }

        // 3. Hiển thị danh sách hiệu ứng Cổ Vật đang kích hoạt
        let activeBuffs = [];
        if (this.hasEquippedRelic('relic_magnet')) activeBuffs.push('🧲 Bán kính hút: 450px');
        if (this.hasEquippedRelic('relic_greed')) activeBuffs.push('💰 25% Nhân đôi Vàng & EXP');
        if (this.hasEquippedRelic('relic_aero_boots')) activeBuffs.push('🥾 +25% Tốc chạy & vệt lửa làm chậm');
        if (this.hasEquippedRelic('relic_regen_ring')) activeBuffs.push('💍 Hồi 2% HP/giây liên tục');
        if (this.hasEquippedRelic('relic_frost_heart')) activeBuffs.push('❄️ Đóng băng quái khi bị trọng thương');
        if (this.hasEquippedRelic('relic_last_stand')) activeBuffs.push('🛡️ Khiên Ảo 50% HP khi máu dưới 25%');
        if (this.hasEquippedRelic('relic_sniper_scope')) activeBuffs.push('🎯 Kính hồng ngoại & cảnh báo laser');
        if (this.hasEquippedRelic('relic_quantum_battery')) activeBuffs.push('🔋 Dung lượng Nộ: 200 điểm');
        if (this.hasEquippedRelic('relic_blood_claws')) activeBuffs.push('🩸 Hút 10% sát thương cận chiến');
        if (this.hasEquippedRelic('relic_haste_matrix')) activeBuffs.push('⚡ Giảm 20% Hồi chiêu kỹ năng');

        const buffsText = activeBuffs.length > 0
            ? activeBuffs.map(b => `<span style="display:inline-block; background:rgba(56,189,248,0.15); border:1px solid #38bdf8; border-radius:4px; padding:2px 8px; margin:2px 3px; font-size:11px; color:#bae6fd;">${b}</span>`).join('')
            : '<span style="color:#64748b; font-size:11px;">Chưa kích hoạt hiệu ứng Cổ Vật nào.</span>';

        area.innerHTML = `
            <div style="margin-bottom: 14px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span style="font-weight: bold; color: #4ade80; font-size: 13px;">🛡️ CỔ VẬT ĐANG TRANG BỊ (${state.equippedRelics.length}/4)</span>
                    <span style="font-size: 11px; color: #94a3b8;">Nhấn "Tháo Ra Balo" để cất</span>
                </div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                    ${equippedHtml}
                </div>
            </div>

            <div style="background: rgba(0,0,0,0.3); border-radius: 8px; padding: 10px; margin-bottom: 14px; border: 1px solid rgba(255,255,255,0.06);">
                <div style="font-weight: bold; color: #ffd740; font-size: 12px; margin-bottom: 6px;">⚡ TỔNG HỢP HIỆU ỨNG CỔ VẬT ĐANG KÍCH HOẠT:</div>
                <div style="line-height: 1.6;">
                    ${buffsText}
                </div>
            </div>

            <div>
                <div style="font-weight: bold; color: #38bdf8; font-size: 13px; margin-bottom: 8px;">📦 KHO DỰ BỊ TRONG BALO (${unequippedRelics.length})</div>
                <div>
                    ${storageHtml}
                </div>
            </div>
        `;
    },

    // ------------------------------------------------------------------------
    // CẦU NỐI RENDER CÁC MODAL PHỤ TRỢ (THIÊN PHÚ, DANH HIỆU, THÁP VÔ TẬN, BXH)
    // ------------------------------------------------------------------------
    renderTalents() {
        if (Game.TalentsAndTitles) Game.TalentsAndTitles.renderTalentsTree();
    },

    resetTalents() {
        if (Game.TalentsAndTitles) Game.TalentsAndTitles.resetAllTalents();
    },

    renderTitles() {
        if (Game.TalentsAndTitles) Game.TalentsAndTitles.renderTitlesModal();
    },

    renderAbyss() {
        const container = document.getElementById('abyss-container');
        const floorEl = document.getElementById('abyss-highest-floor');
        const maxFloor = Game.state.maxAbyssFloor || 1;
        if (floorEl) floorEl.textContent = `Tầng ${maxFloor}`;
        if (container) {
            container.innerHTML = `
                <div style="padding: 14px; background: rgba(168, 85, 247, 0.12); border: 1px solid #a855f7; border-radius: 12px; text-align: center;">
                    <h3 style="color: #e879f9; margin-bottom: 6px;">🗼 THÁP VÔ TẬN THỜI KHÔNG</h3>
                    <p style="font-size: 13px; color: #cbd5e1; margin-bottom: 10px;">
                        Tầng hiện tại chuẩn bị khiêu chiến: <strong style="color: #00f2fe;">Tầng ${maxFloor}</strong>
                    </p>
                    <p style="font-size: 12px; color: #94a3b8;">
                        • Mỗi 3 tầng nhận 1 Bùa Lợi Thời Không<br>
                        • Mỗi 5 tầng chạm trán Boss Phụ Kỷ Nguyên<br>
                        • Mỗi 10 tầng đối đầu Chúa Tể Thời Không
                    </p>
                </div>
            `;
        }
    },

    startAbyssRun() {
        Game.state.player = Game.player;
        if (Game.AbyssAndBounties) {
            Game.AbyssAndBounties.startAbyssRun(Game.state.maxAbyssFloor || 1);
            this.notify('🌀 Đã bước vào Tháp Vô Tận!', '#c084fc');
        }
    },

    fetchLeaderboard() {
        if (Game.Leaderboard) {
            Game.Leaderboard.syncCombatPowerToLeaderboard();
            Game.Leaderboard.listenTopLeaderboard();
        }
    },

    refreshLeaderboard() {
        this.fetchLeaderboard();
        this.notify('🔄 Đã làm mới Bảng Xếp Hạng!', '#38bdf8');
    },

    // ------------------------------------------------------------------------
    // BẢNG TỔNG KẾT DPS RECAP SAU TRẬN ĐẤU
    // ------------------------------------------------------------------------
    updateRecapData() {
        const recap = (Game.Combat && typeof Game.Combat.getCombatRecap === 'function')
            ? Game.Combat.getCombatRecap()
            : { totalDamage: 0, dps: 0, shieldAbsorbed: 0, bulletsDeflected: 0 };
        const elDmg = document.getElementById('recap-total-dmg');
        const elDps = document.getElementById('recap-dps');
        const elTaken = document.getElementById('recap-dmg-taken');
        const elDeflect = document.getElementById('recap-bullets-deflected');
        if (elDmg) elDmg.textContent = (recap.totalDamage || 0).toLocaleString();
        if (elDps) elDps.textContent = (recap.dps || 0).toLocaleString() + '/s';
        if (elTaken) elTaken.textContent = (recap.shieldAbsorbed || 0).toLocaleString();
        if (elDeflect) elDeflect.textContent = (recap.bulletsDeflected || 0).toLocaleString();
    }
});

// Đồng bộ lại các phương thức mới thêm vào prototype cho instance Game.Systems hiện tại
if (Game.Systems && !(Game.Systems instanceof GameSystems)) {
    Object.assign(Game.Systems, GameSystems.prototype);
}
// ============================================================================
// 3. KHÔI PHỤC ĐẦY ĐỦ CÁC HÀM ĐIỀU KHIỂN GIAO DIỆN (window.Game.UI)
// ============================================================================
window.Game = window.Game || {};
window.Game.UI = {
    // 1. Đóng/Mở Menu Thu Gọn (Nút 3 gạch ≡)
    toggleCompactDrawer(forceShow) {
        const drawer = document.getElementById('compact-info-drawer');
        if (!drawer) return;
        const isOpen = drawer.dataset.open === 'true';
        const shouldOpen = typeof forceShow === 'boolean' ? forceShow : !isOpen;

        drawer.dataset.open = shouldOpen ? 'true' : 'false';
        if (shouldOpen) {
            drawer.classList.add('open', 'active', 'show', 'expanded');
            drawer.classList.remove('hidden');
            drawer.style.display = 'block';
            drawer.style.opacity = '1';
            drawer.style.visibility = 'visible';
            drawer.style.pointerEvents = 'auto';
            drawer.style.transform = 'translateX(0)';
            const dot = document.querySelector('#btn-compact-menu .notify-dot');
            if (dot) dot.style.display = 'none';
            if (Game.Systems && Game.Systems.updateUI) Game.Systems.updateUI();
        } else {
            drawer.classList.remove('open', 'active', 'show', 'expanded');
            drawer.style.display = 'none';
        }
    },

    // 2. Modal Chọn Nhân Vật
    // 2. Modal Chọn Nhân Vật (Tự động render danh sách 3 chiến binh)
    toggleCharModal(forceShow) {
        const modal = document.getElementById('character-select-modal');
        if (!modal) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            if (Game.state) Game.state.isPaused = true;

            // Thử gọi các tên hàm gốc nếu có trong Game.Systems
            if (Game.Systems && typeof Game.Systems.renderCharacterSelect === 'function') {
                Game.Systems.renderCharacterSelect();
            } else if (Game.Systems && typeof Game.Systems.renderCharacterList === 'function') {
                Game.Systems.renderCharacterList();
            } else {
                this.renderDefaultCharacterList();
            }
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            if (Game.state) Game.state.isPaused = false;
        }
    },

    renderDefaultCharacterList() {
        const container = document.getElementById('character-list-container');
        if (!container) return;

        const cfgMap = (Game.Systems && Game.Systems.charactersConfig) || Game.charactersConfig || {
            time_traveler: {
                id: 'time_traveler',
                name: 'Kẻ Du Hành Thời Không',
                icon: '⏳',
                role: 'Cân Bằng / Điều Khiển Thời Gian',
                desc: 'Tua ngược thời gian hồi máu & làm chậm kẻ địch diện rộng.',
                price: 0
            },
            shadow_assassin: {
                id: 'shadow_assassin',
                name: 'Sát Thủ Bóng Đêm',
                icon: '🥷',
                role: 'Sát Thủ / Tốc Độ & Chí Mạng',
                desc: 'Tốc chạy cực cao, lướt tàng hình và bạo kích đánh lén x1.45 sát thương.',
                price: 500
            },
            iron_juggernaut: {
                id: 'iron_juggernaut',
                name: 'Chiến Giáp Hộ Vệ',
                icon: '🤖',
                role: 'Đấu Sĩ / Khiên Giáp & Chống Chịu',
                desc: 'Máu và Khiên năng lượng khổng lồ, miễn nhiễm khống chế khi bật khiên.',
                price: 800
            }
        };

        const state = Game.state || {};
        const currentId = state.currentCharacter || 'time_traveler';
        const unlocked = Array.isArray(state.unlockedCharacters) ? state.unlockedCharacters : ['time_traveler'];

        container.innerHTML = Object.keys(cfgMap).map(key => {
            const c = cfgMap[key];
            const id = c.id || key;
            const isSelected = currentId === id;
            const isUnlocked = unlocked.includes(id) || !c.price || c.price <= 0;

            let btnHtml = '';
            if (isSelected) {
                btnHtml = `<button type="button" disabled style="padding: 8px 14px; border-radius: 8px; border: 1px solid #10b981; background: rgba(16,185,129,0.2); color: #4ade80; font-weight: bold;">✓ Đang Xuất Chiến</button>`;
            } else if (isUnlocked) {
                btnHtml = `<button type="button" onclick="if(Game.Systems.selectCharacter) Game.Systems.selectCharacter('${id}'); else { Game.state.currentCharacter='${id}'; Game.UI.renderDefaultCharacterList(); }" style="padding: 8px 14px; border-radius: 8px; border: none; background: linear-gradient(135deg, #00f2fe, #4facfe); color: #050811; font-weight: bold; cursor: pointer;">Chọn Tướng</button>`;
            } else {
                btnHtml = `<button type="button" onclick="if(Game.Systems.buyCharacter) Game.Systems.buyCharacter('${id}'); else if(Game.Systems.selectCharacter) Game.Systems.selectCharacter('${id}');" style="padding: 8px 14px; border-radius: 8px; border: none; background: linear-gradient(135deg, #f6d365, #fda085); color: #050811; font-weight: bold; cursor: pointer;">Mở Khóa (${c.price}G)</button>`;
            }

            return `
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px; margin-bottom: 10px; background: rgba(255,255,255,0.05); border: 1px solid ${isSelected ? '#00f2fe' : 'rgba(255,255,255,0.1)'}; border-radius: 10px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span style="font-size: 32px;">${c.icon || '🦸'}</span>
                        <div>
                            <div style="font-weight: bold; font-size: 14px; color: #fff;">${c.name}</div>
                            <div style="font-size: 11px; color: #38bdf8; margin: 2px 0;">${c.role || ''}</div>
                            <div style="font-size: 12px; color: #94a3b8;">${c.desc || ''}</div>
                        </div>
                    </div>
                    <div style="flex-shrink: 0;">${btnHtml}</div>
                </div>
            `;
        }).join('');
    },

    // 3. Bảng Điều Khiển Admin
    toggleAdminPanel(forceShow) {
        const panel = document.getElementById('admin-panel');
        if (!panel) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : panel.classList.contains('hidden');
        if (shouldShow) {
            panel.classList.remove('hidden');
            panel.style.display = 'block';
            if (Game.Systems && Game.Systems.syncAdminInputs) Game.Systems.syncAdminInputs();
        } else {
            panel.classList.add('hidden');
            panel.style.display = 'none';
        }
    },

    // 4. Modal Bảng Bổ Trợ Thiên Phú
    toggleTalentModal(forceShow) {
        const modal = document.getElementById('talent-tree-modal');
        if (!modal) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            if (Game.state) Game.state.isPaused = true;
            if (Game.Systems && Game.Systems.renderTalents) Game.Systems.renderTalents();
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            if (Game.state) Game.state.isPaused = false;
        }
    },

    // 5. Modal Kho Danh Hiệu
    toggleTitlesModal(forceShow) {
        const modal = document.getElementById('titles-modal');
        if (!modal) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            if (Game.state) Game.state.isPaused = true;
            if (Game.Systems && Game.Systems.renderTitles) Game.Systems.renderTitles();
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            if (Game.state) Game.state.isPaused = false;
        }
    },

    // 6. Modal Leo Tháp Vực Thẳm Vô Tận
    toggleAbyssModal(forceShow) {
        const modal = document.getElementById('abyss-modal');
        if (!modal) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            if (Game.state) Game.state.isPaused = true;
            if (Game.Systems && Game.Systems.renderAbyss) Game.Systems.renderAbyss();
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            if (Game.state) Game.state.isPaused = false;
        }
    },

    // 7. Modal Bảng Xếp Hạng
    toggleLeaderboardModal(forceShow) {
        if (Game.Leaderboard && typeof Game.Leaderboard.toggleLeaderboardModal === 'function') {
            Game.Leaderboard.toggleLeaderboardModal(forceShow);
        }
    },

    // 8. Modal Nhiệm Vụ Tiền Thưởng Hằng Ngày
    toggleBountiesPanel(forceShow) {
        const modal = document.getElementById('daily-bounties-panel');
        if (!modal) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            if (Game.state) Game.state.isPaused = true;
            if (Game.AbyssAndBounties && Game.AbyssAndBounties.renderBountiesUI) {
                Game.AbyssAndBounties.renderBountiesUI();
            } else if (Game.Systems && Game.Systems.renderBounties) {
                Game.Systems.renderBounties();
            }
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            if (Game.state) Game.state.isPaused = false;
        }
    },

    // 9. Modal Thống Kê Sát Thương Cuối Trận (DPS Recap)
    toggleCombatRecapModal(forceShow) {
        const modal = document.getElementById('combat-recap-modal');
        if (!modal) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : modal.classList.contains('hidden');
        if (shouldShow) {
            modal.classList.remove('hidden');
            modal.style.display = 'flex';
            if (Game.state) Game.state.isPaused = true;
            if (Game.Systems && Game.Systems.updateRecapData) Game.Systems.updateRecapData();
        } else {
            modal.classList.add('hidden');
            modal.style.display = 'none';
            if (Game.state) Game.state.isPaused = false;
        }
    },

    // 10. Chuẩn hóa chữ hoa khi nhập Giftcode
    handleGiftcodeInput(inputEl) {
        if (!inputEl) return;
        const pos = inputEl.selectionStart;
        inputEl.value = inputEl.value.toUpperCase();
        if (typeof pos === 'number') inputEl.setSelectionRange(pos, pos);
    },

    // 11. Bật/Tắt chế độ 120Hz
    toggleUltraFps() {
        if (!Game.state) return;
        Game.state.ultraFps = !Game.state.ultraFps;
        const lbl = document.getElementById('lbl-ultra-performance');
        if (lbl) lbl.textContent = Game.state.ultraFps ? '120Hz: BẬT' : '120Hz: TẮT';
        if (Game.Systems && Game.Systems.notify) {
            Game.Systems.notify(Game.state.ultraFps ? '🚀 Đã bật chế độ 120Hz!' : 'Đã tắt chế độ 120Hz', '#38bdf8');
        }
    },

    // 12. Bật/Tắt Rung Haptic
    toggleHaptics() {
        if (!Game.state) return;
        Game.state.hapticsEnabled = Game.state.hapticsEnabled === false ? true : false;
        if (Game.Controls && Game.Controls.HapticEngine) {
            Game.Controls.HapticEngine.enabled = Game.state.hapticsEnabled;
        }
        const lbl = document.getElementById('lbl-haptic-status');
        if (lbl) lbl.textContent = Game.state.hapticsEnabled ? 'RUNG: BẬT' : 'RUNG: TẮT';
        if (Game.Systems && Game.Systems.notify) {
            Game.Systems.notify(Game.state.hapticsEnabled ? '📳 Đã bật rung phản hồi' : '🔕 Đã tắt rung phản hồi', '#38bdf8');
        }
    },

    // 13. Bật/Tắt Đồ họa mượt (Low Graphics)
    toggleLowGraphics() {
        if (!Game.state) return;
        Game.state.lowGraphics = !Game.state.lowGraphics;
        const lbl = document.getElementById('lbl-low-graphics');
        if (lbl) lbl.textContent = Game.state.lowGraphics ? 'MƯỢT: BẬT' : 'MƯỢT: TẮT';
        if (Game.Systems && Game.Systems.notify) {
            Game.Systems.notify(Game.state.lowGraphics ? '⚡ Đã bật chế độ Đồ họa mượt' : 'Đã tắt chế độ Đồ họa mượt', '#38bdf8');
        }
    }
};