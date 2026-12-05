import Phaser from 'phaser';
import { AssetLoader } from '../systems/AssetLoader';
import { MultiplayerClient } from '../systems/MultiplayerClient';
import { CLASS_DEFS } from '../types/gameTypes';
import type { ClassId, GameItem, QuestStep } from '../types/gameTypes';

type Dir4 = 'up' | 'down' | 'left' | 'right';

export interface MonsterEntity {
  sprite: Phaser.GameObjects.Sprite;
  texKey: string;
  hpBar: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  label: string;
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  isBoss: boolean;
  atkCd: number;
}

interface LootEntity {
  sprite: Phaser.GameObjects.Sprite;
  item: GameItem;
}

export class WorldScene extends Phaser.Scene {
  public playerClass: ClassId = 'vanguard';
  public level: number = 1;
  public exp: number = 0;
  public nextExp: number = 100;
  public hp: number = 220;
  public maxHp: number = 220;
  public mp: number = 100;
  public maxMp: number = 100;
  public scrap: number = 120;

  public stats = { str: 14, dex: 10, vit: 12, int: 8 };
  public inventory: GameItem[] = [];
  public equipped: { weapon: GameItem | null; armor: GameItem | null } = { weapon: null, armor: null };
  public lockedMonster: MonsterEntity | null = null;

  public mpClient!: MultiplayerClient;
  private remoteSprites: Map<string, { sprite: Phaser.GameObjects.Sprite; label: Phaser.GameObjects.Text }> = new Map();
  private netSyncTimer: number = 0;

  public activeQuest: QuestStep = {
    id: 'msq_1',
    title: 'The Graft-Blight',
    npcId: 'cmdr_kane',
    type: 'talk',
    targetCount: 1,
    progress: 0,
    objective: 'Speak with Cmdr. Kane near the Sector Gate.',
    rewardExp: 60,
    rewardScrap: 80,
    dialogue: [
      { speaker: 'Cmdr. Kane', text: 'HEPHAESTUS-9 turned the sanctuary ruins into a hunting ground. Surgical drones are harvesting survivors east of the portal.' },
      { speaker: 'Cmdr. Kane', text: 'Your Scrap-Hound will auto-collect cores from the fallen. Purge 8 Grafted Husks in the contaminated woods!' }
    ]
  };

  private player!: Phaser.GameObjects.Sprite;
  private facingDir: Dir4 = 'down';
  private isAttacking: boolean = false;
  private pet!: Phaser.GameObjects.Sprite;
  private targetRing!: Phaser.GameObjects.Graphics;
  private npcs: { id: string; name: string; sprite: Phaser.GameObjects.Sprite; marker: Phaser.GameObjects.Text }[] = [];
  private monsters: MonsterEntity[] = [];
  private loots: LootEntity[] = [];

  private darknessRT!: Phaser.GameObjects.RenderTexture;
  private flashlightStamp!: Phaser.GameObjects.Image;
  private pointLightStamp!: Phaser.GameObjects.Image;
  private staticLights: { x: number; y: number; scale: number; flicker: boolean }[] = [];

  public moveVec = new Phaser.Math.Vector2(0, 0);
  private aimAngle = 0;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  public skillCooldowns = [0, 0, 0, 0, 0];
  private spawnTimer = 0;
  private inDialogue = false;

  constructor() {
    super('WorldScene');
  }

  preload(): void {
    AssetLoader.preloadAll(this);
  }

  create(): void {
    AssetLoader.setupAnimationsAndFallbacks(this);
    this.physics.world.setBounds(0, 0, 2400, 1800);

    this.buildStarterInventory();
    this.drawEterniumEnvironment();
    this.spawnPropsAndFoliage();
    this.spawnActors();
    this.setupLighting();
    this.setupControls();

    this.cameras.main.setBounds(0, 0, 2400, 1800);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setZoom(1.45);

    this.mpClient = new MultiplayerClient();
    this.mpClient.onSkillCast = (_id, skillIdx, sx, sy) => {
      const def = CLASS_DEFS[this.playerClass];
      const sk = def.skills[skillIdx] || def.skills[0];
      const ring = this.add.graphics().setDepth(850);
      ring.lineStyle(3, sk.color, 0.85);
      ring.strokeCircle(sx, sy, sk.radius);
      this.tweens.add({ targets: ring, alpha: 0, duration: 240, onComplete: () => ring.destroy() });
    };

    this.scene.launch('HUDScene', { world: this });
  }

