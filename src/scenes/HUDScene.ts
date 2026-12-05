import Phaser from 'phaser';
import { AssetLoader } from '../systems/AssetLoader';
import { CLASS_DEFS } from '../types/gameTypes';
import type { ClassId, GameItem } from '../types/gameTypes';
import { WorldScene } from './WorldScene';

export class HUDScene extends Phaser.Scene {
  private world!: WorldScene;
  private radarGfx!: Phaser.GameObjects.Graphics;
  private hpBarGfx!: Phaser.GameObjects.Graphics;
  private mpBarGfx!: Phaser.GameObjects.Graphics;
  private targetBarGfx!: Phaser.GameObjects.Graphics;
  private targetNameText!: Phaser.GameObjects.Text;
  private lvlText!: Phaser.GameObjects.Text;
  private questText!: Phaser.GameObjects.Text;
  private potCountText!: Phaser.GameObjects.Text;

  private stickBase!: Phaser.GameObjects.Graphics;
  private stickThumb!: Phaser.GameObjects.Graphics;
  private stickPointerId: number = -1;
  private stickOrigin = new Phaser.Math.Vector2(92, 0);

  private modalContainer!: Phaser.GameObjects.Container;
  private modalLeftText!: Phaser.GameObjects.Text;
  private modalRightContainer!: Phaser.GameObjects.Container;
  private selectedItem: GameItem | null = null;
  private activeTab: 'bag' | 'status' | 'class' = 'bag';

  private dialogueBox!: Phaser.GameObjects.Container;
  private dialogueSpeaker!: Phaser.GameObjects.Text;
  private dialogueBody!: Phaser.GameObjects.Text;
  private dialogueQueue: { speaker: string; text: string }[] = [];
  private chatLogText!: Phaser.GameObjects.Text;
  private chatLines: string[] = [
    '[World] Kael: LFM Sector-7 Boss!',
    '[Trade] Lyra: WTS +3 Servo-Blade',
    '[System] Tap here to send Global Chat.'
  ];

  constructor() {
    super('HUDScene');
  }

  init(data: { world: WorldScene }): void {
    this.world = data.world;
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.buildTopLeftRadar();
    this.buildTopCenterTargetBar(w);
    this.buildTopRightPortraits(w);
    this.buildRadialActionCluster(w, h);
    this.buildDPadJoystick(h);
    this.buildCompactChat(w, h);
    this.buildDualPaneModal(w, h);
    this.buildDialoguePanel(w, h);
  }

  private buildTopLeftRadar(): void {
    const frame = this.add.graphics();
    frame.fillStyle(0x0b0d11, 0.9);
    frame.fillRoundedRect(12, 12, 118, 92, 6);
    frame.lineStyle(2, 0x8c7853, 1);
    frame.strokeRoundedRect(12, 12, 118, 92, 6);

    this.radarGfx = this.add.graphics();

    const qBg = this.add.graphics();
    qBg.fillStyle(0x0b0d11, 0.72);
    qBg.fillRoundedRect(138, 12, 235, 44, 6);
    qBg.lineStyle(1.5, 0x6b5b45, 0.9);
    qBg.strokeRoundedRect(138, 12, 235, 44, 6);

    this.questText = this.add.text(146, 17, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#fbbf24',
      wordWrap: { width: 220 }
    });

