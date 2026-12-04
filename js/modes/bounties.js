/**
 * ============================================================================
 * TỰA GAME: KẺ DU HÀNH THỜI KHÔNG (CHRONO TRAVELER 2D ARPG)
 * TẬP TIN: js/modes/bounties.js
 * NAMESPACE: window.Game.AbyssAndBounties (Mở rộng AbyssAndBountiesManager.prototype)
 * VAI TRÒ: SENIOR GAMEPLAY SYSTEMS & LIVEOPS ENGINE
 * PHẠM VI:
 *   - Kho 25 Thử Thách Hằng Ngày (Daily Bounties Pool)
 *   - Hệ thống bốc nhiệm vụ theo ngày, theo dõi tiến độ săn & nhận thưởng
 *   - Khởi động vòng đời init() khi DOM sẵn sàng
 * ============================================================================
 */

(function (window) {
  'use strict';

  window.Game = window.Game || {};

  const AbyssAndBountiesManager = window.Game.AbyssAndBountiesManager;
  const DAILY_BOUNTY_COUNT = (window.Game.ABYSS_CONSTANTS && window.Game.ABYSS_CONSTANTS.DAILY_BOUNTY_COUNT) || 4;

  /**
   * KHO 25 NHIỆM VỤ THỬ THÁCH HẰNG NGÀY (DAILY BOUNTIES POOL)
   */
  const DAILY_BOUNTIES_POOL = [
    {
      id: 'bounty_parry_master',
      title: 'Kiếm Thuật Phản Xạ',
      description: 'Chém phản hồi đạn đạo của kẻ thù 20 lần.',
      icon: '⚔️',
      eventType: 'ON_PARRY_BULLET',
      targetValue: 20,
      reward: { gold: 1200, shards: 15, exp: 800 }
    },
    {
      id: 'bounty_slay_minibosses',
      title: 'Kẻ Săn Quái Thú Kỷ Nguyên',
      description: 'Hạ gục thành công 3 Mini-Boss Kỷ Nguyên.',
      icon: '👹',
      eventType: 'ON_MINIBOSS_KILLED',
      targetValue: 3,
      reward: { gold: 2000, shards: 25, exp: 1500 }
    },
    {
      id: 'bounty_activate_altars',
      title: 'Lời Khẩn Cầu Cổ Xưa',
      description: 'Kích hoạt 3 Đài Cầu Nguyện Nhân Quả.',
      icon: '⛩️',
      eventType: 'ON_ALTAR_ACTIVATED',
      targetValue: 3,
      reward: { gold: 1500, shards: 20, exp: 1000 }
    },
    {
      id: 'bounty_cursed_zone_survival',
      title: 'Vượt Qua Vực Tử Địa',
      description: 'Sống sót tổng cộng 180 giây bên trong Vùng Đất Bị Nguyền Rủa.',
      icon: '☣️',
      eventType: 'ON_CURSED_ZONE_TICK',
      targetValue: 180,
      reward: { gold: 1800, shards: 20, exp: 1200 }
    },
    {
      id: 'bounty_chain_lightning_dmg',
      title: 'Bão Tố Sấm Sét Lan Truyền',
      description: 'Gây tổng cộng 50.000 sát thương bằng Sấm Sét Lan Truyền.',
      icon: '⚡',
      eventType: 'ON_LIGHTNING_DAMAGE_DEALT',
      targetValue: 50000,
      reward: { gold: 2500, shards: 30, exp: 1800 }
    },
    {
      id: 'bounty_perfect_dodges',
      title: 'Bóng Ma Thoát Xác',
      description: 'Thực hiện 25 lần Né Hoàn Hảo (Perfect Dodge).',
      icon: '💨',
      eventType: 'ON_PERFECT_DODGE',
      targetValue: 25,
      reward: { gold: 1400, shards: 18, exp: 900 }
    },
    {
      id: 'bounty_abyss_floor_rush',
      title: 'Chinh Phạt Tầng Sâu',
      description: 'Vượt qua 15 tầng Tháp Vô Tận trong một hoặc nhiều lượt leo.',
      icon: '🗼',
      eventType: 'ON_ABYSS_FLOOR_CLEARED',
      targetValue: 15,
      reward: { gold: 3000, shards: 35, exp: 2200 }
    },
    {
      id: 'bounty_ash_blast_kills',
      title: 'Tro Tàn Diệt Tuyệt',
      description: 'Tiêu diệt 40 kẻ địch bằng sát thương Bùng Nổ Tro Tàn.',
      icon: '💥',
      eventType: 'ON_ASH_BLAST_KILL',
      targetValue: 40,
      reward: { gold: 1600, shards: 20, exp: 1100 }
    },
    {
      id: 'bounty_shield_block_damage',
      title: 'Khiên Bất Hoại',
      description: 'Chặn đứng tổng cộng 30.000 sát thương bằng Khiên Lượng Tử.',
      icon: '🛡️',
      eventType: 'ON_DAMAGE_BLOCKED_BY_SHIELD',
      targetValue: 30000,
      reward: { gold: 2200, shards: 25, exp: 1400 }
    },
    {
      id: 'bounty_ranged_kills',
      title: 'Xạ Thủ Xuyên Không',
      description: 'Hạ gục 50 kẻ thù bằng đòn bắn tầm xa hoặc vũ khí tương lai.',
      icon: '🎯',
      eventType: 'ON_RANGED_KILL',
      targetValue: 50,
      reward: { gold: 1300, shards: 15, exp: 850 }
    },
    {
      id: 'bounty_kill_overlord',
      title: 'Trảm Sát Chúa Tể Thời Không',
      description: 'Đánh bại ít nhất 1 Chúa Tể Thời Không trong Tháp Vô Tận.',
      icon: '👑',
      eventType: 'ON_OVERLORD_KILLED',
      targetValue: 1,
      reward: { gold: 4000, shards: 50, exp: 3000 }
    },
    {
      id: 'bounty_skill_executions',
      title: 'Uy Lực Kỹ Năng Kỷ Nguyên',
      description: 'Thi triển Kỹ Năng Chủ Động hoặc Tối Thượng 35 lần.',
      icon: '🔮',
      eventType: 'ON_SKILL_CAST',
      targetValue: 35,
      reward: { gold: 1250, shards: 15, exp: 750 }
    },
    {
      id: 'bounty_familiar_damage',
      title: 'Sức Mạnh Linh Hồn Hộ Trợ',
      description: 'Để Tinh Linh gây ra tổng cộng 20.000 sát thương.',
      icon: '🧚',
      eventType: 'ON_FAMILIAR_DAMAGE_DEALT',
      targetValue: 20000,
      reward: { gold: 1750, shards: 22, exp: 1150 }
    },
    {
      id: 'bounty_melee_combo_strikes',
      title: 'Bão Tố Kiếm Vũ',
      description: 'Đạt chuỗi Combo cận chiến chạm mốc 50 hits 3 lần.',
      icon: '🗡️',
      eventType: 'ON_COMBO_50_REACHED',
      targetValue: 3,
      reward: { gold: 2000, shards: 25, exp: 1300 }
    },
    {
      id: 'bounty_collect_shards',
      title: 'Thu Thập Mảnh Thời Không',
      description: 'Thu nhặt tổng cộng 30 Mảnh Thời Không (💎) rơi trong chiến trường.',
      icon: '💎',
      eventType: 'ON_SHARD_LOOTED',
      targetValue: 30,
      reward: { gold: 2400, shards: 30, exp: 1600 }
    },
    {
      id: 'bounty_speedrun_floor',
      title: 'Tốc Chiến Tốc Thắng',
      description: 'Dọn sạch một tầng Tháp Vô Tận trong thời gian dưới 25 giây 2 lần.',
      icon: '⏱️',
      eventType: 'ON_FLOOR_SPEEDRUN_SUCCESS',
      targetValue: 2,
      reward: { gold: 2800, shards: 35, exp: 1900 }
    },
    {
      id: 'bounty_void_portal_destroy',
      title: 'Vá Lỗ Hổng Hư Không',
      description: 'Tiêu diệt 4 quái vật tinh anh thuộc Kỷ Nguyên Hư Không.',
      icon: '🕳️',
      eventType: 'ON_VOID_MOB_KILLED',
      targetValue: 4,
      reward: { gold: 2100, shards: 25, exp: 1450 }
    },
    {
      id: 'bounty_slay_elite_mobs',
      title: 'Huyết Chiến Tinh Anh',
      description: 'Hạ gục 12 quái vật Tinh Anh mang từ 2 Affixes trở lên.',
      icon: '🔱',
      eventType: 'ON_ELITE_KILLED',
      targetValue: 12,
      reward: { gold: 2600, shards: 30, exp: 1700 }
    },
    {
      id: 'bounty_critical_strikes',
      title: 'Điểm Chết Bạo Phát',
      description: 'Gây ra 80 đòn đánh Bạo Kích (Critical Hit) lên kẻ thù.',
      icon: '💢',
      eventType: 'ON_CRIT_HIT',
      targetValue: 80,
      reward: { gold: 1500, shards: 18, exp: 950 }
    },
    {
      id: 'bounty_flawless_floor',
      title: 'Thân Pháp Vô Vết',
      description: 'Hoàn thành 1 tầng Tháp Vô Tận mà không mất giọt máu nào.',
      icon: '🛡️',
      eventType: 'ON_FLAWLESS_FLOOR',
      targetValue: 1,
      reward: { gold: 3500, shards: 45, exp: 2500 }
    },
    {
      id: 'bounty_spend_gold_shop',
      title: 'Đầu Tư Kỷ Nguyên',
      description: 'Tiêu xài ít nhất 5.000 Vàng tại Cửa Hàng Thời Không.',
      icon: '💰',
      eventType: 'ON_GOLD_SPENT',
      targetValue: 5000,
      reward: { gold: 1000, shards: 40, exp: 1200 }
    },
    {
      id: 'bounty_freeze_enemies',
      title: 'Đông Cứng Thời Gian',
      description: 'Làm chậm hoặc đóng băng kẻ địch tổng cộng 60 lần.',
      icon: '❄️',
      eventType: 'ON_ENEMY_FROZEN',
      targetValue: 60,
      reward: { gold: 1700, shards: 20, exp: 1050 }
    },
    {
      id: 'bounty_past_era_purify',
      title: 'Thanh Tẩy Kỷ Quá Khứ',
      description: 'Hạ gục 50 quái vật thuộc Kỷ Nguyên Quá Khứ.',
      icon: '🦖',
      eventType: 'ON_PAST_MOB_KILLED',
      targetValue: 50,
      reward: { gold: 1900, shards: 22, exp: 1250 }
    },
    {
      id: 'bounty_future_mech_destroy',
      title: 'Hủy Diệt Cỗ Máy Tương Lai',
      description: 'Hạ gục 50 cỗ máy Cyber hoặc Drone thuộc Kỷ Nguyên Tương Lai.',
      icon: '🤖',
      eventType: 'ON_FUTURE_MOB_KILLED',
      targetValue: 50,
      reward: { gold: 1900, shards: 22, exp: 1250 }
    },
    {
      id: 'bounty_high_blessing_find',
      title: 'Phước Lành Vĩ Đại',
      description: 'Chọn được ít nhất 1 Bùa Lợi bậc Legendary hoặc Divine.',
      icon: '🌟',
      eventType: 'ON_HIGH_BLESSING_CHOSEN',
      targetValue: 1,
      reward: { gold: 3000, shards: 40, exp: 2000 }
    }
  ];

  /**
   * ========================================================================
   * PHẦN 3: BỘ MÁY THỬ THÁCH HẰNG NGÀY (DAILY BOUNTIES ENGINE)
   * ========================================================================
   */
  if (AbyssAndBountiesManager) {
    Object.assign(AbyssAndBountiesManager.prototype, {
      _initDailyBounties() {
        const todayKey = this._getTodayDateString();
        this.dailyBountiesState.currentDateKey = todayKey;

        const storageKey = 'chrono_daily_bounties_' + todayKey;
        const saved = localStorage.getItem(storageKey);

        if (saved) {
          try {
            this.dailyBountiesState.activeBounties = JSON.parse(saved);
          } catch (e) {
            this._rollDailyBountiesByDate(todayKey);
          }
        } else {
          this._rollDailyBountiesByDate(todayKey);
        }
      },

      _getTodayDateString() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      },

      _rollDailyBountiesByDate(dateKey) {
        let seed = 0;
        for (let i = 0; i < dateKey.length; i++) {
          seed = ((seed << 5) - seed) + dateKey.charCodeAt(i);
          seed |= 0;
        }
        seed = Math.abs(seed);

        const poolCopy = [...DAILY_BOUNTIES_POOL];
        const selected = [];

        for (let i = 0; i < DAILY_BOUNTY_COUNT; i++) {
          const pickIdx = (seed + i * 11) % poolCopy.length;
          const item = poolCopy.splice(pickIdx, 1)[0];

          selected.push({
            id: item.id,
            title: item.title,
            description: item.description,
            icon: item.icon,
            eventType: item.eventType,
            currentValue: 0,
            targetValue: item.targetValue,
            reward: item.reward,
            isCompleted: false,
            isClaimed: false
          });
        }

        this.dailyBountiesState.activeBounties = selected;
        this._saveDailyBounties();
      },

      _saveDailyBounties() {
        const key = 'chrono_daily_bounties_' + this.dailyBountiesState.currentDateKey;
        localStorage.setItem(key, JSON.stringify(this.dailyBountiesState.activeBounties));
      },

      triggerBountyEvent(eventType, amount = 1) {
        const todayKey = this._getTodayDateString();
        if (todayKey !== this.dailyBountiesState.currentDateKey) {
          this._initDailyBounties();
        }

        let changed = false;
        this.dailyBountiesState.activeBounties.forEach(b => {
          if (!b.isCompleted && b.eventType === eventType) {
            b.currentValue = Math.min(b.targetValue, b.currentValue + amount);
            changed = true;

            if (b.currentValue >= b.targetValue) {
              b.isCompleted = true;
              if (window.Game.UI && window.Game.UI.showToast) {
                window.Game.UI.showToast(`🎯 HOÀN THÀNH NHIỆM VỤ: ${b.title}!`);
              }
            }
          }
        });

        if (changed) {
          this._saveDailyBounties();
          this.renderDailyBountiesDOM();
        }
      },

      claimBountyReward(bountyId) {
        const bounty = this.dailyBountiesState.activeBounties.find(b => b.id === bountyId);
        if (!bounty || !bounty.isCompleted || bounty.isClaimed) return;

        const state = window.Game.state;
        if (!state) return;

        state.gold = (state.gold || 0) + bounty.reward.gold;
        state.timeShards = (state.timeShards || 0) + bounty.reward.shards;
        if (window.Game.Systems && typeof window.Game.Systems.addExp === 'function') {
          window.Game.Systems.addExp(bounty.reward.exp);
        }

        bounty.isClaimed = true;
        this._saveDailyBounties();

        if (window.Game.UI && window.Game.UI.showToast) {
          window.Game.UI.showToast(`🎁 ĐÃ NHẬN: +${bounty.reward.gold}G, +${bounty.reward.shards}💎, +${bounty.reward.exp} EXP!`);
        }

        this.renderDailyBountiesDOM();
      },

      renderDailyBountiesDOM() {
        const container = document.getElementById('daily-bounties-list');
        if (!container) return;

        const bounties = this.dailyBountiesState.activeBounties;
        container.innerHTML = bounties.map(b => {
          const pct = Math.min(100, Math.floor((b.currentValue / b.targetValue) * 100));
          let btnHtml = '';

          if (b.isClaimed) {
            btnHtml = `<button type="button" class="btn-action" style="background: rgba(255,255,255,0.1); color: #888; border: none; cursor: default;" disabled>ĐÃ NHẬN</button>`;
          } else if (b.isCompleted) {
            btnHtml = `<button type="button" class="btn-action" style="background: linear-gradient(135deg, #00f2fe, #4facfe); color: #050811; font-weight: bold;" onclick="Game.AbyssAndBounties.claimBountyReward('${b.id}')">NHẬN THƯỞNG</button>`;
          } else {
            btnHtml = `<span style="font-size: 12px; color: #94a3b8; font-weight: bold;">${b.currentValue}/${b.targetValue}</span>`;
          }

          return `
            <div style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 12px; margin-bottom: 10px; display: flex; align-items: center; gap: 12px;">
              <div style="font-size: 26px;">${b.icon}</div>
              <div style="flex: 1;">
                <div style="font-weight: bold; color: #fff; font-size: 14px;">${b.title}</div>
                <div style="font-size: 11px; color: #94a3b8; margin: 2px 0 6px 0;">${b.description}</div>
                <div style="width: 100%; height: 5px; background: rgba(0,0,0,0.4); border-radius: 3px; overflow: hidden;">
                  <div style="width: ${pct}%; height: 100%; background: #00f2fe;"></div>
                </div>
              </div>
              <div style="text-align: right; min-width: 90px;">
                <div style="font-size: 11px; color: #facc15; font-weight: bold; margin-bottom: 4px;">
                  +${b.reward.gold}G | +${b.reward.shards}💎
                </div>
                ${btnHtml}
              </div>
            </div>
          `;
        }).join('');
      }
    });
  }

  // Khởi động hệ thống sau khi cả hai file đã nạp đầy đủ phương thức lên prototype
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (window.Game.AbyssAndBounties) window.Game.AbyssAndBounties.init();
    });
  } else {
    if (window.Game.AbyssAndBounties) window.Game.AbyssAndBounties.init();
  }

})(window);