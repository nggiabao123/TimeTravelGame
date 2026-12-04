/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (CHRONO TRAVELER: ARPG ESPORTS)
 * FILE: js/controls/input_keyboard.js
 * MÔ TẢ: Toàn bộ sự kiện bàn phím PC (keydown, keyup, blur), chuột PC Cursor Aim,
 *        phím tắt kỹ năng, phím tắt mở UI/Modal và điều hướng trên máy tính
 * ============================================================================
 */

window.Game = window.Game || {};
window.Game.Controls = window.Game.Controls || {};

Object.assign(window.Game.Controls, {
    toggleMouseAim: function (forceState) {
        this.mouseAimActive = typeof forceState === 'boolean' ? forceState : !this.mouseAimActive;
        this.HapticEngine.vibrate(20);
        if (window.Game.Systems && typeof window.Game.Systems.notify === 'function') {
            const msg = this.mouseAimActive
                ? '🎯 NGẮM CHUỘT PC (PC CURSOR AIM): ĐÃ BẬT [Phím F để tắt]'
                : '🎯 NGẮM CHUỘT PC (PC CURSOR AIM): ĐÃ TẮT';
            window.Game.Systems.notify(msg, this.mouseAimActive ? '#00f2fe' : '#94a3b8');
        }
    },

    _updateMouseWorldPos: function (screenX, screenY) {
        this.mouseScreenPos.x = screenX;
        this.mouseScreenPos.y = screenY;
        const cam = window.Game.camera || { x: 0, y: 0, zoom: 1.0 };
        const zoom = cam.zoom || 1.0;
        this.mouseWorldPos.x = screenX / zoom + (cam.x || 0);
        this.mouseWorldPos.y = screenY / zoom + (cam.y || 0);
    },

    // -------------------------------------------------------------
    // SỰ KIỆN CHUỘT & BÀN PHÍM PC ESPORTS
    // -------------------------------------------------------------
    _bindMouseEvents: function (canvas) {
        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        canvas.addEventListener('mousedown', (e) => {
            if (this.isControlLocked()) {
                this.releaseAllInputs();
                return;
            }
            const pos = this._getCanvasCoords(e.clientX, e.clientY);
            this._updateMouseWorldPos(pos.x, pos.y);

            if (e.button === 2) {
                e.preventDefault();
                this.rightMouseDown = true;
                if (window.Game.player) {
                    const angle = Math.atan2(this.mouseWorldPos.y - window.Game.player.y, this.mouseWorldPos.x - window.Game.player.x);
                    window.Game.player.angle = angle;
                    this.lastAngle = angle;
                }
                return;
            }

            if (e.button === 0) {
                if (this.isEditMode) {
                    this._handleEditPointerDown(pos.x, pos.y, 'MOUSE');
                    return;
                }

                if (pos.x >= 12 && pos.x <= 120 && pos.y >= 12 && pos.y <= 120) {
                    this._handleMinimapTap();
                    return;
                }

                if (this.mouseAimActive || this.rightMouseDown) {
                    this.buttons.attack.pressed = true;
                    this.autoFireTracker.attack.isHolding = true;
                    this.autoFireTracker.attack.lastFireTime = 0;
                    return;
                }

                const hit = this._findHitRightButton(pos.x, pos.y);
                if (hit) {
                    hit.btn.pressed = true;
                    this.mouseDownButtonKey = hit.key;
                    if (hit.key === 'interact') {
                        this._triggerInteract();
                    } else if (hit.key === 'switchWeapon') {
                        this._triggerSwitchWeapon();
                    } else if (hit.key === 'timeShift') {
                        this._cycleNextTimeline();
                    } else {
                        hit.btn.touchStartX = pos.x;
                        hit.btn.touchStartY = pos.y;
                        hit.btn.isAiming = false;
                        hit.btn.aimCanceled = false;
                        const curAngle = (window.Game.player && window.Game.player.angle) || this.lastAngle;
                        hit.btn.aimAngle = curAngle;
                        hit.btn.targetAimAngle = curAngle;
                        hit.btn.aimDistRatio = 1.0;

                        if (hit.key === 'attack') {
                            this.autoFireTracker.attack.isHolding = true;
                            this.autoFireTracker.attack.lastFireTime = 0;
                        }
                    }
                }
            }
        });

        window.addEventListener('mousemove', (e) => {
            const pos = this._getCanvasCoords(e.clientX, e.clientY);
            this._updateMouseWorldPos(pos.x, pos.y);

            if (this.mouseAimActive || this.rightMouseDown) {
                const player = window.Game.player;
                if (player && player.hp > 0) {
                    const mouseAngle = Math.atan2(this.mouseWorldPos.y - player.y, this.mouseWorldPos.x - player.x);
                    player.angle = mouseAngle;
                    this.lastAngle = mouseAngle;
                    this.buttons.attack.aimAngle = mouseAngle;
                    this.buttons.attack.targetAimAngle = mouseAngle;
                }
            }

            if (this.isEditMode && this.draggingHudKey) {
                this._handleEditPointerMove(pos.x, pos.y, 'MOUSE');
                return;
            }

            if (this.mouseDownButtonKey && this.buttons[this.mouseDownButtonKey]) {
                const btn = this.buttons[this.mouseDownButtonKey];
                if (typeof btn.index === 'number') {
                    const deltaX = pos.x - btn.touchStartX;
                    const deltaY = pos.y - btn.touchStartY;
                    const dragDist = Math.hypot(deltaX, deltaY);
                    const dragThreshold = (this.AIM_DRAG_THRESHOLD || 12) * (this.uiScale || 1.0);

                    const distToCancel = Math.hypot(pos.x - this.cancelZone.x, pos.y - this.cancelZone.y);
                    if (distToCancel <= this.cancelZone.r + 20) {
                        btn.aimCanceled = true;
                        this.cancelZone.active = true;
                    } else {
                        btn.aimCanceled = false;
                        this.cancelZone.active = false;
                    }

                    if (dragDist >= dragThreshold) {
                        btn.isAiming = true;
                        btn.targetAimAngle = Math.atan2(deltaY, deltaX);
                        btn.aimDistRatio = Math.max(0.25, Math.min(1.0, (dragDist - dragThreshold * 0.5) / (105 * this.uiScale)));
                        if (window.Game.player) {
                            window.Game.player.angle = btn.aimAngle;
                        }
                    } else {
                        btn.isAiming = false;
                        btn.aimCanceled = false;
                    }
                }
            }
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 2) {
                this.rightMouseDown = false;
                return;
            }

            if (this.isEditMode) {
                this._handleEditPointerUp('MOUSE');
            }

            if (this.mouseAimActive && e.button === 0) {
                this.buttons.attack.pressed = false;
                this.autoFireTracker.attack.isHolding = false;
            }

            if (this.mouseDownButtonKey && this.buttons[this.mouseDownButtonKey]) {
                const btn = this.buttons[this.mouseDownButtonKey];
                if (this.mouseDownButtonKey === 'attack') {
                    this.autoFireTracker.attack.isHolding = false;
                }

                if (typeof btn.index === 'number') {
                    if (!btn.aimCanceled) {
                        if (btn.isAiming) {
                            this._triggerSkill(btn.index, {
                                manualAim: true,
                                aimAngle: btn.aimAngle,
                                distRatio: btn.aimDistRatio
                            }, true);
                        } else {
                            this._triggerSkill(btn.index, {
                                manualAim: false,
                                autoAimOnTap: true,
                                distRatio: 1.0
                            }, true);
                        }
                    }
                }
                btn.pressed = false;
                btn.isAiming = false;
                btn.aimCanceled = false;
                this.mouseDownButtonKey = null;
                this.cancelZone.active = false;
            }
        });
    },

    _bindKeyboardEvents: function () {
        window.addEventListener('keydown', (e) => {
            const code = e.code;
            const key = e.key ? e.key.toLowerCase() : '';

            if (key === 'f' || code === 'KeyF') {
                e.preventDefault();
                this.toggleMouseAim();
                return;
            }

            if (key === 'h' || code === 'KeyH') {
                e.preventDefault();
                this.toggleEditMode();
                return;
            }

            if (key === 'b' || code === 'KeyB') {
                e.preventDefault();
                if (window.Game.Systems && typeof window.Game.Systems.toggleShop === 'function') {
                    window.Game.Systems.toggleShop();
                }
                return;
            }

            if (key === 'escape' || code === 'Escape') {
                e.preventDefault();
                if (this.isEditMode) {
                    this.toggleEditMode(false);
                    return;
                }
                if (window.Game.Systems && typeof window.Game.Systems.togglePause === 'function') {
                    window.Game.Systems.togglePause();
                    return;
                }
                return;
            }

            if (this.isControlLocked() || this.isEditMode) {
                this.releaseAllInputs();
                return;
            }

            if (code === 'Tab' || key === 'tab') e.preventDefault();

            this.keys[code] = true;
            this.keys[key] = true;

            if (e.repeat) return;

            if (key === 'j' || code === 'KeyJ' || code === 'Space') {
                this.buttons.attack.pressed = true;
                this.autoFireTracker.attack.isHolding = true;
                this.autoFireTracker.attack.lastFireTime = 0;
            } else if (key === 'k' || code === 'KeyK') {
                this.buttons.skill1.pressed = true;
                this._triggerSkill(1, { manualAim: false, autoAimOnTap: true }, true);
            } else if (key === 'l' || code === 'KeyL') {
                this.buttons.skill2.pressed = true;
                this._triggerSkill(2, { manualAim: false, autoAimOnTap: true }, true);
            } else if (key === 'u' || code === 'KeyU') {
                this.buttons.skill3.pressed = true;
                this._triggerSkill(3, { manualAim: false, autoAimOnTap: true }, true);
            } else if (key === 'e' || code === 'KeyE') {
                this.buttons.interact.pressed = true;
                this._triggerInteract();
            } else if (code === 'Tab' || key === 'tab') {
                this.buttons.switchWeapon.pressed = true;
                this._triggerSwitchWeapon();
            } else if (key === 'q' || code === 'KeyQ') {
                this.buttons.timeShift.pressed = true;
                this._cycleNextTimeline();
            } else if (key === '1' || code === 'Digit1') {
                this._triggerSwitchTimeline('PAST');
            } else if (key === '2' || code === 'Digit2') {
                this._triggerSwitchTimeline('PRESENT');
            } else if (key === '3' || code === 'Digit3') {
                this._triggerSwitchTimeline('FUTURE');
            }
        });

        window.addEventListener('keyup', (e) => {
            const code = e.code;
            const key = e.key ? e.key.toLowerCase() : '';

            this.keys[code] = false;
            this.keys[key] = false;

            if (key === 'j' || code === 'KeyJ' || code === 'Space') {
                this.buttons.attack.pressed = false;
                this.autoFireTracker.attack.isHolding = false;
            }
            if (key === 'k' || code === 'KeyK') this.buttons.skill1.pressed = false;
            if (key === 'l' || code === 'KeyL') this.buttons.skill2.pressed = false;
            if (key === 'u' || code === 'KeyU') this.buttons.skill3.pressed = false;
            if (key === 'e' || code === 'KeyE') this.buttons.interact.pressed = false;
            if (code === 'Tab' || key === 'tab') this.buttons.switchWeapon.pressed = false;
            if (key === 'q' || code === 'KeyQ') this.buttons.timeShift.pressed = false;
        });

        window.addEventListener('blur', () => {
            this.releaseAllInputs();
        });
    }
});