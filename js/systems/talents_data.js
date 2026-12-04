/**
 * ============================================================================
 * TRÒ CHƠI: KẺ DU HÀNH THỜI KHÔNG (TIME TRAVELER ACTION RPG)
 * FILE: js/systems/talents_data.js (Dữ liệu cấu hình tĩnh Thiên Phú, Danh Hiệu, Kỹ Năng & Tinh Linh)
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

    const TalentsData = {
        // ====================================================================
        // I. CẤU HÌNH BẢNG THIÊN PHÚ (PASSIVE TALENT TREE CONFIG - 24 TALENTS)
        // ====================================================================
        TALENT_BRANCHES: {
            BERSERK: 'berserk',
            BULWARK: 'bulwark',
            UTILITY: 'utility'
        },

        TALENTS_CONFIG: {
            // ----------------------------------------------------------------
            // NHÁNH 1: CUỒNG CHIẾN (BERSERK) - 8 NÚT THIÊN PHÚ
            // ----------------------------------------------------------------
            berserk_strike: {
                id: 'berserk_strike',
                branch: 'berserk',
                name: 'Cuồng Lực Khởi Nguyên',
                icon: '⚔️',
                tier: 1,
                maxLevel: 5,
                costGoldPerLevel: 350,
                costShardsPerLevel: 0,
                costMultiplier: 1.55,
                requires: null,
                statsPerLevel: { meleeDamagePercent: 3, rangedDamagePercent: 2 },
                description: 'Tăng sát thương cận chiến +3% và bắn xa +2% mỗi cấp.'
            },
            berserk_keen_edge: {
                id: 'berserk_keen_edge',
                branch: 'berserk',
                name: 'Lưỡi Kiếm Sắc Bén',
                icon: '🗡️',
                tier: 2,
                maxLevel: 5,
                costGoldPerLevel: 600,
                costShardsPerLevel: 1,
                costMultiplier: 1.6,
                requires: 'berserk_strike',
                reqLevel: 3,
                statsPerLevel: { critRate: 0.02 }, // +2% Crit Rate
                description: 'Gia tăng tỉ lệ đòn đánh chí mạng +2% mỗi cấp.'
            },
            berserk_lethal_precision: {
                id: 'berserk_lethal_precision',
                branch: 'berserk',
                name: 'Khai Sơn Trảm Thần',
                icon: '💥',
                tier: 2,
                maxLevel: 5,
                costGoldPerLevel: 750,
                costShardsPerLevel: 1,
                costMultiplier: 1.65,
                requires: 'berserk_strike',
                reqLevel: 3,
                statsPerLevel: { critDamage: 0.08 }, // +8% Crit Damage
                description: 'Gia tăng sát thương bạo kích chí mạng +8% mỗi cấp.'
            },
            berserk_blood_frenzy: {
                id: 'berserk_blood_frenzy',
                branch: 'berserk',
                name: 'Cuồng Nộ Huyết Sắc',
                icon: '🩸',
                tier: 3,
                maxLevel: 5,
                costGoldPerLevel: 1100,
                costShardsPerLevel: 2,
                costMultiplier: 1.7,
                requires: 'berserk_keen_edge',
                reqLevel: 3,
                statsPerLevel: { lifeStealPercent: 0.8 }, // +0.8% hút máu
                description: 'Hồi phục máu bằng 0.8% sát thương cận chiến gây ra mỗi cấp.'
            },
            berserk_armor_crush: {
                id: 'berserk_armor_crush',
                branch: 'berserk',
                name: 'Kình Lực Phá Giáp',
                icon: '🛡️💥',
                tier: 3,
                maxLevel: 5,
                costGoldPerLevel: 1300,
                costShardsPerLevel: 2,
                costMultiplier: 1.75,
                requires: 'berserk_lethal_precision',
                reqLevel: 3,
                statsPerLevel: { armorPenetrationPercent: 6 }, // Bỏ qua 6% giáp
                description: 'Tấn công bỏ qua 6% giáp và lá chắn phản kháng của quái vật mỗi cấp.'
            },
            berserk_overcharge_slash: {
                id: 'berserk_overcharge_slash',
                branch: 'berserk',
                name: 'Trảm Kích Quá Tải',
                icon: '⚡',
                tier: 4,
                maxLevel: 5,
                costGoldPerLevel: 1900,
                costShardsPerLevel: 3,
                costMultiplier: 1.8,
                requires: 'berserk_blood_frenzy',
                reqLevel: 4,
                statsPerLevel: { swordWaveSpeedPercent: 5, swordWaveDamagePercent: 6 },
                description: 'Tăng tốc độ bay của kiếm khí +5% và sát thương kiếm khí +6% mỗi cấp.'
            },
            berserk_furious_counter: {
                id: 'berserk_furious_counter',
                branch: 'berserk',
                name: 'Phản Đòn Cuồng Bạo',
                icon: '🥋',
                tier: 4,
                maxLevel: 5,
                costGoldPerLevel: 2200,
                costShardsPerLevel: 3,
                costMultiplier: 1.8,
                requires: 'berserk_armor_crush',
                reqLevel: 4,
                statsPerLevel: { parryReflectBonusPercent: 12, parryRageGain: 2 },
                description: 'Phản đạn cận chiến gây thêm +12% sát thương và tăng +2 Nộ khi Parry thành công.'
            },
            berserk_god_of_slaughter: {
                id: 'berserk_god_of_slaughter',
                branch: 'berserk',
                name: 'Đồ Thần Thức Tỉnh (Apex)',
                icon: '👑⚔️',
                tier: 5,
                maxLevel: 1,
                costGoldPerLevel: 8000,
                costShardsPerLevel: 15,
                costMultiplier: 1.0,
                requires: 'berserk_overcharge_slash',
                reqLevel: 5,
                statsPerLevel: { executeThreshold: 0.15, slaughterBonusAttack: 25 },
                description: 'Kết liễu quái vật lập tức nếu máu dưới 15%; nhận vĩnh viễn +25 Công lực cơ bản.'
            },

            // ----------------------------------------------------------------
            // NHÁNH 2: PHÁO ĐÀI THỜI KHÔNG (BULWARK) - 8 NÚT THIÊN PHÚ
            // ----------------------------------------------------------------
            bulwark_reinforcement: {
                id: 'bulwark_reinforcement',
                branch: 'bulwark',
                name: 'Cường Hóa Sinh Thể',
                icon: '❤️',
                tier: 1,
                maxLevel: 5,
                costGoldPerLevel: 350,
                costShardsPerLevel: 0,
                costMultiplier: 1.55,
                requires: null,
                statsPerLevel: { maxHpBonus: 40 },
                description: 'Tăng lượng Máu Tối Đa vĩnh viễn +40 điểm mỗi cấp.'
            },
            bulwark_quantum_plating: {
                id: 'bulwark_quantum_plating',
                branch: 'bulwark',
                name: 'Giáp Lượng Tử Bất Hoại',
                icon: '🛡️',
                tier: 2,
                maxLevel: 5,
                costGoldPerLevel: 600,
                costShardsPerLevel: 1,
                costMultiplier: 1.6,
                requires: 'bulwark_reinforcement',
                reqLevel: 3,
                statsPerLevel: { maxShieldBonus: 30, baseArmor: 3 },
                description: 'Gia tăng Khiên Năng Lượng Tối Đa +30 và Giáp Cơ Bản +3 mỗi cấp.'
            },
            bulwark_chrono_pulse: {
                id: 'bulwark_chrono_pulse',
                branch: 'bulwark',
                name: 'Xung Nhịp Hồi Phục',
                icon: '💖',
                tier: 2,
                maxLevel: 5,
                costGoldPerLevel: 750,
                costShardsPerLevel: 1,
                costMultiplier: 1.65,
                requires: 'bulwark_reinforcement',
                reqLevel: 3,
                statsPerLevel: { hpRegenPerSecond: 1.2 },
                description: 'Hồi phục Máu tự nhiên +1.2 HP mỗi giây.'
            },
            bulwark_shockwave_barrier: {
                id: 'bulwark_shockwave_barrier',
                branch: 'bulwark',
                name: 'Màng Phản Xạ Sấm Sét',
                icon: '🌐⚡',
                tier: 3,
                maxLevel: 5,
                costGoldPerLevel: 1100,
                costShardsPerLevel: 2,
                costMultiplier: 1.7,
                requires: 'bulwark_quantum_plating',
                reqLevel: 3,
                statsPerLevel: { thornReflectDamagePercent: 8 },
                description: 'Phản đòn lại 8% sát thương nhận vào dạng sốc điện diện rộng mỗi cấp.'
            },
            bulwark_iron_will: {
                id: 'bulwark_iron_will',
                branch: 'bulwark',
                name: 'Ý Chí Thiết Giáp',
                icon: '🗿',
                tier: 3,
                maxLevel: 5,
                costGoldPerLevel: 1300,
                costShardsPerLevel: 2,
                costMultiplier: 1.75,
                requires: 'bulwark_chrono_pulse',
                reqLevel: 3,
                statsPerLevel: { damageReductionPercent: 3.5 },
                description: 'Giảm 3.5% mọi sát thương nhận vào từ kẻ thù mỗi cấp.'
            },
            bulwark_shield_burst: {
                id: 'bulwark_shield_burst',
                branch: 'bulwark',
                name: 'Xung Kích Vỡ Khiên',
                icon: '💥🛡️',
                tier: 4,
                maxLevel: 5,
                costGoldPerLevel: 1900,
                costShardsPerLevel: 3,
                costMultiplier: 1.8,
                requires: 'bulwark_shockwave_barrier',
                reqLevel: 4,
                statsPerLevel: { shieldBreakStunSeconds: 0.4, shieldBreakAoeDamage: 80 },
                description: 'Khi vỡ Khiên, phát nổ gây 80 sát thương và làm choáng kẻ địch xung quanh 0.4s.'
            },
            bulwark_last_bastion: {
                id: 'bulwark_last_bastion',
                branch: 'bulwark',
                name: 'Chiến Lũy Bất Diệt',
                icon: '🏰',
                tier: 4,
                maxLevel: 5,
                costGoldPerLevel: 2200,
                costShardsPerLevel: 3,
                costMultiplier: 1.8,
                requires: 'bulwark_iron_will',
                reqLevel: 4,
                statsPerLevel: { lowHpArmorBoostPercent: 10, lowHpDamageBoostPercent: 6 },
                description: 'Khi HP dưới 35%, tăng thêm 10% Giáp và 6% Sát thương mỗi cấp.'
            },
            bulwark_immortal_vessel: {
                id: 'bulwark_immortal_vessel',
                branch: 'bulwark',
                name: 'Bất Tử Thần Khu (Apex)',
                icon: '👑🛡️',
                tier: 5,
                maxLevel: 1,
                costGoldPerLevel: 8000,
                costShardsPerLevel: 15,
                costMultiplier: 1.0,
                requires: 'bulwark_last_bastion',
                reqLevel: 5,
                statsPerLevel: { cheatDeathCooldownSec: 150, cheatDeathInvulnerableSec: 3.0 },
                description: 'Ngăn chặn đòn đánh chí tử mỗi 150s, hồi ngay 40% Máu và bất tử trong 3.0 giây.'
            },

            // ----------------------------------------------------------------
            // NHÁNH 3: THẦN TỐC THU HOẠCH (UTILITY / GREED) - 8 NÚT THIÊN PHÚ
            // ----------------------------------------------------------------
            utility_swift_step: {
                id: 'utility_swift_step',
                branch: 'utility',
                name: 'Hành Bộ Phong Lôi',
                icon: '👟',
                tier: 1,
                maxLevel: 5,
                costGoldPerLevel: 350,
                costShardsPerLevel: 0,
                costMultiplier: 1.55,
                requires: null,
                statsPerLevel: { moveSpeedBonus: 8 },
                description: 'Gia tăng tốc độ chạy di chuyển +8 đơn vị mỗi cấp.'
            },
            utility_magnetic_field: {
                id: 'utility_magnetic_field',
                branch: 'utility',
                name: 'Từ Trường Thu Hoạch',
                icon: '🧲',
                tier: 2,
                maxLevel: 5,
                costGoldPerLevel: 600,
                costShardsPerLevel: 1,
                costMultiplier: 1.6,
                requires: 'utility_swift_step',
                reqLevel: 3,
                statsPerLevel: { magnetRadiusBonus: 66 }, // 120px + (5 * 66) = 450px Max Pickup Radius
                description: 'Mở rộng bán kính nam châm tự hút Vàng/EXP +66px (tối đa đạt 450px).'
            },
            utility_golden_fortune: {
                id: 'utility_golden_fortune',
                branch: 'utility',
                name: 'Kho Báu Vô Tận (Greed)',
                icon: '💰',
                tier: 2,
                maxLevel: 5,
                costGoldPerLevel: 750,
                costShardsPerLevel: 1,
                costMultiplier: 1.65,
                requires: 'utility_swift_step',
                reqLevel: 3,
                statsPerLevel: { doubleGoldExpChance: 0.06 }, // +6% tỉ lệ x2
                description: 'Tăng 6% tỉ lệ nhận gấp đôi (x2) Vàng và Điểm Kinh Nghiệm khi tiêu diệt quái.'
            },
            utility_chrono_acceleration: {
                id: 'utility_chrono_acceleration',
                branch: 'utility',
                name: 'Gia Tốc Thời Luân',
                icon: '⏳',
                tier: 3,
                maxLevel: 5,
                costGoldPerLevel: 1100,
                costShardsPerLevel: 2,
                costMultiplier: 1.7,
                requires: 'utility_magnetic_field',
                reqLevel: 3,
                statsPerLevel: { cooldownReductionPercent: 4 }, // -4% CD
                description: 'Giảm thời gian hồi chiêu tất cả kỹ năng chủ động thêm 4% mỗi cấp.'
            },
            utility_overdrive_engine: {
                id: 'utility_overdrive_engine',
                branch: 'utility',
                name: 'Động Cơ Quá Tải',
                icon: '🔥🏎️',
                tier: 3,
                maxLevel: 5,
                costGoldPerLevel: 1300,
                costShardsPerLevel: 2,
                costMultiplier: 1.75,
                requires: 'utility_golden_fortune',
                reqLevel: 3,
                statsPerLevel: { heatCooldownRateBonus: 10, dashCostRageDiscount: 2 },
                description: 'Tăng tốc độ làm nguội súng nhiệt +10/giây và giảm tiêu hao Nộ khi Lướt.'
            },
            utility_dimensional_stash: {
                id: 'utility_dimensional_stash',
                branch: 'utility',
                name: 'Túi Không Gian 4D',
                icon: '🎒💎',
                tier: 4,
                maxLevel: 5,
                costGoldPerLevel: 1900,
                costShardsPerLevel: 3,
                costMultiplier: 1.8,
                requires: 'utility_chrono_acceleration',
                reqLevel: 4,
                statsPerLevel: { bonusShardDropChance: 0.05, orbSpawnMultiplier: 1.1 },
                description: 'Tăng 5% tỉ lệ quái thường rơi Mảnh Thời Không 💎 và +10% tần suất xuất hiện Ngọc Hộ Mệnh.'
            },
            utility_time_dilator: {
                id: 'utility_time_dilator',
                branch: 'utility',
                name: 'Khuếch Đại Giãn Cách',
                icon: '🌀⌛',
                tier: 4,
                maxLevel: 5,
                costGoldPerLevel: 2200,
                costShardsPerLevel: 3,
                costMultiplier: 1.8,
                requires: 'utility_overdrive_engine',
                reqLevel: 4,
                statsPerLevel: { freezeDurationBonusSec: 0.35, slowEffectBoostPercent: 8 },
                description: 'Kéo dài thời gian đóng băng quái +0.35s và tăng hiệu ứng làm chậm thêm 8%.'
            },
            utility_singularity_reaper: {
                id: 'utility_singularity_reaper',
                branch: 'utility',
                name: 'Thu Hoạch Lỗ Đen (Apex)',
                icon: '👑🕳️',
                tier: 5,
                maxLevel: 1,
                costGoldPerLevel: 8000,
                costShardsPerLevel: 15,
                costMultiplier: 1.0,
                requires: 'utility_dimensional_stash',
                reqLevel: 5,
                statsPerLevel: { globalVacuumEvery20s: true, allItemBuffDurationSec: 4 },
                description: 'Mỗi 20 giây phát một sóng hấp dẫn hút toàn bộ vật phẩm trên toàn bản đồ về người chơi.'
            }
        },

        // ====================================================================
        // II. CẤU HÌNH DANH HIỆU THỰC CHIẾN (EQUIPPABLE TITLES - 15 TITLES)
        // ====================================================================
        TITLES_CONFIG: {
            title_swordmaster: {
                id: 'title_swordmaster',
                name: 'Bậc Thầy Kiếm Khí',
                icon: '🗡️✨',
                color: '#00e5ff',
                rarity: 'RARE',
                auraType: 'cyan_blades',
                reqDescription: 'Chém trúng 800 đòn cận chiến bằng Cyber Sword hoặc Lưỡi Hái Hư Không.',
                stats: { meleeDamagePercent: 5, swordWaveSpeedPercent: 10 },
                checkUnlock: function (stats) {
                    return (stats.totalMeleeHits || 0) >= 800;
                }
            },
            title_parry_god: {
                id: 'title_parry_god',
                name: 'Kẻ Phản Đòn Siêu Việt',
                icon: '⚔️🛡️',
                color: '#ffea00',
                rarity: 'EPIC',
                auraType: 'golden_sparks',
                reqDescription: 'Thực hiện thành công 100 lần Phản Đòn (Parry) đạn đạo của quái vật.',
                stats: { parryDamageBonusPercent: 50, parryRageGain: 4 },
                checkUnlock: function (stats) {
                    return (stats.totalParries || 0) >= 100;
                }
            },
            title_blood_reaper: {
                id: 'title_blood_reaper',
                name: 'Huyết Nguyệt Tử Thần',
                icon: '🩸🌙',
                color: '#ff1744',
                rarity: 'EPIC',
                auraType: 'crimson_mist',
                reqDescription: 'Tiêu diệt 1.500 quái vật bằng vũ khí Lưỡi Hái Hư Không.',
                stats: { lifeStealPercent: 4, scytheRadiusPercent: 20 },
                checkUnlock: function (stats) {
                    return (stats.killsWithScythe || 0) >= 1500;
                }
            },
            title_speed_phantom: {
                id: 'title_speed_phantom',
                name: 'Bóng Ma Tốc Độ',
                icon: '⚡👻',
                color: '#76ff03',
                rarity: 'RARE',
                auraType: 'wind_afterimages',
                reqDescription: 'Thực hiện 200 cú lướt né đòn hoàn hảo ngay trước khi trúng đạn.',
                stats: { moveSpeedPercent: 10, perfectDodgeRageGain: 15 },
                checkUnlock: function (stats) {
                    return (stats.perfectDodges || 0) >= 200;
                }
            },
            title_iron_fortress: {
                id: 'title_iron_fortress',
                name: 'Pháo Đài Bất Hoại',
                icon: '🏰⚡',
                color: '#2979ff',
                rarity: 'EPIC',
                auraType: 'electric_shield',
                reqDescription: 'Chịu đựng hơn 50.000 tổng sát thương mà không gục ngã.',
                stats: { maxShieldPercent: 20, reflectLightningDamage: 45 },
                checkUnlock: function (stats) {
                    return (stats.totalDamageTaken || 0) >= 50000;
                }
            },
            title_chrono_lord: {
                id: 'title_chrono_lord',
                name: 'Chúa Tể Thời Không',
                icon: '👑⌛',
                color: '#d500f9',
                rarity: 'LEGENDARY',
                auraType: 'quantum_halo',
                reqDescription: 'Đánh bại Chúa Tể Thời Gian Chrono Lord ở cả 3 kỷ nguyên Thời Gian.',
                stats: { allStatsPercent: 12, timeFreezeDurationSec: 1.0 },
                checkUnlock: function (stats) {
                    return (stats.bossChronoKills || 0) >= 3;
                }
            },
            title_sniper_elite: {
                id: 'title_sniper_elite',
                name: 'Xạ Thủ Lượng Tử',
                icon: '🎯🔫',
                color: '#00e676',
                rarity: 'RARE',
                auraType: 'laser_crosshair',
                reqDescription: 'Bắn trúng 1.200 viên đạn Laser tầm xa trên cự ly 300px.',
                stats: { rangedDamagePercent: 8, laserPierceChance: 0.25 },
                checkUnlock: function (stats) {
                    return (stats.longRangeLaserHits || 0) >= 1200;
                }
            },
            title_demolition_expert: {
                id: 'title_demolition_expert',
                name: 'Chuyên Gia Oanh Tạc',
                icon: '💣🔥',
                color: '#ff9100',
                rarity: 'RARE',
                auraType: 'ember_flames',
                reqDescription: 'Tiêu diệt đồng thời 10 quái vật trong một phát bắn Chrono Cannon 30 lần.',
                stats: { cannonAoeRadiusPercent: 18, cannonBurnDamagePercent: 15 },
                checkUnlock: function (stats) {
                    return (stats.multiKillsCannon || 0) >= 30;
                }
            },
            title_greed_incarnate: {
                id: 'title_greed_incarnate',
                name: 'Đại Phú Hào Thời Gian',
                icon: '💰💎',
                color: '#ffd700',
                rarity: 'EPIC',
                auraType: 'gold_glitter',
                reqDescription: 'Tích lũy tổng cộng 200.000 Vàng và 500 Mảnh Thời Không trong suốt hành trình.',
                stats: { goldDropMultiplier: 1.35, expDropMultiplier: 1.25 },
                checkUnlock: function (stats) {
                    return (stats.lifetimeGold || 0) >= 200000 && (stats.lifetimeShards || 0) >= 500;
                }
            },
            title_abyss_slayer: {
                id: 'title_abyss_slayer',
                name: 'Kẻ Chinh Phục Vực Thẳm',
                icon: '🔱🌌',
                color: '#e040fb',
                rarity: 'LEGENDARY',
                auraType: 'void_portal_swirl',
                reqDescription: 'Vượt qua Tầng 50 trong Chế Độ Vực Thẳm (Abyss Mode).',
                stats: { damageToBossesPercent: 15, abyssResistancePercent: 20 },
                checkUnlock: function (stats) {
                    return (stats.maxAbyssFloor || 0) >= 50;
                }
            },
            title_mini_boss_nemesis: {
                id: 'title_mini_boss_nemesis',
                name: 'Khắc Tinh Thủ Lĩnh',
                icon: '💀🏆',
                color: '#ff5252',
                rarity: 'RARE',
                auraType: 'skull_sigil',
                reqDescription: 'Hạ gục tổng cộng 60 Mini-Boss (Cự Thạch, Mẫu Hoàng, Chiến Giáp).',
                stats: { damageToMiniBossPercent: 22, miniBossLootChance: 0.3 },
                checkUnlock: function (stats) {
                    return (stats.totalMiniBossKills || 0) >= 60;
                }
            },
            title_untouchable: {
                id: 'title_untouchable',
                name: 'Tuyệt Đối Vô Thương',
                icon: '🕊️💫',
                color: '#ffffff',
                rarity: 'LEGENDARY',
                auraType: 'prismatic_feather',
                reqDescription: 'Hoàn thành một đợt sóng quái vật kéo dài 3 phút mà không dính đòn nào.',
                stats: { evasionChance: 0.12, moveSpeedPercent: 8 },
                checkUnlock: function (stats) {
                    return (stats.flawlessSurvivals || 0) >= 1;
                }
            },
            title_berserker_king: {
                id: 'title_berserker_king',
                name: 'Cuồng Đế Diệt Thế',
                icon: '👹🔥',
                color: '#ff3d00',
                rarity: 'LEGENDARY',
                auraType: 'berserk_flame_pillar',
                reqDescription: 'Duy trì thanh Nộ đầy (100 Rage) liên tục trong hơn 45 giây chiến đấu.',
                stats: { attackSpeedPercent: 15, critRate: 0.08, critDamage: 0.25 },
                checkUnlock: function (stats) {
                    return (stats.rageMaxTimeRecord || 0) >= 45;
                }
            },
            title_pet_whisperer: {
                id: 'title_pet_whisperer',
                name: 'Bậc Thầy Tinh Linh',
                icon: '🧚‍♂️✨',
                color: '#18ffff',
                rarity: 'RARE',
                auraType: 'fairy_dust',
                reqDescription: 'Tiến hóa Tinh Linh Thời Không đạt cấp Bậc 3 Tối Thượng.',
                stats: { petAttackCooldownDiscountPercent: 25, petShieldBoostPercent: 30 },
                checkUnlock: function (stats) {
                    return (window.Game.state && window.Game.state.petEvolutionStage >= 3);
                }
            },
            title_time_paradox: {
                id: 'title_time_paradox',
                name: 'Nghịch Lý Bất Hoại',
                icon: '⌛⚛️',
                color: '#651fff',
                rarity: 'MYTHIC',
                auraType: 'quantum_singularity',
                reqDescription: 'Kích hoạt Quantum Rewind (Tua Lại Thời Gian) cứu sống bản thân 50 lần.',
                stats: { quantumRewindHealBonusPercent: 25, cooldownReductionPercent: 10 },
                checkUnlock: function (stats) {
                    return (stats.quantumRewindSaves || 0) >= 50;
                }
            }
        },

        // ====================================================================
        // III. CẤU HÌNH NHÁNH KỸ NĂNG NHÂN VẬT (CHARACTER SKILLS III.1 -> III.10)
        // ====================================================================
        SKILLS_CONFIG: {
            skill_time_clone: {
                id: 'skill_time_clone',
                slotIndex: 1,
                name: 'Phân Thân Thời Gian',
                characterReq: 'time_traveler',
                icon: '👥⏳',
                goldCost: 2000,
                shardsCost: 5,
                description: 'Khi lướt tạo ra 1 bóng ảnh quá khứ tồn tại 1.8s, gây 85% sát thương kiếm khí diện rộng.',
                effectKey: 'hasTimeClone'
            },
            skill_vampiric_vortex: {
                id: 'skill_vampiric_vortex',
                slotIndex: 2,
                name: 'Bão Từ Hút Máu',
                characterReq: 'time_traveler',
                icon: '🌀🩸',
                goldCost: 2800,
                shardsCost: 8,
                description: 'Cơn bão thời gian hút quái vào tâm trong bán kính 250px và hồi 3% lượng máu theo sát thương.',
                effectKey: 'vampiricStorm'
            },
            skill_eternal_stasis: {
                id: 'skill_eternal_stasis',
                slotIndex: 3,
                name: 'Vùng Ngưng Đọng Vĩnh Cửu',
                characterReq: 'time_traveler',
                icon: '🛑❄️',
                goldCost: 3500,
                shardsCost: 12,
                description: 'Vùng đóng băng thời gian làm nứt toác không gian, gây thêm 25% sát thương chuẩn khi tan biến.',
                effectKey: 'eternalStasisCrack'
            },
            skill_multi_blink: {
                id: 'skill_multi_blink',
                slotIndex: 4,
                name: 'Tốc Biến Đa Tầng',
                characterReq: 'shadow_assassin',
                icon: '⚡🗡️',
                goldCost: 2200,
                shardsCost: 6,
                description: 'Có thể lướt liên tiếp 2 lần không tốn thể lực; phi tiêu Shuriken quay về gây thêm 65% sát thương.',
                effectKey: 'multiBlinkShuriken'
            },
            skill_speed_execution: {
                id: 'skill_speed_execution',
                slotIndex: 5,
                name: 'Án Tử Tốc Độ',
                characterReq: 'shadow_assassin',
                icon: '💀💨',
                goldCost: 3200,
                shardsCost: 10,
                description: 'Đột kích từ sau lưng quái vật sẽ chắc chắn chí mạng 100% và tăng tốc chạy +30% trong 2s.',
                effectKey: 'speedExecutionBackstab'
            },
            skill_shockwave_fortress: {
                id: 'skill_shockwave_fortress',
                slotIndex: 6,
                name: 'Pháo Đài Xung Kích',
                characterReq: 'iron_juggernaut',
                icon: '🛡️💥',
                goldCost: 2500,
                shardsCost: 7,
                description: 'Kích hoạt Pháo Đài đẩy lùi mọi đạn đạo xung quanh và hồi phục ngay lập tức +8 Khiên năng lượng.',
                effectKey: 'fortressPulseShield'
            },
            skill_rapid_rage_surge: {
                id: 'skill_rapid_rage_surge',
                slotIndex: 7,
                name: 'Hồi Nộ Thần Tốc',
                characterReq: 'iron_juggernaut',
                icon: '🔥⚡',
                goldCost: 3000,
                shardsCost: 9,
                description: 'Nhận sát thương hồi thêm +4 điểm Nộ; khi đầy Nộ đòn chém gây nổ lan diện rộng 140px.',
                effectKey: 'rapidRageExplosion'
            },
            skill_thunder_shield_ring: {
                id: 'skill_thunder_shield_ring',
                slotIndex: 8,
                name: 'Vòng Bảo Hộ Sấm Sét',
                characterReq: 'all',
                icon: '⚡🌐',
                goldCost: 4000,
                shardsCost: 14,
                description: 'Tạo 3 viên ngọc lôi điện bay quanh người chơi chặn 3 đòn bắn xa mỗi 20s.',
                effectKey: 'thunderOrbDefense'
            },
            skill_deep_ground_slam: {
                id: 'skill_deep_ground_slam',
                slotIndex: 9,
                name: 'Chấn Động Đất Sâu',
                characterReq: 'all',
                icon: '🌋🔨',
                goldCost: 4500,
                shardsCost: 16,
                description: 'Đòn đánh thứ 3 của vũ khí cận chiến nện nứt mặt đất làm choáng mọi quái vật trong 1.5s.',
                effectKey: 'groundSlamStun'
            },
            skill_quantum_resurrection: {
                id: 'skill_quantum_resurrection',
                slotIndex: 10,
                name: 'Hồi Sinh Lượng Tử',
                characterReq: 'all',
                icon: '⚛️✨',
                goldCost: 7000,
                shardsCost: 25,
                description: 'Cho phép nhân vật hồi sinh tại chỗ 1 lần trong mỗi lượt chơi với 100% Máu và 100% Khiên.',
                effectKey: 'quantumResurrectReady'
            }
        },

        // ====================================================================
        // IV. TIẾN HÓA TINH LINH (PET EVOLUTION & LOOT COMPANION - V.1, V.2)
        // ====================================================================
        PET_EVOLUTION_STAGES: [
            {
                stage: 1,
                name: 'Tinh Linh Thời Gian - Ấu Thể',
                icon: '🧚',
                goldCost: 0,
                shardsCost: 0,
                description: 'Theo sát chủ nhân, hỗ trợ hồi máu nhỏ (+6 HP/6s) và bắn tia sáng làm chậm kẻ địch gần.',
                features: {
                    baseHeal: 6,
                    healIntervalSec: 6,
                    slowAura: true,
                    hasShieldProjection: false,
                    lootCompanion: false,
                    lootDistance: 160
                }
            },
            {
                stage: 2,
                name: 'Tinh Linh Thời Không - Vệ Binh Lượng Tử',
                icon: '🧚‍♂️🛡️',
                goldCost: 5000,
                shardsCost: 20,
                description: 'Học kỹ năng [Phóng Khiên Lượng Tử]: Tạo lá chắn hấp thụ 120 sát thương cho người chơi mỗi 15s.',
                features: {
                    baseHeal: 12,
                    healIntervalSec: 5,
                    slowAura: true,
                    hasShieldProjection: true,
                    shieldAmount: 120,
                    shieldCooldownSec: 15,
                    lootCompanion: false,
                    lootDistance: 240
                }
            },
            {
                stage: 3,
                name: 'Tinh Linh Thời Vũ - Thần Thú Đồng Hành (Apex)',
                icon: '👑🧚✨',
                goldCost: 12000,
                shardsCost: 50,
                description: 'Mở khóa [Loot Companion]: Tự động bay tách rời chủ nhân, nhặt đồ và ngọc ở xa mép màn hình.',
                features: {
                    baseHeal: 25,
                    healIntervalSec: 4,
                    slowAura: true,
                    hasShieldProjection: true,
                    shieldAmount: 250,
                    shieldCooldownSec: 12,
                    lootCompanion: true,
                    lootDistance: 650,
                    petFlySpeed: 420
                }
            }
        ]
    };

    // Gắn toàn bộ dữ liệu vào window.Game.TalentsAndTitles và alias window.Game.TalentsData
    Object.assign(window.Game.TalentsAndTitles, TalentsData);
    window.Game.TalentsData = TalentsData;
})();