  private buildStarterInventory(): void {
    const starterWep: GameItem = {
      uid: 'wep_01',
      name: 'Rusted Rebar Cleaver',
      slot: 'weapon',
      rarity: 'scrap',
      levelReq: 1,
      enhance: 1,
      sockets: 1,
      atkBonus: 12,
      defBonus: 0,
      strBonus: 2,
      vitBonus: 0,
      scrapValue: 25,
      count: 1,
      iconColor: 0xd97706,
      iconFrame: 32
    };
    const medStim: GameItem = {
      uid: 'pot_01',
      name: 'Adrenal Med-Stim',
      slot: 'consumable',
      rarity: 'military',
      levelReq: 1,
      enhance: 0,
      sockets: 0,
      atkBonus: 0,
      defBonus: 0,
      strBonus: 0,
      vitBonus: 0,
      scrapValue: 10,
      count: 13,
      iconColor: 0xef4444,
      iconFrame: 64
    };
    this.equipped.weapon = starterWep;
    this.inventory.push(starterWep, medStim);
  }

  private drawEterniumEnvironment(): void {
    // Rich gothic mossy stone ground across the entire 2400x1800 world
    this.add.tileSprite(1200, 900, 2400, 1800, 'tex_eternium_grass');

    // Eternium-style Outpost Zero stone courtyard plaza
    const plaza = this.add.tileSprite(420, 440, 440, 320, 'tex_eternium_cobble');
    const plazaBorder = this.add.graphics();
    plazaBorder.lineStyle(4, 0x475569, 0.85);
    plazaBorder.strokeRect(plaza.x - 220, plaza.y - 160, 440, 320);
    plazaBorder.lineStyle(2, 0xd97706, 0.45);
    plazaBorder.strokeRect(plaza.x - 212, plaza.y - 152, 424, 304);

    // Ancient cobblestone causeway leading east into the corrupted ruins
    const road = this.add.tileSprite(1150, 520, 1020, 128, 'tex_eternium_cobble');
    const roadBorder = this.add.graphics();
    roadBorder.lineStyle(3, 0x334155, 0.8);
    roadBorder.strokeRect(road.x - 510, road.y - 64, 1020, 128);

    // East Sector Boss Arena Courtyard
    const arena = this.add.tileSprite(1540, 920, 460, 380, 'tex_eternium_cobble');
    const arenaBorder = this.add.graphics();
    arenaBorder.lineStyle(4, 0x7f1d1d, 0.85);
    arenaBorder.strokeRect(arena.x - 230, arena.y - 190, 460, 380);

    // Luminous bio-contaminated pools
    const pools = [
      { x: 760, y: 290, rx: 120, ry: 60 },
      { x: 1120, y: 1160, rx: 165, ry: 82 }
    ];
    const pg = this.add.graphics();
    for (const p of pools) {
      pg.fillStyle(0x0f1715, 0.92);
      pg.fillEllipse(p.x, p.y, p.rx * 2.15, p.ry * 2.15);
      pg.fillStyle(0x0f766e, 0.85);
      pg.fillEllipse(p.x, p.y, p.rx * 1.9, p.ry * 1.9);
      pg.fillStyle(0x2dd4bf, 0.45);
      pg.fillEllipse(p.x, p.y - 3, p.rx * 1.35, p.ry * 1.3);
      this.staticLights.push({ x: p.x, y: p.y, scale: 1.65, flicker: false });
    }
  }

