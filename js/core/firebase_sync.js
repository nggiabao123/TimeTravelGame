/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER 2D ARPG)
 * MODULE: js/core/firebase_sync.js - FIREBASE RTDB, AUTH, PRESENCE & CLOUD SYNC
 * ============================================================================
 */

// Dọn dẹp cache dữ liệu phiên cũ để tránh xung đột cấu trúc
try {
    if (typeof window !== 'undefined') {
        if (window.localStorage) window.localStorage.clear();
        if (window.sessionStorage) window.sessionStorage.clear();
    }
} catch (e) {
    console.warn('[Cache] Bỏ qua dọn dẹp storage:', e);
}

window.Game = window.Game || {};
Game.Systems = Game.Systems || {};

// ============================================================================
// CẤU HÌNH FIREBASE REALTIME DATABASE CHÍNH THỨC
// ============================================================================
const firebaseConfig = {
    apiKey: "AIzaSyAjyxbdkwmhCl2uUIrAY2yEL7n7LTOuUp8",
    authDomain: "timetravelgame-41a62.firebaseapp.com",
    projectId: "timetravelgame-41a62",
    storageBucket: "timetravelgame-41a62.firebasestorage.app",
    messagingSenderId: "39957941518",
    appId: "1:39957941518:web:72135a1558ccbdae441b5f",
    databaseURL: "https://timetravelgame-41a62-default-rtdb.asia-southeast1.firebasedatabase.app"
};

try {
    if (typeof firebase !== 'undefined') {
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }
        window.db = firebase.database();
        console.log('[Firebase] Realtime Database kết nối thành công.');
    } else {
        console.warn('[Firebase] SDK Firebase chưa nạp trên HTML.');
    }
} catch (err) {
    console.error('[Firebase] Lỗi khởi tạo Firebase:', err);
}

// ============================================================================
// BẢNG XẾP HẠNG CHIẾN LỰC REALTIME (ĐỒNG BỘ DỮ LIỆU)
// ============================================================================
Game.Leaderboard = {
    _leaderboardListenerRef: null,

    syncCombatPowerToLeaderboard: function () {
        if (!window.db || !Game.Auth.currentUser || Game.Auth.currentUser.role === 'GUEST') return;

        const uid = Game.Auth.currentUser.uid;
        const username = Game.Auth.currentUser.username || uid;
        const combatPower = Game.Systems.calculateCombatPower();
        const level = Game.state.level || 1;
        const characterId = Game.state.selectedCharacter || 'time_traveler';
        const characterName = (Game.charactersConfig[characterId] && Game.charactersConfig[characterId].name) || 'Kẻ Du Hành';

        const payload = {
            uid: uid,
            username: username,
            combatPower: combatPower,
            level: level,
            characterName: characterName,
            timeline: Game.state.timeline || 'PRESENT',
            updatedAt: firebase.database.ServerValue.TIMESTAMP
        };

        window.db.ref('leaderboards/' + uid).set(payload).catch(err => {
            console.warn('[Leaderboard] Lỗi đồng bộ chiến lực:', err);
        });
    },

    listenTopLeaderboard: function (callback) {
        if (!window.db) return;
        if (this._leaderboardListenerRef) {
            this._leaderboardListenerRef.off();
        }

        this._leaderboardListenerRef = window.db.ref('leaderboards').orderByChild('combatPower').limitToLast(20);
        this._leaderboardListenerRef.on('value', snap => {
            const list = [];
            snap.forEach(child => {
                list.push(child.val());
            });
            list.sort((a, b) => (b.combatPower || 0) - (a.combatPower || 0));
            if (typeof callback === 'function') {
                callback(list);
            }
            if (typeof this.renderLeaderboardUI === 'function') {
                this.renderLeaderboardUI(list);
            }
        }, err => {
            console.error('[Leaderboard] Lỗi tải bảng xếp hạng:', err);
        });
    }
};