    const utils = [
      { label: 'BAG', y: 132, tab: 'bag' as const },
      { label: 'STAT', y: 184, tab: 'status' as const },
      { label: 'CLAS', y: 236, tab: 'class' as const }
    ];
    for (const u of utils) {
      this.createBronzeButton(36, u.y, 21, u.label, 0x8c7853, undefined, () => {
        this.activeTab = u.tab;
        this.toggleModal(true);
      });
    }
  }

  private buildTopCenterTargetBar(w: number): void {
    this.targetNameText = this.add.text(w / 2, 16, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#86efac',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5);

    this.targetBarGfx = this.add.graphics();
  }

  private buildTopRightPortraits(w: number): void {
    const px = w - 42;
    const py = 40;
    const ring = this.add.graphics();
    ring.fillStyle(0x14171f, 0.95);
    ring.fillCircle(px, py, 27);
    ring.lineStyle(2.5, 0xa8926a, 1);
    ring.strokeCircle(px, py, 27);

    this.add.sprite(px, py + 4, 'spr_player', 130).setScale(1.15);
    this.lvlText = this.add.text(px - 22, py + 15, '1', {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      backgroundColor: '#090a0d',
      color: '#fbbf24',
      padding: { x: 4, y: 1 }
    });

    this.hpBarGfx = this.add.graphics();
    this.mpBarGfx = this.add.graphics();

    const petY = 102;
    const petRing = this.add.graphics();
    petRing.fillStyle(0x14171f, 0.95);
    petRing.fillCircle(px, petY, 22);
    petRing.lineStyle(2, 0x8c7853, 1);
    petRing.strokeCircle(px, petY, 22);
    this.add.sprite(px, petY, 'tex_pet').setScale(1.35);
  }

  private buildRadialActionCluster(w: number, h: number): void {
    const mainX = w - 58;
    const mainY = h - 56;
    const def = CLASS_DEFS[this.world.playerClass];
    const hasIcons = AssetLoader.hasValidIcons(this);

    this.createBronzeButton(
      mainX,
      mainY,
      38,
      'ATK',
      0xc2a878,
      hasIcons ? def.skills[0].iconFrame : undefined,
      () => {
        const lines = this.world.interactNearestNPC();
        if (lines && lines.length > 0) {
          this.dialogueQueue = [...lines];
          this.dialogueBox.setVisible(true);
          this.advanceDialogue();
        } else {
          this.world.useSkill(0);
        }
      }
    );

    const arcButtons = [
      { label: 'W', x: mainX - 185, y: mainY + 6, r: 25, col: def.skills[1].color, icon: def.skills[1].iconFrame, fn: () => this.world.useSkill(1) },
      { label: 'E', x: mainX - 122, y: mainY + 6, r: 25, col: def.skills[2].color, icon: def.skills[2].iconFrame, fn: () => this.world.useSkill(2) },
      { label: 'A', x: mainX - 96, y: mainY - 52, r: 25, col: def.skills[3].color, icon: def.skills[3].iconFrame, fn: () => this.world.useSkill(3) },
      { label: 'S', x: mainX - 58, y: mainY - 102, r: 25, col: def.skills[4].color, icon: def.skills[4].iconFrame, fn: () => this.world.useSkill(4) },
      { label: 'POT', x: mainX + 2, y: mainY - 82, r: 24, col: 0xef4444, icon: 64, fn: () => this.world.usePotion() },
      { label: 'TAB', x: mainX + 12, y: mainY - 144, r: 21, col: 0xa8926a, icon: undefined, fn: () => this.world.cycleTarget() }
    ];

    for (const b of arcButtons) {
      this.createBronzeButton(b.x, b.y, b.r, b.label, b.col, hasIcons ? b.icon : undefined, b.fn);
    }

    this.potCountText = this.add.text(mainX + 12, mainY - 68, '13', {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3
    });
  }

  private buildDPadJoystick(h: number): void {
    this.stickOrigin.set(88, h - 88);
    this.stickBase = this.add.graphics();
    this.stickThumb = this.add.graphics();
    this.drawDPad(this.stickOrigin.x, this.stickOrigin.y);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.modalContainer.visible || this.dialogueBox.visible) return;
      if (p.x < this.scale.width * 0.42 && this.stickPointerId === -1) {
        this.stickPointerId = p.id;
        this.stickOrigin.set(p.x, p.y);
        this.drawDPad(p.x, p.y);
      }
    });

    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id === this.stickPointerId) {
        const dx = p.x - this.stickOrigin.x;
        const dy = p.y - this.stickOrigin.y;
        const vec = new Phaser.Math.Vector2(dx, dy);
        if (vec.length() > 56) vec.setLength(56);
        this.drawDPad(this.stickOrigin.x + vec.x, this.stickOrigin.y + vec.y);
        this.world.moveVec.set(vec.x / 56, vec.y / 56);
      }
    });

    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.id === this.stickPointerId) {
        this.stickPointerId = -1;
        this.stickOrigin.set(88, this.scale.height - 88);
        this.drawDPad(this.stickOrigin.x, this.stickOrigin.y);
        this.world.moveVec.set(0, 0);
      }
    });
  }

  private drawDPad(tx: number, ty: number): void {
    const cx = this.stickOrigin.x;
    const cy = this.stickOrigin.y;
    this.stickBase.clear();
    this.stickBase.fillStyle(0xf5e6c8, 0.14);
    this.stickBase.fillCircle(cx, cy, 58);
    this.stickBase.lineStyle(2, 0xc2a878, 0.55);
    this.stickBase.strokeCircle(cx, cy, 58);

    this.stickBase.lineStyle(3, 0xf5e6c8, 0.72);
    this.stickBase.strokePoints([{ x: cx - 8, y: cy - 34 }, { x: cx, y: cy - 44 }, { x: cx + 8, y: cy - 34 }], false);
    this.stickBase.strokePoints([{ x: cx - 8, y: cy + 34 }, { x: cx, y: cy + 44 }, { x: cx + 8, y: cy + 34 }], false);
    this.stickBase.strokePoints([{ x: cx - 34, y: cy - 8 }, { x: cx - 44, y: cy }, { x: cx - 34, y: cy + 8 }], false);
    this.stickBase.strokePoints([{ x: cx + 34, y: cy - 8 }, { x: cx + 44, y: cy }, { x: cx + 34, y: cy + 8 }], false);

    this.stickThumb.clear();
    this.stickThumb.fillStyle(0xf5e6c8, 0.25);
    this.stickThumb.fillCircle(tx, ty, 20);
    this.stickThumb.lineStyle(2, 0xfbbf24, 0.7);
    this.stickThumb.strokeCircle(tx, ty, 20);
  }

  private buildCompactChat(w: number, h: number): void {
    const cw = Math.min(265, w * 0.3);
    const cx = 175;
    const bg = this.add.graphics();
    bg.fillStyle(0x090a0d, 0.76);
    bg.fillRoundedRect(cx, h - 58, cw, 46, 6);
    bg.lineStyle(1.5, 0x6b5b45, 0.8);
    bg.strokeRoundedRect(cx, h - 58, cw, 46, 6);

    this.chatLogText = this.add.text(cx + 8, h - 54, this.chatLines.join('\n'), {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#e2e8f0',
      lineSpacing: 2,
      wordWrap: { width: cw - 14 }
    });

    this.world.mpClient.onChatMessage = (msg) => {
      this.chatLines.push(`[${msg.channel}] ${msg.sender}: ${msg.text}`);
      if (this.chatLines.length > 3) this.chatLines.shift();
      this.chatLogText.setText(this.chatLines.join('\n'));
    };

    const hit = this.add.rectangle(cx + cw / 2, h - 35, cw, 46, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      const input = window.prompt('Global Chat ([World]):');
      if (input && input.trim().length > 0) {
        this.world.mpClient.sendChat('World', input);
      }
    });
  }

  private buildDualPaneModal(w: number, h: number): void {
    this.modalContainer = this.add.container(0, 0).setVisible(false).setDepth(2000);

    const dim = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.72).setInteractive();
    this.modalContainer.add(dim);

    const pw = Math.min(720, w - 40);
    const ph = Math.min(410, h - 40);
    const px = (w - pw) / 2;
    const py = (h - ph) / 2;

    const frame = this.add.graphics();
    frame.fillStyle(0x13110f, 0.96);
    frame.fillRoundedRect(px, py, pw, ph, 10);
    frame.lineStyle(2.5, 0x8c7853, 1);
    frame.strokeRoundedRect(px, py, pw, ph, 10);
    frame.lineBetween(px + pw * 0.48, py + 12, px + pw * 0.48, py + ph - 12);
    this.modalContainer.add(frame);

    this.modalLeftText = this.add.text(px + 20, py + 22, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#e2e8f0',
      lineSpacing: 5,
      wordWrap: { width: pw * 0.44 }
    });
    this.modalContainer.add(this.modalLeftText);

    this.modalRightContainer = this.add.container(px + pw * 0.51, py + 22);
    this.modalContainer.add(this.modalRightContainer);

    const closeBtn = this.add.text(px + pw - 36, py + 10, ' X ', {
      fontFamily: 'monospace',
      fontSize: '18px',
      fontStyle: 'bold',
      backgroundColor: '#7f1d1d',
      color: '#ffffff',
      padding: { x: 4, y: 2 }
    }).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => this.toggleModal(false));
    this.modalContainer.add(closeBtn);
  }

  private toggleModal(show: boolean): void {
    this.modalContainer.setVisible(show);
    if (!show) return;
    this.refreshModalContent();
  }

  private refreshModalContent(): void {
    this.modalRightContainer.removeAll(true);
    const def = CLASS_DEFS[this.world.playerClass];
    const hasIcons = AssetLoader.hasValidIcons(this);

    if (this.activeTab === 'bag') {
      const item = this.selectedItem || this.world.inventory[0];
      this.modalLeftText.setText(
        item
          ? `${item.name} (+${item.enhance})\nRarity: ${item.rarity.toUpperCase()}\nSockets: ${item.sockets}\nATK +${item.atkBonus} | STR +${item.strBonus}\n\nScrap Balance: ${this.world.scrap}\n[Tap an item slot to inspect/equip]`
          : `Bag Empty\nScrap Balance: ${this.world.scrap}`
      );

      for (let idx = 0; idx < 16; idx++) {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const sx = col * 62;
        const sy = row * 62;
        const slotBg = this.add.rectangle(sx + 26, sy + 26, 54, 54, 0x1e1c1a).setStrokeStyle(1.5, 0x6b5b45);
        this.modalRightContainer.add(slotBg);

        const invItem = this.world.inventory[idx];
        if (invItem) {
          const iconObj = hasIcons
            ? this.add.sprite(sx + 26, sy + 26, 'spr_icons', invItem.iconFrame).setScale(1.25)
            : this.add.rectangle(sx + 26, sy + 26, 30, 30, invItem.iconColor);
          iconObj.setInteractive({ useHandCursor: true });
          iconObj.on('pointerdown', () => {
            this.selectedItem = invItem;
            if (invItem.slot === 'weapon') this.world.equipped.weapon = invItem;
            this.refreshModalContent();
          });
          this.modalRightContainer.add(iconObj);
        }
      }
    } else if (this.activeTab === 'status') {
      this.modalLeftText.setText(
        `Lv. ${this.world.level} ${this.world.getAwakeningTitle()}\nBase Class: ${def.name}\n\nSTR: ${this.world.stats.str}   DEX: ${this.world.stats.dex}\nVIT: ${this.world.stats.vit}   INT: ${this.world.stats.int}\n\nHP: ${this.world.hp} / ${this.world.maxHp}\nMP: ${Math.round(this.world.mp)} / ${this.world.maxMp}\nEXP: ${this.world.exp} / ${this.world.nextExp}`
      );
      const forgeBtn = this.add.text(10, 20, '[FORGE +1 WEAPON — 60 SCRAP]', {
        fontFamily: 'monospace',
        fontSize: '13px',
        backgroundColor: '#78350f',
        color: '#fbbf24',
        padding: { x: 10, y: 8 }
      }).setInteractive({ useHandCursor: true });
      forgeBtn.on('pointerdown', () => {
        if (this.world.scrap >= 60 && this.world.equipped.weapon) {
          this.world.scrap -= 60;
          this.world.equipped.weapon.enhance += 1;
          this.world.equipped.weapon.atkBonus += 6;
          this.refreshModalContent();
        }
      });
      this.modalRightContainer.add(forgeBtn);
    } else if (this.activeTab === 'class') {
      this.modalLeftText.setText(
        `SELECT BASE CLASS\n\n${def.name} (${def.role})\nAwakening Path:\nLv.20: ${def.awakenings[0]}\nLv.45: ${def.awakenings[1]}\nLv.75: ${def.awakenings[2]}`
      );
      const classKeys: ClassId[] = ['vanguard', 'stalker', 'technomancer', 'deadeye', 'splicer'];
      classKeys.forEach((cid, i) => {
        const cDef = CLASS_DEFS[cid];
        const btn = this.add.text(10, i * 44, `${cDef.name.toUpperCase()} — ${cDef.role}`, {
          fontFamily: 'monospace',
          fontSize: '13px',
          backgroundColor: this.world.playerClass === cid ? '#1e3a8a' : '#1e293b',
          color: '#ffffff',
          padding: { x: 10, y: 8 }
        }).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => {
          this.world.playerClass = cid;
          this.refreshModalContent();
        });
        this.modalRightContainer.add(btn);
      });
    }
  }

  private buildDialoguePanel(w: number, h: number): void {
    this.dialogueBox = this.add.container(0, 0).setVisible(false).setDepth(2100);
    const bg = this.add.rectangle(w / 2, h - 75, w - 120, 115, 0x0b0d11, 0.94).setStrokeStyle(2, 0xfbbf24);
    this.dialogueSpeaker = this.add.text(80, h - 122, '', { fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#fbbf24' });
    this.dialogueBody = this.add.text(80, h - 98, '', { fontFamily: 'monospace', fontSize: '13px', color: '#f8fafc', wordWrap: { width: w - 260 } });
    const nextBtn = this.add.text(w - 165, h - 75, 'NEXT >>', {
      fontFamily: 'monospace',
      fontSize: '14px',
      backgroundColor: '#78350f',
      color: '#fbbf24',
      padding: { x: 10, y: 8 }
    }).setInteractive({ useHandCursor: true });
    nextBtn.on('pointerdown', () => this.advanceDialogue());
    this.dialogueBox.add([bg, this.dialogueSpeaker, this.dialogueBody, nextBtn]);
  }

  private advanceDialogue(): void {
    const next = this.dialogueQueue.shift();
    if (!next) {
      this.dialogueBox.setVisible(false);
      return;
    }
    this.dialogueSpeaker.setText(next.speaker);
    this.dialogueBody.setText(next.text);
  }

  private createBronzeButton(
    x: number,
    y: number,
    r: number,
    label: string,
    accent: number,
    iconFrame: number | undefined,
    onClick: () => void
  ): void {
    const g = this.add.graphics();
    g.fillStyle(0x161412, 0.88);
    g.fillCircle(x, y, r);
    g.lineStyle(3, 0x9c845c, 0.95);
    g.strokeCircle(x, y, r);
    g.lineStyle(1.5, accent, 0.75);
    g.strokeCircle(x, y, r - 4);

    if (iconFrame !== undefined) {
      this.add.sprite(x, y, 'spr_icons', iconFrame).setScale(r > 30 ? 1.45 : 1.05);
    }

    const hit = this.add.circle(x, y, r, 0x000000, 0).setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      g.setAlpha(0.62);
      onClick();
    });
    hit.on('pointerup', () => g.setAlpha(1));

    this.add.text(x, iconFrame !== undefined ? y + r * 0.52 : y, label, {
      fontFamily: 'monospace',
      fontSize: iconFrame !== undefined ? '10px' : r > 30 ? '14px' : '11px',
      fontStyle: 'bold',
      color: '#f5e6c8',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);
  }

  update(): void {
    const w = this.scale.width;
    this.lvlText.setText(`${this.world.level}`);

    const q = this.world.activeQuest;
    this.questText.setText(`[MSQ] ${q.title}\n${q.objective} (${q.progress}/${q.targetCount})`);

    const pot = this.world.inventory.find((i) => i.slot === 'consumable');
    this.potCountText.setText(`${pot ? pot.count : 0}`);

    this.targetBarGfx.clear();
    const target = this.world.lockedMonster;
    if (target && target.hp > 0) {
      this.targetNameText.setText(target.label);
      const bw = 190;
      const bx = w / 2 - bw / 2;
      this.targetBarGfx.fillStyle(0x090a0d, 0.85);
      this.targetBarGfx.fillRect(bx, 28, bw, 8);
      this.targetBarGfx.lineStyle(1, 0x6b5b45, 0.9);
      this.targetBarGfx.strokeRect(bx, 28, bw, 8);
      this.targetBarGfx.fillStyle(target.isBoss ? 0xff1e56 : 0x84cc16, 1);
      this.targetBarGfx.fillRect(bx + 1, 29, (bw - 2) * Math.max(0, target.hp / target.maxHp), 6);
    } else {
      this.targetNameText.setText('');
    }

    this.hpBarGfx.clear();
    this.hpBarGfx.fillStyle(0x090a0d, 0.85);
    this.hpBarGfx.fillRect(w - 174, 30, 96, 9);
    this.hpBarGfx.fillStyle(0x84cc16, 1);
    this.hpBarGfx.fillRect(w - 174, 30, 96 * (this.world.hp / this.world.maxHp), 9);

    this.mpBarGfx.clear();
    this.mpBarGfx.fillStyle(0x090a0d, 0.85);
    this.mpBarGfx.fillRect(w - 174, 43, 96, 8);
    this.mpBarGfx.fillStyle(0x38bdf8, 1);
    this.mpBarGfx.fillRect(w - 174, 43, 96 * (this.world.mp / this.world.maxMp), 8);

    this.radarGfx.clear();
    const rx = 12 + (this.world['player'].x / 2400) * 118;
    const ry = 12 + (this.world['player'].y / 1800) * 92;
    this.radarGfx.fillStyle(0xfbbf24, 1);
    this.radarGfx.fillCircle(rx, ry, 3.5);
  }
}