  private spawnPropsAndFoliage(): void {
    // Sector Portal Arch with warm cyan/gold glow
    const portal = this.add.sprite(285, 420, 'tex_portal').setScale(1.45);
    portal.setDepth(portal.y);
    this.staticLights.push({ x: 285, y: 410, scale: 2.0, flicker: true });

    // Eternium-style warm torch braziers illuminating Outpost Zero, the road, and boss ruins
    const brazierCoords = [
      [220, 310], [610, 310], [220, 570], [610, 570],
      [780, 450], [1060, 450], [1340, 450],
      [1330, 750], [1750, 750], [1330, 1090], [1750, 1090]
    ];
    for (const [bx, by] of brazierCoords) {
      const b = this.add.sprite(bx, by, 'tex_brazier').setScale(1.25);
      b.setDepth(b.y);
      this.staticLights.push({ x: bx, y: by - 10, scale: 1.75, flicker: true });
    }

    // Broken gothic columns flanking the stone causeway
    const pillarCoords = [
      [680, 445], [680, 595], [960, 445], [960, 595], [1240, 445], [1240, 595],
      [1420, 760], [1660, 760]
    ];
    for (const [px, py] of pillarCoords) {
      const p = this.add.sprite(px, py, 'tex_pillar').setScale(1.3);
      p.setDepth(p.y);
    }

    // Perimeter dark forest border
    for (let tx = 80; tx <= 2320; tx += 82) {
      const topTree = this.add.sprite(tx, 135 + (tx % 3) * 14, 'tex_tree').setScale(1.35);
      topTree.setDepth(topTree.y);

      const botTree = this.add.sprite(tx + 30, 1675 - (tx % 3) * 14, 'tex_tree').setScale(1.4);
      botTree.setDepth(botTree.y);
    }

    const treeCoords = [
      [540, 210], [880, 200], [1220, 230], [720, 740], [1020, 780],
      [1860, 460], [1940, 960], [840, 1220]
    ];
    for (const [x, y] of treeCoords) {
      const t = this.add.sprite(x, y, 'tex_tree').setScale(1.35);
      t.setDepth(t.y);
    }
  }