// ============================================================================
// MODULE XÁC THỰC BẢO MẬT (Game.Auth)
// ============================================================================
Game.Auth = {
    currentUser: null,
    isAdmin: false,
    isLoggedIn: false,

    hashPassword: function (password) {
        let hash = 0x811c9dc5;
        const salt = "TIME_TRAVEL_AUTH_SECURE_2026";
        const str = String(password) + salt;
        for (let i = 0; i < str.length; i++) {
            hash ^= str.charCodeAt(i);
            hash = Math.imul(hash, 0x01000193) >>> 0;
            hash = ((hash << 5) | (hash >>> 27)) >>> 0;
        }
        return hash.toString(16).padStart(8, '0');
    },

    closeAllAuthModals: function () {
        const modals = ['auth-modal', 'login-modal'];
        modals.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.classList.add('hidden');
                el.style.display = 'none';
            }
        });
        document.querySelectorAll('.modal-backdrop').forEach(el => {
            if (el.id && el.id.includes('auth')) {
                el.classList.add('hidden');
                el.style.display = 'none';
            }
        });
        Game.state.isPaused = false;
    },

    openAuthModal: function () {
        const authModal = document.getElementById('auth-modal');
        if (authModal) {
            authModal.classList.remove('hidden');
            authModal.style.display = 'flex';
        } else if (Game.Cloud && typeof Game.Cloud.showLoginModal === 'function') {
            Game.Cloud.showLoginModal();
        }
        Game.state.isPaused = true;
    },

    setAuthError: function (msg) {
        if (Game.UI && typeof Game.UI.setAuthError === 'function') {
            Game.UI.setAuthError(msg);
        }
        const errEl = document.getElementById('auth-error-msg') || document.getElementById('auth-error');
        if (errEl) {
            errEl.textContent = msg;
            errEl.classList.remove('hidden');
            errEl.style.display = 'block';
        }
        Game.Systems.notify(msg, '#ef4444');
    },

    clearAuthError: function () {
        if (Game.UI && typeof Game.UI.setAuthError === 'function') {
            Game.UI.setAuthError('');
        }
        const errEl = document.getElementById('auth-error-msg') || document.getElementById('auth-error');
        if (errEl) {
            errEl.textContent = '';
            errEl.classList.add('hidden');
            errEl.style.display = 'none';
        }
    },

    register: async function (username, password) {
        this.clearAuthError();
        if (typeof username !== 'string' || typeof password !== 'string') {
            const uInput = document.getElementById('auth-username') || document.querySelector('#auth-modal input[type="text"]');
            const pInput = document.getElementById('auth-password') || document.querySelector('#auth-modal input[type="password"]');
            username = uInput ? uInput.value : '';
            password = pInput ? pInput.value : '';
        }

        const u = (username || '').trim();
        const p = (password || '').trim();

        if (!u || !p) {
            this.setAuthError('Vui lòng nhập đầy đủ tên tài khoản và mật khẩu!');
            return false;
        }
        if (u.length < 3) {
            this.setAuthError('Tên tài khoản phải có ít nhất 3 ký tự!');
            return false;
        }
        if (p.length < 4) {
            this.setAuthError('Mật khẩu phải có ít nhất 4 ký tự!');
            return false;
        }
        if (u.toLowerCase() === 'bao2010') {
            this.setAuthError('Tài khoản này là định danh Quản trị viên, không thể đăng ký mới!');
            return false;
        }

        const sanitizedUid = u.toLowerCase().replace(/[^a-z0-9_]/g, '_');
        const passHash = this.hashPassword(p);

        if (!window.db) {
            this.setAuthError('Không có kết nối Firebase Database! Vui lòng kiểm tra mạng.');
            return false;
        }

        try {
            const userRef = window.db.ref('users/' + sanitizedUid);
            const snapshot = await userRef.once('value');

            if (snapshot.exists() && snapshot.val() !== null) {
                this.setAuthError('Tên tài khoản này đã có người sử dụng!');
                return false;
            }

            const initialSave = {
                gold: 200,
                level: 1,
                timeline: 'PRESENT',
                timeShards: 0,
                weaponLevels: { iron_sword: 0, cyber_sword: 0, laser_gun: 0, void_scythe: 0, chrono_cannon: 0 },
                weaponEffectLevels: Object.assign({}, DEFAULT_GAME_STATE.weaponEffectLevels),
                currentWeapon: 'iron_sword',
                ownedWeapons: ['iron_sword'],
                characterStats: JSON.parse(JSON.stringify(DEFAULT_CHARACTER_STATS)),
                selectedCharacter: 'time_traveler',
                upgradeLevels: { hp: 0, speed: 0, damage: 0 },
                equippedRelics: [],
                ownedRelics: [],
                hasPet: false,
                petEvolutionLevel: 0,
                secondChanceAvailable: true,
                loopLevel: 1,
                unlockedWaypoints: [true, false, false],
                hasSeed: false,
                isTreePlanted: false,
                chestOiled: false,
                chestOpened: false,
                usedGiftcodes: [],
                quests: [
                    { id: 1, title: 'Diệt 5 Quái Cổ Đại ở Quá Khứ', cur: 0, target: 5, reward: 300, expReward: 60, done: false },
                    { id: 2, title: 'Nhặt hạt giống (Hiện Tại) & Trồng cây cạnh vực (Quá Khứ)', cur: 0, target: 1, reward: 500, expReward: 100, done: false },
                    { id: 3, title: 'Mua Vũ khí Tương Lai & Hạ Boss Thời Không', cur: 0, target: 1, reward: 2000, expReward: 300, done: false },
                    { id: 4, title: 'Hạ gục 3 Boss Phụ Kỷ Nguyên (Quá Khứ/Hiện Tại/Tương Lai)', cur: 0, target: 3, reward: 1500, expReward: 250, done: false }
                ],
                sideQuestCounter: 0,
                activeSideQuest: null,
                playerPos: { x: 1920, y: 1920 }
            };

            const newUserData = {
                uid: sanitizedUid,
                username: u,
                passwordHash: passHash,
                createdAt: firebase.database.ServerValue.TIMESTAMP,
                lastSeen: firebase.database.ServerValue.TIMESTAMP,
                role: 'PLAYER',
                isBanned: false,
                banReason: '',
                isOnline: true,
                gold: 200,
                level: 1,
                timeline: 'PRESENT',
                timeShards: 0,
                currentWeapon: 'iron_sword',
                combatPower: 500,
                saveData: initialSave
            };

            await userRef.set(newUserData);

            this.isAdmin = false;
            this.isLoggedIn = true;
            this.currentUser = { uid: sanitizedUid, username: u, role: 'PLAYER' };
            Game.state.adminUnlocked = false;

            Game.Systems.applyLoadedSaveData(initialSave);
            Game.Cloud.setupPresence(sanitizedUid);
            Game.Cloud.initUserSync(sanitizedUid);
            Game.Leaderboard.syncCombatPowerToLeaderboard();

            Game.Systems.notify(`🎉 Đăng ký thành công! Chào mừng ${u}!`, '#4ade80');
            this.closeAllAuthModals();
            return true;
        } catch (err) {
            console.error('[Register Error]', err);
            this.setAuthError('Lỗi máy chủ khi đăng ký tài khoản!');
            return false;
        }
    },

    login: async function (username, password) {
        this.clearAuthError();
        if (typeof username !== 'string' || typeof password !== 'string') {
            const uInput = document.getElementById('auth-username') || document.querySelector('#auth-modal input[type="text"]');
            const pInput = document.getElementById('auth-password') || document.querySelector('#auth-modal input[type="password"]');
            username = uInput ? uInput.value : '';
            password = pInput ? pInput.value : '';
        }

        const u = (username || '').trim();
        const p = (password || '').trim();

        if (!u || !p) {
            this.setAuthError('Vui lòng nhập đầy đủ tên tài khoản và mật khẩu!');
            return false;
        }

        // TÀI KHOẢN ADMIN BẢO 2010 ĐỘC QUYỀN
        if (u.toLowerCase() === 'bao2010') {
            if (p === 'Bao28102010') {
                this.isAdmin = true;
                this.isLoggedIn = true;
                this.currentUser = { uid: 'admin_bao2010', username: 'bao2010', role: 'ADMIN' };
                Game.state.adminUnlocked = true;

                const btnOpenAdmin = document.getElementById('btn-open-admin-panel');
                if (btnOpenAdmin) {
                    btnOpenAdmin.classList.remove('hidden');
                    btnOpenAdmin.style.display = 'block';
                }
                const adminEl = document.getElementById('admin-panel');
                if (adminEl) adminEl.classList.remove('hidden');

                if (typeof Game.Systems.ensureAdminDrawerShortcut === 'function') {
                    Game.Systems.ensureAdminDrawerShortcut();
                }
                if (typeof Game.Systems.syncAdminInputs === 'function') {
                    Game.Systems.syncAdminInputs();
                }
                if (typeof Game.Cloud.startAdminPresenceMonitoring === 'function') {
                    Game.Cloud.startAdminPresenceMonitoring();
                }

                Game.Systems.notify('⚡ CHỦ TỂ ADMIN BẢO 2010 ĐÃ XÁC THỰC THÀNH CÔNG!', '#ffd740');
                this.closeAllAuthModals();
                return true;
            } else {
                this.setAuthError('Sai mật khẩu Admin Bao 2010!');
                return false;
            }
        }

        this.isAdmin = false;
        Game.state.adminUnlocked = false;

        const btnOpenAdmin = document.getElementById('btn-open-admin-panel');
        if (btnOpenAdmin) {
            btnOpenAdmin.classList.add('hidden');
            btnOpenAdmin.style.display = 'none';
        }
        const adminEl = document.getElementById('admin-panel');
        if (adminEl) adminEl.classList.add('hidden');
        const adminShortcut = document.getElementById('drawer-admin-shortcut');
        if (adminShortcut) adminShortcut.remove();

        const sanitizedUid = u.toLowerCase().replace(/[^a-z0-9_]/g, '_');
        const passHash = this.hashPassword(p);

        if (!window.db) {
            this.setAuthError('Chưa kết nối Firebase Database! Không thể đăng nhập.');
            return false;
        }

        try {
            const userRef = window.db.ref('users/' + sanitizedUid);
            const snapshot = await userRef.once('value');

            if (!snapshot.exists() || snapshot.val() === null) {
                this.setAuthError('Tài khoản không tồn tại! Vui lòng bấm Đăng Ký.');
                return false;
            }

            const data = snapshot.val();
            if (data.passwordHash && data.passwordHash !== passHash) {
                this.setAuthError('Sai mật khẩu! Vui lòng thử lại.');
                return false;
            }

            if (data.isBanned) {
                this.setAuthError('Tài khoản này hiện đang bị đóng băng!');
                Game.Cloud.handleBannedState(data.banReason);
                return false;
            }

            this.isLoggedIn = true;
            this.currentUser = { uid: sanitizedUid, username: u, role: 'PLAYER' };

            if (data.saveData && typeof data.saveData === 'object') {
                Game.Systems.applyLoadedSaveData(data.saveData);
            } else {
                Game.state.gold = typeof data.gold === 'number' ? data.gold : Game.state.gold;
                Game.state.level = typeof data.level === 'number' ? data.level : Game.state.level;
                Game.state.timeShards = typeof data.timeShards === 'number' ? data.timeShards : Game.state.timeShards;
                if (data.currentWeapon) Game.state.currentWeapon = data.currentWeapon;
                Game.Systems.recalculateMaxStats();
            }

            Game.Cloud.setupPresence(sanitizedUid);
            Game.Cloud.initUserSync(sanitizedUid);
            Game.Leaderboard.syncCombatPowerToLeaderboard();

            Game.Systems.notify(`Chào mừng chiến binh [${u}] trở lại!`, '#38bdf8');
            this.closeAllAuthModals();
            Game.Systems.updateUI();
            Game.Systems.saveGame();
            return true;
        } catch (err) {
            console.error('[Login Error]', err);
            this.setAuthError('Lỗi máy chủ trong quá trình đăng nhập!');
            return false;
        }
    },

    loginAsGuest: function () {
        this.clearAuthError();
        const guestId = 'guest_' + Math.floor(Math.random() * 89999 + 10000);
        this.isAdmin = false;
        this.isLoggedIn = true;
        Game.state.adminUnlocked = false;
        this.currentUser = { uid: guestId, username: 'Khách ' + guestId.slice(-4), role: 'GUEST' };

        Game.Systems.notify('Chơi dạng Khách! Dữ liệu không lưu lên Cloud Firebase.', '#94a3b8');
        this.closeAllAuthModals();
        return true;
    },

    logout: async function () {
        if (this.currentUser && !this.isAdmin && this.currentUser.role === 'PLAYER') {
            await Game.Systems.saveGame();
        }

        if (window.db && this.currentUser && !this.isAdmin) {
            try {
                await window.db.ref('users/' + this.currentUser.uid).update({
                    isOnline: false,
                    lastSeen: firebase.database.ServerValue.TIMESTAMP
                });
            } catch (e) {
                console.warn('[Logout Presence Update Failed]', e);
            }
        }

        if (Game.Cloud._userListenerRef && Game.Cloud._userListenerHandler) {
            Game.Cloud._userListenerRef.off('value', Game.Cloud._userListenerHandler);
            Game.Cloud._userListenerRef = null;
            Game.Cloud._userListenerHandler = null;
        }
        if (Game.Cloud._presenceRef) {
            Game.Cloud._presenceRef.off();
            Game.Cloud._presenceRef = null;
        }
        if (Game.Cloud._adminUsersRef && Game.Cloud._adminUsersHandler) {
            Game.Cloud._adminUsersRef.off('value', Game.Cloud._adminUsersHandler);
            Game.Cloud._adminUsersRef = null;
            Game.Cloud._adminUsersHandler = null;
        }
        if (Game.Leaderboard._leaderboardListenerRef) {
            Game.Leaderboard._leaderboardListenerRef.off();
            Game.Leaderboard._leaderboardListenerRef = null;
        }

        Game.state = Object.assign({}, DEFAULT_GAME_STATE);
        Game.state.weaponLevels = Object.assign({}, DEFAULT_GAME_STATE.weaponLevels);
        Game.state.weaponEffectLevels = Object.assign({}, DEFAULT_GAME_STATE.weaponEffectLevels);
        Game.state.upgradeLevels = Object.assign({}, DEFAULT_GAME_STATE.upgradeLevels);
        Game.state.characterStats = JSON.parse(JSON.stringify(DEFAULT_CHARACTER_STATS));
        Game.player = Object.assign({}, DEFAULT_PLAYER_STATE);

        this.currentUser = null;
        this.isAdmin = false;
        this.isLoggedIn = false;
        Game.state.adminUnlocked = false;
        Game.state.isPaused = true;

        const btnOpenAdmin = document.getElementById('btn-open-admin-panel');
        if (btnOpenAdmin) {
            btnOpenAdmin.classList.add('hidden');
            btnOpenAdmin.style.display = 'none';
        }
        const adminEl = document.getElementById('admin-panel');
        if (adminEl) adminEl.classList.add('hidden');
        const adminShortcut = document.getElementById('drawer-admin-shortcut');
        if (adminShortcut) adminShortcut.remove();

        const shopModal = document.getElementById('shop-modal');
        if (shopModal) shopModal.classList.add('hidden');

        this.openAuthModal();
        Game.Systems.updateUI();
        Game.Systems.notify('Đã đăng xuất tài khoản an toàn.', '#38bdf8');
    }
};

