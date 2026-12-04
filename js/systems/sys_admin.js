/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/systems/sys_admin.js - REMOTE SERVER ADMIN PANEL & ADMIN CONTROLS
 * ============================================================================
 */

// ============================================================================
// 1. HỆ THỐNG GIÁM SÁT MÁY CHỦ & ĐIỀU KHIỂN TÀI KHOẢN TỪ XA (Game.Cloud Admin)
// ============================================================================
Object.assign(Game.Cloud, {
    startAdminPresenceMonitoring: function () {
        if (!window.db || !Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;

        if (this._adminUsersRef && this._adminUsersHandler) {
            this._adminUsersRef.off('value', this._adminUsersHandler);
        }

        this._adminUsersRef = window.db.ref('users');
        this._adminUsersHandler = this._adminUsersRef.on('value', snap => {
            const data = snap.val() || {};
            this.renderAdminServerList(data);
        }, err => {
            console.error('[Admin Presence Error]', err);
        });

        this.renderAdminServerTab();
    },

    renderAdminServerList: function (users) {
        const tbody = document.getElementById('server-players-tbody');
        const countEl = document.getElementById('admin-online-count');
        const userKeys = Object.keys(users);

        let onlineCount = 0;
        userKeys.forEach(k => {
            if (users[k] && users[k].isOnline === true) {
                onlineCount++;
            }
        });

        if (countEl) countEl.textContent = onlineCount.toString();
        if (!tbody) return;

        if (userKeys.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: #94a3b8; padding: 12px;">Chưa có dữ liệu người chơi trên Firebase.</td></tr>`;
            return;
        }

        tbody.innerHTML = userKeys.map(k => {
            const u = users[k];
            const isOnline = !!u.isOnline;
            const isBanned = !!u.isBanned;
            const level = u.level || (u.saveData && u.saveData.level) || 1;
            const timeline = u.timeline || (u.saveData && u.saveData.timeline) || 'PRESENT';
            const timelineText = timeline === 'PAST' ? 'Quá Khứ' : timeline === 'FUTURE' ? 'Tương Lai' : 'Hiện Tại';

            let lastSeenStr = 'Chưa rõ';
            if (u.lastSeen) {
                const date = new Date(u.lastSeen);
                lastSeenStr = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' +
                              date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            }

            const statusDot = isOnline
                ? `<span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#22c55e; box-shadow: 0 0 6px #22c55e;"></span> Online`
                : `<span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:#64748b;"></span> Offline`;

            return `
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
                    <td style="padding: 8px 6px; font-weight: bold; color: ${isBanned ? '#ef4444' : '#38bdf8'};">
                        ${u.username || k} ${isBanned ? '<span style="font-size:10px; color:#ef4444;">[ĐÃ KHÓA]</span>' : ''}
                    </td>
                    <td style="padding: 8px 6px; text-align: center; color: #fde047;">${level}</td>
                    <td style="padding: 8px 6px; text-align: center; color: #a5b4fc;">${timelineText}</td>
                    <td style="padding: 8px 6px; text-align: center; font-size: 11px; color: #94a3b8;">${lastSeenStr}</td>
                    <td style="padding: 8px 6px; text-align: center; font-size: 11px;">${statusDot}</td>
                    <td style="padding: 8px 6px; text-align: center;">
                        <div style="display: flex; gap: 4px; justify-content: center;">
                            ${isBanned
                                ? `<button type="button" class="btn-action" style="background:#22c55e; color:#fff; font-size:10px; padding:3px 6px;" onclick="Game.Cloud.adminUnbanUser('${k}')">Mở Khóa</button>`
                                : `<button type="button" class="btn-action" style="background:#ef4444; color:#fff; font-size:10px; padding:3px 6px;" onclick="Game.Cloud.promptBan('${k}')">Khóa</button>`
                            }
                            <button type="button" class="btn-action" style="background:#0284c7; color:#fff; font-size:10px; padding:3px 6px;" onclick="Game.Cloud.promptGift('${k}')">Tặng Quà</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },

    adminBanUser: function (targetUid, reason) {
        if (!window.db || !Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        const banMsg = reason || 'Vi phạm điều khoản game.';
        window.db.ref('users/' + targetUid).update({
            isBanned: true,
            banReason: banMsg
        }).then(() => {
            Game.Systems.notify(`🚫 Đã Khóa Người Chơi: ${targetUid}`, '#ef4444');
        });
    },

    adminUnbanUser: function (targetUid) {
        if (!window.db || !Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        window.db.ref('users/' + targetUid).update({
            isBanned: false,
            banReason: ''
        }).then(() => {
            Game.Systems.notify(`✅ Đã Mở Khóa Người Chơi: ${targetUid}`, '#4ade80');
        });
    },

    adminSendGift: function (targetUid, giftData) {
        if (!window.db || !Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        window.db.ref('users/' + targetUid + '/pendingGift').set(giftData).then(() => {
            Game.Systems.notify(`🎁 Đã gửi quà tới [${targetUid}] thành công!`, '#00e5ff');
        });
    },

    promptBan: function (targetUid) {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        const reason = prompt(`Nhập lý do khóa tài khoản [${targetUid}]:`, 'Vi phạm quy định game');
        if (reason !== null) {
            this.adminBanUser(targetUid, reason);
        }
    },

    promptGift: function (targetUid) {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        const goldStr = prompt(`Nhập số VÀNG muốn tặng [${targetUid}]:`, '10000');
        if (goldStr === null) return;
        const shardsStr = prompt(`Nhập số MẢNH THỜI KHÔNG (💎) muốn tặng:`, '10');
        if (shardsStr === null) return;

        const gold = parseInt(goldStr, 10) || 0;
        const shards = parseInt(shardsStr, 10) || 0;

        this.adminSendGift(targetUid, { gold: gold, shards: shards });
    },

    renderAdminServerTab: function () {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        const adminPanel = document.getElementById('admin-panel');
        if (!adminPanel) return;

        let serverTab = document.getElementById('admin-server-remote-tab');
        if (!serverTab) {
            serverTab = document.createElement('div');
            serverTab.id = 'admin-server-remote-tab';
            serverTab.style.cssText = `
                margin-top: 14px; padding-top: 12px; border-top: 1px dashed rgba(255, 215, 64, 0.4);
            `;
            serverTab.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <span style="font-weight: bold; color: #ffd740; font-size: 13px;">🌐 BẢNG GIÁM SÁT MÁY CHỦ THỜI GIAN THỰC</span>
                    <span style="font-size: 11px; color: #38bdf8;">Online: <strong id="admin-online-count" style="color:#22c55e;">0</strong></span>
                </div>
                <div style="max-height: 240px; overflow-y: auto; background: rgba(0,0,0,0.65); border-radius: 6px; padding: 4px; font-size: 11px; border: 1px solid rgba(255,255,255,0.1);">
                    <table style="width: 100%; border-collapse: collapse; text-align: left;">
                        <thead>
                            <tr style="border-bottom: 1px solid rgba(255,255,255,0.2); color: #94a3b8; font-size: 10px;">
                                <th style="padding: 4px;">Người Chơi</th>
                                <th style="padding: 4px; text-align:center;">Cấp</th>
                                <th style="padding: 4px; text-align:center;">Kỷ Nguyên</th>
                                <th style="padding: 4px; text-align:center;">Hoạt Động</th>
                                <th style="padding: 4px; text-align:center;">Trạng Thái</th>
                                <th style="padding: 4px; text-align:center;">Thao Tác</th>
                            </tr>
                        </thead>
                        <tbody id="server-players-tbody">
                            <tr><td colspan="6" style="text-align: center; color: #94a3b8; padding: 12px;">Đang tải danh sách người chơi...</td></tr>
                        </tbody>
                    </table>
                </div>
            `;
            adminPanel.appendChild(serverTab);
        }
    }
});

// ============================================================================
// 2. CÔNG CỤ CAN THIỆP CHỈ SỐ & BẢNG ĐIỀU KHIỂN ADMIN TRỰC TIẾP (GameSystems)
// ============================================================================
Object.assign(GameSystems.prototype, {
    adminSetStat(statType, value) {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') {
            this.notify('⛔ Chỉ Admin Bảo 2010 mới có quyền can thiệp chỉ số!', '#ef4444');
            return;
        }

        const val = Math.max(0, parseInt(value, 10));
        if (isNaN(val)) return;

        const p = Game.player;
        const s = Game.state;
        const charId = s.selectedCharacter || 'time_traveler';
        const cfg = Game.charactersConfig[charId] || Game.charactersConfig.time_traveler;

        if (!s.characterStats[charId]) {
            s.characterStats[charId] = { bonusDamage: 0, bonusHp: 0, bonusShield: 0, bonusSpeed: 0 };
        }
        const cStats = s.characterStats[charId];

        if (statType === 'hp') {
            const baseHpWithoutBonus = cfg.baseHp + ((s.level || 1) - 1) * 20 + ((s.upgradeLevels?.hp || 0) * 25);
            cStats.bonusHp = Math.max(0, val - baseHpWithoutBonus);
            this.recalculateMaxStats();
            p.hp = p.maxHp;
            this.notify(`❤️ Đã đặt Máu tối đa: ${p.maxHp.toLocaleString()}`, '#4ade80');
        } else if (statType === 'shield') {
            const baseShieldWithoutBonus = cfg.baseShield + ((s.level || 1) - 1) * 6 + ((s.upgradeLevels?.hp || 0) * 5);
            cStats.bonusShield = Math.max(0, val - baseShieldWithoutBonus);
            this.recalculateMaxStats();
            p.shield = p.maxShield;
            this.notify(`🛡️ Đã đặt Giáp tối đa: ${p.maxShield.toLocaleString()}`, '#38bdf8');
        } else if (statType === 'speed') {
            const baseSpeedWithoutBonus = cfg.baseSpeed + ((s.upgradeLevels?.speed || 0) * 15);
            cStats.bonusSpeed = Math.max(0, val - baseSpeedWithoutBonus);
            this.recalculateMaxStats();
            this.notify(`⚡ Đã đặt Tốc chạy: ${p.speed.toLocaleString()}`, '#fde047');
        } else if (statType === 'damage') {
            const baseDmgWithoutBonus = ((s.level || 1) - 1) * 5 + ((s.upgradeLevels?.damage || 0) * 6);
            cStats.bonusDamage = Math.max(0, val - baseDmgWithoutBonus);
            this.recalculateMaxStats();
            this.notify(`🔥 Đã đặt Sát thương: +${p.baseDamageBonus.toLocaleString()}`, '#f97316');
        }

        this.syncAdminInputs();
        this.updateUI();
        this.saveGame();
    },

    syncAdminInputs() {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        const p = Game.player;
        if (!p) return;
        const hpInput = document.getElementById('admin-input-hp');
        const shieldInput = document.getElementById('admin-input-shield');
        const speedInput = document.getElementById('admin-input-speed');
        const dmgInput = document.getElementById('admin-input-dmg');

        if (hpInput) hpInput.value = p.maxHp || 100;
        if (shieldInput) shieldInput.value = p.maxShield || 50;
        if (speedInput) speedInput.value = p.speed || 240;
        if (dmgInput) dmgInput.value = p.baseDamageBonus || 0;
    },

    adminAction(action) {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') {
            this.notify('⛔ Cảnh báo: Bạn không có quyền Admin Bảo 2010!', '#ef4444');
            return;
        }

        if (action === 'god') {
            Game.state.godMode = !Game.state.godMode;
            Game.player.godMode = Game.state.godMode;
            this.notify(Game.state.godMode ? '🛡️ Bất Tử: BẬT' : '🛡️ Bất Tử: TẮT', '#4ade80');
        } else if (action === 'rich') {
            Game.state.gold = (Game.state.gold || 0) + 100000;
            Game.state.timeShards = (Game.state.timeShards || 0) + 100;
            this.notify('💰 +100.000 Vàng & +100 💎 Mảnh Thời Không!', '#fde047');
        } else if (action === 'add99Weapon' || action === 'maxWeapon') {
            Object.keys(this.weaponsConfig).forEach(w => {
                if (!Game.state.ownedWeapons.includes(w)) Game.state.ownedWeapons.push(w);
                Game.state.weaponLevels[w] = (Game.state.weaponLevels[w] || 0) + 99;
            });
            const curW = Game.state.currentWeapon || 'iron_sword';
            const curLvl = Game.state.weaponLevels[curW];
            this.notify(`⚔️ Đã cộng +99 Cấp vũ khí! Hiện tại: +${curLvl} Lv!`, '#38bdf8');
        } else if (action === 'noCd') {
            Game.state.adminNoCd = !Game.state.adminNoCd;
            this.notify(Game.state.adminNoCd ? '⚡ Không Hồi Chiêu: BẬT' : '⚡ Không Hồi Chiêu: TẮT', '#06b6d4');
        } else if (action === 'killAll') {
            if (Game.Enemies && Array.isArray(Game.Enemies.list)) {
                Game.Enemies.list.forEach(e => {
                    if (!e.dead && e.hp > 0) {
                        Game.Enemies.damageEnemy(e, 99999999, true, false, true);
                    }
                });
            }
            this.notify('💀 Đã tiêu diệt toàn bộ Quái & Boss trên bản đồ!', '#ef4444');
        } else if (action === 'nextLoop') {
            Game.state.loopLevel = (Game.state.loopLevel || 1) + 1;
            if (Game.Enemies && typeof Game.Enemies.init === 'function') {
                Game.Enemies.init();
            }
            this.notify(`🌀 Đã chuyển sang Chu Kỳ ${Game.state.loopLevel}!`, '#a855f7');
        } else if (action === 'resetSecondChance') {
            Game.state.secondChanceAvailable = true;
            this.notify('⚡ Đã tái kích hoạt Hồi Sinh Lượng Tử!', '#ffd740');
        }

        this.recalculateMaxStats();
        this.syncAdminInputs();
        this.updateShopButtons();
        this.updateUI();
        this.saveGame();
    },

    toggleAdminPanel(forceShow) {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') {
            const adminEl = document.getElementById('admin-panel');
            if (adminEl) adminEl.classList.add('hidden');
            this.notify('⛔ Bạn không có quyền Admin Bảo 2010!', '#ef4444');
            return;
        }

        const adminEl = document.getElementById('admin-panel');
        if (!adminEl) return;
        const shouldShow = typeof forceShow === 'boolean' ? forceShow : adminEl.classList.contains('hidden');
        adminEl.classList.toggle('hidden', !shouldShow);
        if (shouldShow) {
            this.syncAdminInputs();
            if (Game.UI && typeof Game.UI.toggleCompactDrawer === 'function') {
                Game.UI.toggleCompactDrawer(false);
            }
        }
    },

    ensureAdminDrawerShortcut() {
        if (!Game.Auth.isAdmin || Game.Auth.currentUser?.username !== 'bao2010') return;
        const drawer = document.getElementById('compact-info-drawer');
        if (!drawer || document.getElementById('drawer-admin-shortcut')) return;

        const section = document.createElement('div');
        section.id = 'drawer-admin-shortcut';
        section.className = 'drawer-section';
        section.innerHTML = `
            <button type="button" class="btn-action" style="width: 100%; border-color: #ffd740; background: linear-gradient(135deg, rgba(255, 215, 64, 0.25), rgba(213, 0, 249, 0.28)); color: #fde047;" onclick="Game.Systems.toggleAdminPanel()">
                ⚡ Mở / Đóng Bảng Admin
            </button>
        `;
        drawer.insertBefore(section, drawer.children[1] || null);
    }
});

// Đồng bộ lại các phương thức mới thêm vào prototype cho instance Game.Systems hiện tại
if (Game.Systems && !(Game.Systems instanceof GameSystems)) {
    Object.assign(Game.Systems, GameSystems.prototype);
}