  private spawnActors(): void {
    this.targetRing = this.add.graphics();

    this.player = this.add.sprite(380, 445, 'spr_player').setScale(1.15);
    this.player.play('spr_player_idle_down');
    this.physics.add.existing(this.player);
    (this.player.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);

    this.pet = this.add.sprite(345, 465, 'tex_pet').setScale(1.45);

    const npcConfigs = [
      { id: 'cmdr_kane', name: 'Cmdr. Kane', x: 455, y: 375, tex: 'spr_cmdr', marker: '!' },
      { id: 'smith_vera', name: 'Forger Vera', x: 540, y: 465, tex: 'spr_smith', marker: '?' }
    ];
    for (const cfg of npcConfigs) {
      const sp = this.add.sprite(cfg.x, cfg.y, cfg.tex).setScale(1.15);
      sp.play(`${cfg.tex}_idle_down`);
      sp.setDepth(sp.y);
      const mk = this.add.text(cfg.x, cfg.y - 44, cfg.marker, {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: cfg.marker === '!' ? '#fbbf24' : '#34d399',
        stroke: '#000000',
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(920);
      this.npcs.push({ id: cfg.id, name: cfg.name, sprite: sp, marker: mk });
    }

    for (let i = 0; i < 11; i++) {
      this.spawnMonster(
        Phaser.Math.Between(720, 2100),
        Phaser.Math.Between(280, 1500),
        i % 3 === 0 ? 'cyborg' : 'husk',
        false
      );
    }
  }

  private setupLighting(): void {
    // CRITICAL FIX: setOrigin(0, 0) so the RenderTexture covers (0,0) -> (2400,1800) with zero cut-off seams!
    this.darknessRT = this.add.renderTexture(0, 0, 2400, 1800).setOrigin(0, 0).setDepth(900);
    this.darknessRT.setBlendMode(Phaser.BlendModes.MULTIPLY);

    this.flashlightStamp = this.make.image({ key: 'tex_flashlight', add: false }).setOrigin(0.06, 0.5);
    this.pointLightStamp = this.make.image({ key: 'tex_light', add: false }).setOrigin(0.5, 0.5);
  }

  private setupControls(): void {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = this.input.keyboard.addKeys('W,A,S,D,Q,E,F,TAB') as Record<string, Phaser.Input.Keyboard.Key>;
    }
  }

  public getAwakeningTitle(): string {
    const def = CLASS_DEFS[this.playerClass];
    if (this.level >= 75) return def.awakenings[2];
    if (this.level >= 45) return def.awakenings[1];
    if (this.level >= 20) return def.awakenings[0];
    return def.name;
  }

  public useSkill(slotIndex: number): void {
    if (this.inDialogue) return;
    const def = CLASS_DEFS[this.playerClass];
    const sk = def.skills[slotIndex];
    if (!sk || this.skillCooldowns[slotIndex] > 0) return;
    if (this.mp < sk.mp) {
      this.spawnFloatingText(this.player.x, this.player.y - 38, 'Not enough neural energy.', '#e2e8f0');
      return;
    }

    this.mp -= sk.mp;
    this.skillCooldowns[slotIndex] = sk.cd;
    this.mpClient?.broadcastSkill(slotIndex, this.player.x, this.player.y);

    if (this.lockedMonster && this.lockedMonster.hp > 0) {
      this.aimAngle = Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        this.lockedMonster.sprite.x,
        this.lockedMonster.sprite.y
      );
      this.facingDir = this.angleToDir4(this.aimAngle);
    }

    this.isAttacking = true;
    this.player.play(`spr_player_slash_${this.facingDir}`, true);
    this.player.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.isAttacking = false;
    });

    const ring = this.add.graphics().setDepth(850);
    ring.lineStyle(3, sk.color, 0.9);
    ring.strokeCircle(this.player.x, this.player.y, sk.radius);
    ring.fillStyle(sk.color, 0.22);
    ring.fillCircle(this.player.x, this.player.y, sk.radius);
    this.tweens.add({ targets: ring, alpha: 0, duration: 240, onComplete: () => ring.destroy() });

    const baseAtk = this.stats.str * 2.2 + (this.equipped.weapon?.atkBonus || 5);
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, m.sprite.x, m.sprite.y);
      if (dist <= sk.radius + 24) {
        const isCrit = Math.random() < 0.25;
        const dmg = Math.round(baseAtk * sk.dmgMult * (isCrit ? 1.65 : 1.0));
        this.damageMonster(m, dmg, isCrit);
      }
    }
  }

  public usePotion(): void {
    const pot = this.inventory.find((i) => i.slot === 'consumable' && i.count > 0);
    if (!pot || this.hp >= this.maxHp) return;
    pot.count -= 1;
    this.hp = Math.min(this.maxHp, this.hp + 85);
    this.spawnFloatingText(this.player.x, this.player.y - 34, '+85 HP', '#34d399');
  }

  public cycleTarget(): void {
    if (this.monsters.length === 0) {
      this.lockedMonster = null;
      return;
    }
    this.monsters.sort(
      (a, b) =>
        Phaser.Math.Distance.Between(this.player.x, this.player.y, a.sprite.x, a.sprite.y) -
        Phaser.Math.Distance.Between(this.player.x, this.player.y, b.sprite.x, b.sprite.y)
    );
    const idx = this.lockedMonster ? this.monsters.indexOf(this.lockedMonster) : -1;
    this.lockedMonster = this.monsters[(idx + 1) % this.monsters.length];
  }

  public interactNearestNPC(): { speaker: string; text: string }[] | null {
    for (const npc of this.npcs) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.sprite.x, npc.sprite.y);
      if (dist <= 78) {
        if (this.activeQuest.type === 'talk' && this.activeQuest.npcId === npc.id) {
          const lines = this.activeQuest.dialogue;
          this.advanceQuest();
          return lines;
        }
        return [{ speaker: npc.name, text: `Stay sharp out there. ${this.activeQuest.objective}` }];
      }
    }
    return null;
  }

  private advanceQuest(): void {
    this.exp += this.activeQuest.rewardExp;
    this.scrap += this.activeQuest.rewardScrap;
    this.checkLevelUp();

    if (this.activeQuest.id === 'msq_1') {
      this.activeQuest = {
        id: 'msq_2',
        title: 'Purge the Grafted',
        npcId: 'cmdr_kane',
        type: 'hunt',
        targetCount: 8,
        progress: 0,
        objective: 'Eliminate 8 Grafted Husks or Cyborg Stalkers.',
        rewardExp: 140,
        rewardScrap: 150,
        dialogue: []
      };
    } else if (this.activeQuest.id === 'msq_2') {
      this.activeQuest = {
        id: 'msq_3',
        title: 'BOSS: Unit-09 Assimilator',
        npcId: 'cmdr_kane',
        type: 'boss',
        targetCount: 1,
        progress: 0,
        objective: 'Defeat Unit-09 Assimilator in the East Ruins!',
        rewardExp: 350,
        rewardScrap: 400,
        dialogue: []
      };
      this.spawnMonster(1540, 920, 'boss', true);
    }
    this.npcs.forEach((n) => (n.marker.text = this.activeQuest.type === 'talk' && this.activeQuest.npcId === n.id ? '!' : ''));
  }

  private spawnMonster(x: number, y: number, kind: 'husk' | 'cyborg' | 'boss', isBoss: boolean): void {
    const texKey = isBoss ? 'spr_boss' : kind === 'cyborg' ? 'spr_cyborg' : 'spr_husk';
    const sp = this.add.sprite(x, y, texKey).setScale(isBoss ? 1.85 : 1.15);
    sp.play(`${texKey}_idle_down`);

    const maxHp = isBoss ? 1200 : kind === 'cyborg' ? 145 : 90;
    const hpBar = this.add.graphics();
    const label = isBoss ? 'UNIT-09 ASSIMILATOR [BOSS]' : kind === 'cyborg' ? 'Cyborg Stalker (Lv.4)' : 'Grafted Husk (Lv.2)';
    const nameText = this.add.text(x, y - (isBoss ? 72 : 42), label, {
      fontFamily: 'monospace',
      fontSize: isBoss ? '13px' : '11px',
      color: isBoss ? '#ff1e56' : '#86efac',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);

    this.monsters.push({
      sprite: sp,
      texKey,
      hpBar,
      nameText,
      label,
      hp: maxHp,
      maxHp,
      speed: isBoss ? 68 : kind === 'cyborg' ? 92 : 72,
      dmg: isBoss ? 28 : 11,
      isBoss,
      atkCd: 0
    });
  }

  private damageMonster(m: MonsterEntity, dmg: number, isCrit: boolean): void {
    m.hp -= dmg;
    this.lockedMonster = m;
    this.spawnFloatingText(m.sprite.x, m.sprite.y - 30, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? '#fbbf24' : '#ffffff');
    this.cameras.main.shake(90, isCrit ? 0.006 : 0.0025);

    if (m.hp <= 0) {
      this.exp += m.isBoss ? 220 : 28;
      this.checkLevelUp();
      this.dropLoot(m.sprite.x, m.sprite.y, m.isBoss);

      if (this.activeQuest.type === 'hunt' && !m.isBoss) {
        this.activeQuest.progress = Math.min(this.activeQuest.targetCount, this.activeQuest.progress + 1);
        if (this.activeQuest.progress >= this.activeQuest.targetCount) this.advanceQuest();
      } else if (this.activeQuest.type === 'boss' && m.isBoss) {
        this.activeQuest.progress = 1;
        this.spawnFloatingText(this.player.x, this.player.y - 52, 'SECTOR BOSS PURGED!', '#fbbf24');
      }

      if (this.lockedMonster === m) this.lockedMonster = null;
      m.sprite.destroy();
      m.hpBar.destroy();
      m.nameText.destroy();
      this.monsters.splice(this.monsters.indexOf(m), 1);
    }
  }

  private dropLoot(x: number, y: number, isBoss: boolean): void {
    const sp = this.add.sprite(x, y, 'tex_loot').setScale(1.3);
    const item: GameItem = isBoss
      ? {
          uid: `item_${Date.now()}_${Math.random()}`,
          name: 'HEPHAESTUS Servo-Blade',
          slot: 'weapon',
          rarity: 'aberrant',
          levelReq: 1,
          enhance: 3,
          sockets: 2,
          atkBonus: 34,
          defBonus: 0,
          strBonus: 6,
          vitBonus: 3,
          scrapValue: 180,
          count: 1,
          iconColor: 0xff1e56,
          iconFrame: 35
        }
      : {
          uid: `core_${Date.now()}_${Math.random()}`,
          name: 'Corrupted Nano-Core',
          slot: 'core',
          rarity: 'military',
          levelReq: 1,
          enhance: 0,
          sockets: 0,
          atkBonus: 0,
          defBonus: 0,
          strBonus: 0,
          vitBonus: 0,
          scrapValue: 22,
          count: 1,
          iconColor: 0x38bdf8,
          iconFrame: 80
        };
    this.loots.push({ sprite: sp, item });
  }

  private checkLevelUp(): void {
    while (this.exp >= this.nextExp) {
      this.exp -= this.nextExp;
      this.level += 1;
      this.nextExp = Math.round(this.nextExp * 1.35);
      this.maxHp += 35;
      this.hp = this.maxHp;
      this.maxMp += 15;
      this.mp = this.maxMp;
      this.stats.str += 2;
      this.stats.vit += 2;
      this.spawnFloatingText(this.player.x, this.player.y - 46, `LEVEL UP! Lv.${this.level}`, '#38bdf8');
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const txt = this.add.text(x, y, msg, {
      fontFamily: 'monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color,
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(950);
    this.tweens.add({ targets: txt, y: y - 34, alpha: 0, duration: 750, onComplete: () => txt.destroy() });
  }

  private angleToDir4(rad: number): Dir4 {
    const deg = Phaser.Math.RadToDeg(rad);
    if (deg >= -45 && deg < 45) return 'right';
    if (deg >= 45 && deg < 135) return 'down';
    if (deg >= -135 && deg < -45) return 'up';
    return 'left';
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    for (let i = 0; i < 5; i++) this.skillCooldowns[i] = Math.max(0, this.skillCooldowns[i] - dt);
    this.mp = Math.min(this.maxMp, this.mp + 4.5 * dt);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    let vx = this.moveVec.x;
    let vy = this.moveVec.y;
    if (this.cursors?.left.isDown || this.wasd?.A.isDown) vx = -1;
    if (this.cursors?.right.isDown || this.wasd?.D.isDown) vx = 1;
    if (this.cursors?.up.isDown || this.wasd?.W.isDown) vy = -1;
    if (this.cursors?.down.isDown || this.wasd?.S.isDown) vy = 1;

    const dir = new Phaser.Math.Vector2(vx, vy);
    const isMoving = dir.lengthSq() > 0.01;
    if (isMoving) {
      dir.normalize();
      body.setVelocity(dir.x * 185, dir.y * 185);
      this.aimAngle = Math.atan2(dir.y, dir.x);
      this.facingDir = this.angleToDir4(this.aimAngle);
      if (!this.isAttacking) {
        this.player.play(`spr_player_walk_${this.facingDir}`, true);
      }
    } else {
      body.setVelocity(0, 0);
      if (!this.isAttacking) {
        this.player.play(`spr_player_idle_${this.facingDir}`, true);
      }
    }
    this.player.setDepth(this.player.y);

    const petTarget = new Phaser.Math.Vector2(this.player.x - 32, this.player.y + 20);
    if (this.loots.length > 0) {
      const nearestLoot = this.loots[0];
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, nearestLoot.sprite.x, nearestLoot.sprite.y) < 220) {
        petTarget.set(nearestLoot.sprite.x, nearestLoot.sprite.y);
      }
    }
    this.pet.x = Phaser.Math.Linear(this.pet.x, petTarget.x, 4.5 * dt);
    this.pet.y = Phaser.Math.Linear(this.pet.y, petTarget.y, 4.5 * dt);
    this.pet.setDepth(this.pet.y);

    for (let i = this.loots.length - 1; i >= 0; i--) {
      const l = this.loots[i];
      if (Phaser.Math.Distance.Between(this.pet.x, this.pet.y, l.sprite.x, l.sprite.y) < 28) {
        this.scrap += l.item.scrapValue;
        this.inventory.push(l.item);
        this.spawnFloatingText(this.pet.x, this.pet.y - 20, `+${l.item.name}`, '#fbbf24');
        l.sprite.destroy();
        this.loots.splice(i, 1);
      }
    }

    this.targetRing.clear();
    if (this.lockedMonster && this.lockedMonster.hp > 0) {
      this.targetRing.lineStyle(2, 0x22c55e, 0.9);
      this.targetRing.strokeEllipse(this.lockedMonster.sprite.x, this.lockedMonster.sprite.y + 24, 46, 18);
    }

    for (const m of this.monsters) {
      m.sprite.setDepth(m.sprite.y);
      const dist = Phaser.Math.Distance.Between(m.sprite.x, m.sprite.y, this.player.x, this.player.y);
      if (dist < 340 && dist > 42) {
        const ang = Phaser.Math.Angle.Between(m.sprite.x, m.sprite.y, this.player.x, this.player.y);
        m.sprite.x += Math.cos(ang) * m.speed * dt;
        m.sprite.y += Math.sin(ang) * m.speed * dt;
        const mDir = this.angleToDir4(ang);
        m.sprite.play(`${m.texKey}_walk_${mDir}`, true);
      } else if (dist <= 46) {
        m.atkCd -= dt;
        if (m.atkCd <= 0) {
          m.atkCd = 1.1;
          const ang = Phaser.Math.Angle.Between(m.sprite.x, m.sprite.y, this.player.x, this.player.y);
          m.sprite.play(`${m.texKey}_slash_${this.angleToDir4(ang)}`, true);
          this.hp = Math.max(1, this.hp - m.dmg);
          this.spawnFloatingText(this.player.x, this.player.y - 28, `-${m.dmg}`, '#ef4444');
        }
      } else {
        m.sprite.play(`${m.texKey}_idle_down`, true);
      }

      const bw = m.isBoss ? 72 : 36;
      const by = m.sprite.y - (m.isBoss ? 58 : 34);
      m.nameText.setPosition(m.sprite.x, by - 11);
      m.hpBar.clear();
      m.hpBar.fillStyle(0x090a0d, 0.85);
      m.hpBar.fillRect(m.sprite.x - bw / 2, by, bw, 5);
      m.hpBar.fillStyle(m.isBoss ? 0xff1e56 : 0x84cc16, 1);
      m.hpBar.fillRect(m.sprite.x - bw / 2, by, bw * Math.max(0, m.hp / m.maxHp), 5);
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.monsters.length < 12) {
      this.spawnTimer = 4.5;
      this.spawnMonster(Phaser.Math.Between(750, 2200), Phaser.Math.Between(240, 1550), Math.random() < 0.35 ? 'cyborg' : 'husk', false);
    }

    // Smooth Eternium dark-fantasy atmospheric lighting (no hard rectangular edges)
    this.darknessRT.fill(0x525b6e, 1);

    this.flashlightStamp.setPosition(this.player.x, this.player.y);
    this.flashlightStamp.setRotation(this.aimAngle);
    this.darknessRT.draw(this.flashlightStamp);

    this.pointLightStamp.setScale(1.65);
    this.darknessRT.draw(this.pointLightStamp, this.player.x, this.player.y);

    for (const sl of this.staticLights) {
      const f = sl.flicker ? Phaser.Math.FloatBetween(0.94, 1.06) : 1.0;
      const s = sl.scale * f;
      this.pointLightStamp.setScale(s);
      this.darknessRT.draw(this.pointLightStamp, sl.x, sl.y);
    }

    this.netSyncTimer -= dt;
    if (this.netSyncTimer <= 0) {
      this.netSyncTimer = 0.08;
      this.mpClient.broadcastMove({
        playerClass: this.playerClass,
        level: this.level,
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        dir: this.facingDir,
        moving: isMoving
      });
    }

    for (const [id, rp] of this.mpClient.remotePlayers.entries()) {
      let entry = this.remoteSprites.get(id);
      if (!entry) {
        const sp = this.add.sprite(rp.x, rp.y, 'spr_player').setScale(1.15).setTint(0x93c5fd);
        const lbl = this.add.text(rp.x, rp.y - 42, `${rp.name} (Lv.${rp.level})`, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#38bdf8',
          stroke: '#000000',
          strokeThickness: 3
        }).setOrigin(0.5).setDepth(920);
        entry = { sprite: sp, label: lbl };
        this.remoteSprites.set(id, entry);
      }
      entry.sprite.x = Phaser.Math.Linear(entry.sprite.x, rp.x, 12 * dt);
      entry.sprite.y = Phaser.Math.Linear(entry.sprite.y, rp.y, 12 * dt);
      entry.sprite.play(rp.moving ? `spr_player_walk_${rp.dir}` : `spr_player_idle_${rp.dir}`, true);
      entry.sprite.setDepth(entry.sprite.y);
      entry.label.setPosition(entry.sprite.x, entry.sprite.y - 42);
      entry.label.setText(`${rp.name} (Lv.${rp.level})`);
    }

    for (const [id, entry] of this.remoteSprites.entries()) {
      if (!this.mpClient.remotePlayers.has(id)) {
        entry.sprite.destroy();
        entry.label.destroy();
        this.remoteSprites.delete(id);
      }
    }
  }
}