// ============================================================================
// HỆ THỐNG ĐỒNG BỘ ĐÁM MÂY & REALTIME PRESENCE (Game.Cloud)
// ============================================================================
Game.Cloud = {
    _userListenerRef: null,
    _userListenerHandler: null,
    _presenceRef: null,
    _adminUsersRef: null,
    _adminUsersHandler: null,

    setupPresence: function (uid) {
        if (!window.db || !uid) return;
        const userRef = window.db.ref('users/' + uid);
        const connectedRef = window.db.ref('.info/connected');

        if (this._presenceRef) this._presenceRef.off();

        this._presenceRef = connectedRef;
        this._presenceRef.on('value', snap => {
            if (snap.val() === true) {
                userRef.onDisconnect().update({
                    isOnline: false,
                    lastSeen: firebase.database.ServerValue.TIMESTAMP
                });

                userRef.update({
                    isOnline: true,
                    lastSeen: firebase.database.ServerValue.TIMESTAMP
                });
            }
        });
    },

    initUserSync: function (uid) {
        if (!window.db || !uid) return;
        this.listenUserChanges(uid);
    },

    handleBannedState: function (banReason) {
        Game.state.isPaused = true;
        let banOverlay = document.getElementById('banned-overlay');
        if (!banOverlay) {
            banOverlay = document.createElement('div');
            banOverlay.id = 'banned-overlay';
            banOverlay.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                background: rgba(10, 5, 20, 0.96); z-index: 999999;
                display: flex; flex-direction: column; justify-content: center;
                align-items: center; color: #ff3366; text-align: center; font-family: 'Segoe UI', Tahoma, sans-serif;
            `;
            document.body.appendChild(banOverlay);
        }
        const reason = banReason || 'Vi phạm điều khoản không gian thời gian.';
        banOverlay.innerHTML = `
            <div style="font-size: 64px; margin-bottom: 15px;">🚫</div>
            <h1 style="font-size: 30px; letter-spacing: 2px; color: #ff3860;">TÀI KHOẢN ĐÃ BỊ ĐÓNG BĂNG</h1>
            <p style="font-size: 16px; color: #cbd5e1; margin-top: 10px; max-width: 500px;">Lý do: <strong>${reason}</strong></p>
            <p style="font-size: 14px; color: #64748b; margin-top: 20px;">Vui lòng liên hệ Admin Bảo 2010 để được giải quyết.</p>
        `;
        banOverlay.classList.remove('hidden');
        banOverlay.style.display = 'flex';
    },

    listenUserChanges: function (uid) {
        if (!window.db || !uid) return;
        if (this._userListenerRef && this._userListenerHandler) {
            this._userListenerRef.off('value', this._userListenerHandler);
        }

        this._userListenerRef = window.db.ref('users/' + uid);
        this._userListenerHandler = this._userListenerRef.on('value', snap => {
            const data = snap.val();
            if (!data) return;

            if (data.isBanned === true) {
                this.handleBannedState(data.banReason);
                return;
            } else {
                const banOverlay = document.getElementById('banned-overlay');
                if (banOverlay) {
                    banOverlay.classList.add('hidden');
                    banOverlay.style.display = 'none';
                }
            }

            if (data.pendingGift) {
                const gift = data.pendingGift;
                let rewardDesc = [];

                if (typeof gift.gold === 'number' && gift.gold > 0) {
                    Game.state.gold = (Game.state.gold || 0) + gift.gold;
                    rewardDesc.push(`+${gift.gold.toLocaleString()}G`);
                }
                if (typeof gift.shards === 'number' && gift.shards > 0) {
                    Game.state.timeShards = (Game.state.timeShards || 0) + gift.shards;
                    rewardDesc.push(`+${gift.shards}💎 Mảnh Thời Không`);
                }
                if (gift.weapon && Game.Systems.weaponsConfig && Game.Systems.weaponsConfig[gift.weapon]) {
                    if (!Game.state.ownedWeapons.includes(gift.weapon)) {
                        Game.state.ownedWeapons.push(gift.weapon);
                    }
                    if (typeof gift.weaponLevel === 'number' && gift.weaponLevel > 0) {
                        Game.state.weaponLevels[gift.weapon] = (Game.state.weaponLevels[gift.weapon] || 0) + gift.weaponLevel;
                    }
                    rewardDesc.push(`Vũ khí [${Game.Systems.weaponsConfig[gift.weapon].name}]`);
                }

                this._userListenerRef.child('pendingGift').remove();

                if (rewardDesc.length > 0) {
                    Game.Systems.notify(`🎁 QUÀ TẶNG ADMIN BẢO: ${rewardDesc.join(' | ')}!`, '#00e5ff');
                    if (Game.Audio && typeof Game.Audio.playLevelUp === 'function') Game.Audio.playLevelUp();
                    Game.Systems.recalculateMaxStats();
                    Game.Systems.updateShopButtons();
                    Game.Systems.updateUI();
                    Game.Systems.saveGame();
                }
            }
        });
    },

    syncSaveDataToCloud: function () {
        if (!window.db || !Game.Auth.currentUser || Game.Auth.isAdmin || Game.Auth.currentUser.role !== 'PLAYER') {
            return;
        }

        const uid = Game.Auth.currentUser.uid;
        const currentCombatPower = Game.Systems.calculateCombatPower();
        const saveDataPayload = {
            gold: Game.state.gold || 0,
            level: Game.state.level || 1,
            exp: Game.state.exp || 0,
            maxExp: Game.state.maxExp || 100,
            timeline: Game.state.timeline || 'PRESENT',
            timeShards: Game.state.timeShards || 0,
            loopLevel: Game.state.loopLevel || 1,
            currentWeapon: Game.state.currentWeapon || 'iron_sword',
            ownedWeapons: Game.state.ownedWeapons || ['iron_sword'],
            weaponLevels: Game.state.weaponLevels || {},
            weaponEffectLevels: Game.state.weaponEffectLevels || {},
            upgradeLevels: Game.state.upgradeLevels || {},
            characterStats: Game.state.characterStats || {},
            selectedCharacter: Game.state.selectedCharacter || 'time_traveler',
            equippedRelics: Game.state.equippedRelics || [],
            ownedRelics: Game.state.ownedRelics || [],
            hasPet: !!Game.state.hasPet,
            petEvolutionLevel: Game.state.petEvolutionLevel || 0,
            secondChanceAvailable: !!Game.state.secondChanceAvailable,
            unlockedWaypoints: Game.state.unlockedWaypoints || [true, false, false],
            hasSeed: !!Game.state.hasSeed,
            isTreePlanted: !!Game.state.isTreePlanted,
            chestOiled: !!Game.state.chestOiled,
            chestOpened: !!Game.state.chestOpened,
            currentTitle: Game.state.currentTitle || 'Kẻ Du Hành Tân Thủ',
            achievements: Game.state.achievements || [],
            usedGiftcodes: Game.state.usedGiftcodes || [],
            quests: Game.Systems.quests || [],
            sideQuestCounter: Game.Systems.sideQuestCounter || 0,
            activeSideQuest: Game.Systems.activeSideQuest || null,
            playerPos: {
                x: Math.round(Game.player.x || 1920),
                y: Math.round(Game.player.y || 1920)
            },
            combatPower: currentCombatPower,
            lastSaved: firebase.database.ServerValue.TIMESTAMP
        };

        const rootUpdate = {
            gold: Game.state.gold || 0,
            level: Game.state.level || 1,
            timeline: Game.state.timeline || 'PRESENT',
            timeShards: Game.state.timeShards || 0,
            currentWeapon: Game.state.currentWeapon || 'iron_sword',
            combatPower: currentCombatPower,
            lastSeen: firebase.database.ServerValue.TIMESTAMP,
            isOnline: true,
            saveData: saveDataPayload
        };

        window.db.ref('users/' + uid).update(rootUpdate).catch(err => {
            console.warn('[Cloud Sync Error]', err);
        });

        Game.Leaderboard.syncCombatPowerToLeaderboard();
    }
};

// ============================================================================
// CÁC HÀM LƯU / TẢI DỮ LIỆU ĐÁM MÂY TRÊN Game.Systems
// ============================================================================
Object.assign(Game.Systems, {
    saveGame: function () {
        if (Game.Cloud && typeof Game.Cloud.syncSaveDataToCloud === 'function') {
            Game.Cloud.syncSaveDataToCloud();
            return true;
        }
        return false;
    },

    applyLoadedSaveData: function (data) {
        if (!data || typeof data !== 'object') return;

        if (typeof data.gold === 'number') Game.state.gold = data.gold;
        if (typeof data.level === 'number') Game.state.level = data.level;
        if (typeof data.exp === 'number') Game.state.exp = data.exp;
        if (typeof data.maxExp === 'number') Game.state.maxExp = data.maxExp;
        if (typeof data.timeShards === 'number') Game.state.timeShards = data.timeShards;
        if (typeof data.loopLevel === 'number') Game.state.loopLevel = data.loopLevel;
        if (data.timeline) Game.state.timeline = data.timeline;
        if (data.currentWeapon) Game.state.currentWeapon = data.currentWeapon;
        if (Array.isArray(data.ownedWeapons)) Game.state.ownedWeapons = data.ownedWeapons;
        if (data.weaponLevels) Game.state.weaponLevels = Object.assign({}, DEFAULT_GAME_STATE.weaponLevels, data.weaponLevels);
        if (data.weaponEffectLevels) Game.state.weaponEffectLevels = Object.assign({}, DEFAULT_GAME_STATE.weaponEffectLevels, data.weaponEffectLevels);
        if (data.upgradeLevels) Game.state.upgradeLevels = Object.assign({}, DEFAULT_GAME_STATE.upgradeLevels, data.upgradeLevels);
        if (data.characterStats) Game.state.characterStats = Object.assign(JSON.parse(JSON.stringify(DEFAULT_CHARACTER_STATS)), data.characterStats);
        if (data.selectedCharacter) Game.state.selectedCharacter = data.selectedCharacter;
        if (Array.isArray(data.equippedRelics)) Game.state.equippedRelics = data.equippedRelics.map(r => this._resolveRelicKey(r));
        if (Array.isArray(data.ownedRelics)) Game.state.ownedRelics = data.ownedRelics.map(r => this._resolveRelicKey(r));
        if (typeof data.hasPet === 'boolean') Game.state.hasPet = data.hasPet;
        if (typeof data.petEvolutionLevel === 'number') Game.state.petEvolutionLevel = data.petEvolutionLevel;
        if (typeof data.secondChanceAvailable === 'boolean') Game.state.secondChanceAvailable = data.secondChanceAvailable;
        if (Array.isArray(data.unlockedWaypoints)) Game.state.unlockedWaypoints = data.unlockedWaypoints;
        if (typeof data.hasSeed === 'boolean') Game.state.hasSeed = data.hasSeed;
        if (typeof data.isTreePlanted === 'boolean') Game.state.isTreePlanted = data.isTreePlanted;
        if (typeof data.chestOiled === 'boolean') Game.state.chestOiled = data.chestOiled;
        if (typeof data.chestOpened === 'boolean') Game.state.chestOpened = data.chestOpened;
        if (data.currentTitle) Game.state.currentTitle = data.currentTitle;
        if (Array.isArray(data.achievements)) Game.state.achievements = data.achievements;
        if (Array.isArray(data.usedGiftcodes)) Game.state.usedGiftcodes = data.usedGiftcodes;

        if (Array.isArray(data.quests)) this.quests = data.quests;
        if (typeof data.sideQuestCounter === 'number') this.sideQuestCounter = data.sideQuestCounter;
        if (data.activeSideQuest) this.activeSideQuest = data.activeSideQuest;

        if (data.playerPos && typeof data.playerPos.x === 'number' && typeof data.playerPos.y === 'number') {
            Game.player.x = data.playerPos.x;
            Game.player.y = data.playerPos.y;
        }

        this._ensureCharacterStateIntegrity();
        this.applyCharacterStats(Game.state.selectedCharacter);
        this.renderQuestList();
        this.updateTimelineBadge();
        this.updateShopButtons();
        if (typeof this.syncAdminInputs === 'function') {
            this.syncAdminInputs();
        }
        this.updateUI();
    },

    loadGame: function () {
        return true;
    },

    logout: function () {
        return Game.Auth.logout();
    },

    login: function () { return Game.Auth.login(); },
    register: function () { return Game.Auth.register(); },
    loginAsGuest: function () { return Game.Auth.loginAsGuest(); }
});