import Phaser from 'phaser';

export const LPC_KEYS = [
  'spr_player',
  'spr_cmdr',
  'spr_smith',
  'spr_husk',
  'spr_cyborg',
  'spr_boss'
] as const;

export class AssetLoader {
  static preloadAll(scene: Phaser.Scene): void {
    scene.load.spritesheet('spr_player', 'assets/player_vanguard.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_cmdr', 'assets/npc_cmdr.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_smith', 'assets/npc_smith.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_husk', 'assets/enemy_husk.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_cyborg', 'assets/enemy_cyborg.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_boss', 'assets/boss_assimilator.png', { frameWidth: 64, frameHeight: 64 });

    scene.load.spritesheet('spr_grass', 'assets/tiles_grass.png', { frameWidth: 32, frameHeight: 32 });
    scene.load.spritesheet('spr_stone', 'assets/tiles_stone.png', { frameWidth: 32, frameHeight: 32 });
    scene.load.image('img_props', 'assets/props_ruins.png');

    scene.load.spritesheet('spr_icons', 'assets/icons_rpg.png', { frameWidth: 32, frameHeight: 32 });
  }

  static setupAnimationsAndFallbacks(scene: Phaser.Scene): void {
    this.ensureHumanoidFallback(scene, 'spr_player', 0x3b4d63, 0x38bdf8);
    this.ensureHumanoidFallback(scene, 'spr_cmdr', 0x4d5d2a, 0xfbbf24);
    this.ensureHumanoidFallback(scene, 'spr_smith', 0x7c2d12, 0xf97316);
    this.ensureHumanoidFallback(scene, 'spr_husk', 0x3f5243, 0xef4444);
    this.ensureHumanoidFallback(scene, 'spr_cyborg', 0x27272a, 0xff1e56);
    this.ensureHumanoidFallback(scene, 'spr_boss', 0x7f1d1d, 0xff1e56);

    // Eternium-inspired dark gothic environment & atmospheric light textures
    this.makeEterniumGroundTile(scene, 'tex_eternium_grass');
    this.makeEterniumCobbleTile(scene, 'tex_eternium_cobble');
    this.makeGothicPillar(scene, 'tex_pillar');
    this.makeTorchBrazier(scene, 'tex_brazier');
    this.makePet(scene, 'tex_pet');
    this.makeLootBox(scene, 'tex_loot');
    this.makeTree(scene, 'tex_tree');
    this.makePortalArch(scene, 'tex_portal');
    this.makeLightTexture(scene, 'tex_light', 320);
    this.makeConeLight(scene, 'tex_flashlight');

    for (const key of LPC_KEYS) {
      this.registerLPCAnims(scene, key);
    }
  }

  private static registerLPCAnims(scene: Phaser.Scene, key: string): void {
    const tex = scene.textures.get(key);
    const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    const width = src?.width || 64;
    const height = src?.height || 64;

    const cols = Math.max(1, Math.floor(width / 64));
    const rows = Math.max(1, Math.floor(height / 64));

    // Only use LPC walk rows (rows 8..11) if the image actually has >= 12 rows (768px tall)
    const hasWalkRows = cols >= 9 && rows >= 12;
    const hasSlashRows = cols >= 6 && rows >= 16;

    const dirs: { name: string; walkRow: number; slashRow: number }[] = [
      { name: 'up', walkRow: 8, slashRow: 12 },
      { name: 'left', walkRow: 9, slashRow: 13 },
      { name: 'down', walkRow: 10, slashRow: 14 },
      { name: 'right', walkRow: 11, slashRow: 15 }
    ];

    for (const d of dirs) {
      const walkKey = `${key}_walk_${d.name}`;
      if (!scene.anims.exists(walkKey)) {
        const start = hasWalkRows ? d.walkRow * cols + 1 : 0;
        const end = hasWalkRows ? d.walkRow * cols + 8 : 0;
        scene.anims.create({
          key: walkKey,
          frames: scene.anims.generateFrameNumbers(key, { start, end }),
          frameRate: 11,
          repeat: -1
        });
      }

      const idleKey = `${key}_idle_${d.name}`;
      if (!scene.anims.exists(idleKey)) {
        const frame = hasWalkRows ? d.walkRow * cols : 0;
        scene.anims.create({
          key: idleKey,
          frames: [{ key, frame }],
          frameRate: 1
        });
      }

      const slashKey = `${key}_slash_${d.name}`;
      if (!scene.anims.exists(slashKey)) {
        const start = hasSlashRows ? d.slashRow * cols : hasWalkRows ? d.walkRow * cols + 1 : 0;
        const end = hasSlashRows ? d.slashRow * cols + 5 : hasWalkRows ? d.walkRow * cols + 4 : 0;
        scene.anims.create({
          key: slashKey,
          frames: scene.anims.generateFrameNumbers(key, { start, end }),
          frameRate: 16,
          repeat: 0
        });
      }
    }
  }

  public static hasValidIcons(scene: Phaser.Scene): boolean {
    if (!scene.textures.exists('spr_icons')) return false;
    const tex = scene.textures.get('spr_icons');
    return tex.key !== '__MISSING' && tex.frameTotal > 2;
  }

  private static makeEterniumGroundTile(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    // Deep moody slate-moss base (Eternium Whispering Woods / Ruined Sanctuary palette)
    g.fillStyle(0x161c1a, 1);
    g.fillRect(0, 0, 128, 128);

    // Subtle organic moss & soil patches
    g.fillStyle(0x1d2622, 0.85);
    g.fillCircle(28, 34, 24);
    g.fillCircle(96, 88, 28);
    g.fillStyle(0x111615, 0.7);
    g.fillCircle(86, 26, 20);
    g.fillCircle(34, 102, 22);

    // Cracked sunken flagstones & grass tufts
    g.fillStyle(0x252d2b, 0.8);
    g.fillRoundedRect(14, 18, 22, 16, 4);
    g.fillRoundedRect(74, 62, 26, 18, 4);
    g.lineStyle(1, 0x0b0e0d, 0.75);
    g.strokeRoundedRect(14, 18, 22, 16, 4);
    g.strokeRoundedRect(74, 62, 26, 18, 4);

    // Highlighted grass blades & fallen pebbles
    const tufts = [
      [12, 64], [48, 22], [62, 94], [108, 44], [24, 114], [92, 112], [54, 52], [116, 16]
    ];
    for (const [tx, ty] of tufts) {
      g.fillStyle(0x2f4438, 1);
      g.fillRect(tx, ty, 2, 5);
      g.fillStyle(0x466352, 1);
      g.fillRect(tx + 3, ty - 2, 2, 6);
    }

    g.generateTexture(key, 128, 128);
    g.destroy();
  }

  private static makeEterniumCobbleTile(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    // Dark mortar joints
    g.fillStyle(0x0f1216, 1);
    g.fillRect(0, 0, 96, 96);

    const stones = [
      [4, 4, 40, 26, 0x262b34],
      [48, 4, 44, 26, 0x2d333d],
      [4, 34, 28, 28, 0x2b313b],
      [36, 34, 56, 28, 0x232830],
      [4, 66, 48, 26, 0x2e3540],
      [56, 66, 36, 26, 0x252a33]
    ];
    for (const [sx, sy, sw, sh, col] of stones) {
      g.fillStyle(col, 1);
      g.fillRoundedRect(sx, sy, sw, sh, 4);
      // Top bevel highlight (Eternium 2.5D stone depth)
      g.fillStyle(0x475261, 0.55);
      g.fillRect(sx + 2, sy + 1, sw - 4, 2);
      // Bottom shadow edge
      g.fillStyle(0x13161c, 0.8);
      g.fillRect(sx + 2, sy + sh - 3, sw - 4, 2);
    }

    // Subtle golden arcane rune inlay on center stone
    g.lineStyle(1, 0xd97706, 0.35);
    g.strokeCircle(64, 48, 7);

    g.generateTexture(key, 96, 96);
    g.destroy();
  }

  private static makeGothicPillar(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.55);
    g.fillEllipse(24, 66, 38, 12);
    // Pedestal base
    g.fillStyle(0x272c35, 1);
    g.fillRect(10, 52, 28, 12);
    // Fluted column shaft
    g.fillStyle(0x373e4a, 1);
    g.fillRect(14, 16, 20, 36);
    g.fillStyle(0x4b5563, 0.7);
    g.fillRect(16, 16, 4, 36);
    // Broken top capital + glowing amber rune
    g.fillStyle(0x272c35, 1);
    g.fillRect(10, 10, 28, 8);
    g.fillStyle(0xf59e0b, 0.9);
    g.fillRect(22, 28, 4, 10);
    g.generateTexture(key, 48, 72);
    g.destroy();
  }

  private static makeTorchBrazier(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.55);
    g.fillEllipse(20, 44, 28, 9);
    // Iron tripod bowl
    g.fillStyle(0x1f242b, 1);
    g.fillRect(12, 26, 16, 14);
    g.lineStyle(2, 0x64748b, 1);
    g.strokeRect(12, 26, 16, 10);
    // Warm Eternium fire core
    g.fillStyle(0xf97316, 0.95);
    g.fillCircle(20, 21, 7);
    g.fillStyle(0xfef08a, 1);
    g.fillCircle(20, 22, 4);
    g.generateTexture(key, 40, 48);
    g.destroy();
  }

  private static ensureHumanoidFallback(scene: Phaser.Scene, key: string, armorHex: number, visorHex: number): void {
    const tex = scene.textures.get(key);
    if (tex && tex.key !== '__MISSING' && tex.frameTotal > 1) return;
    if (scene.textures.exists(key)) scene.textures.remove(key);

    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.5);
    g.fillEllipse(32, 56, 28, 10);
    g.fillStyle(armorHex, 1);
    g.fillRect(22, 28, 20, 20);
    g.fillStyle(0xe2c2a8, 1);
    g.fillRect(24, 14, 16, 14);
    g.fillStyle(visorHex, 1);
    g.fillRect(26, 19, 12, 4);
    g.generateTexture(`${key}_tmp`, 64, 64);
    g.destroy();

    const srcCanvas = scene.textures.get(`${key}_tmp`).getSourceImage() as HTMLCanvasElement;
    scene.textures.addSpriteSheet(key, srcCanvas, { frameWidth: 64, frameHeight: 64 });
    scene.textures.remove(`${key}_tmp`);
  }

  private static makePet(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.45);
    g.fillEllipse(12, 20, 14, 5);
    g.fillStyle(0x475569, 1);
    g.fillRect(5, 10, 13, 8);
    g.fillStyle(0x1e293b, 1);
    g.fillRect(14, 6, 7, 7);
    g.fillStyle(0x38bdf8, 1);
    g.fillRect(18, 8, 2, 2);
    g.fillRect(6, 18, 2, 4);
    g.fillRect(15, 18, 2, 4);
    g.generateTexture(key, 24, 24);
    g.destroy();
  }

  private static makeLootBox(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    g.fillStyle(0xfbbf24, 0.35);
    g.fillCircle(12, 12, 11);
    g.fillStyle(0x1e293b, 1);
    g.fillRect(5, 6, 14, 12);
    g.lineStyle(1.5, 0xfbbf24, 1);
    g.strokeRect(5, 6, 14, 12);
    g.fillStyle(0x38bdf8, 1);
    g.fillRect(10, 10, 4, 4);
    g.generateTexture(key, 24, 24);
    g.destroy();
  }

  private static makeTree(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.55);
    g.fillEllipse(32, 74, 48, 16);
    g.fillStyle(0x271e19, 1);
    g.fillRect(24, 42, 16, 32);
    g.fillStyle(0x12221b, 1);
    g.fillCircle(32, 32, 26);
    g.fillStyle(0x1b3328, 1);
    g.fillCircle(24, 28, 18);
    g.fillCircle(40, 29, 17);
    g.fillStyle(0x284b3b, 1);
    g.fillCircle(32, 22, 16);
    g.generateTexture(key, 64, 84);
    g.destroy();
  }

  private static makePortalArch(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.58);
    g.fillEllipse(44, 78, 72, 18);
    g.fillStyle(0x38bdf8, 0.25);
    g.fillRoundedRect(22, 22, 44, 56, 20);
    g.lineStyle(12, 0x374151, 1);
    g.strokeRoundedRect(16, 16, 56, 66, 26);
    g.fillStyle(0x38bdf8, 1);
    g.fillCircle(44, 16, 4);
    g.fillStyle(0xfbbf24, 1);
    g.fillCircle(22, 34, 3);
    g.fillCircle(66, 34, 3);
    g.generateTexture(key, 88, 88);
    g.destroy();
  }

  private static makeLightTexture(scene: Phaser.Scene, key: string, size: number): void {
    if (scene.textures.exists(key)) return;
    const canvas = scene.textures.createCanvas(key, size, size)!;
    const ctx = canvas.context;
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 6, half, half, half);
    grad.addColorStop(0, 'rgba(255, 232, 185, 1.0)');
    grad.addColorStop(0.5, 'rgba(255, 190, 120, 0.6)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvas.refresh();
  }

  private static makeConeLight(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const canvas = scene.textures.createCanvas(key, 380, 260)!;
    const ctx = canvas.context;
    const grad = ctx.createRadialGradient(20, 130, 10, 20, 130, 350);
    grad.addColorStop(0, 'rgba(255, 245, 220, 1.0)');
    grad.addColorStop(0.65, 'rgba(220, 235, 255, 0.55)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(16, 130);
    ctx.lineTo(370, 15);
    ctx.lineTo(370, 245);
    ctx.closePath();
    ctx.fill();
    canvas.refresh();
  }
}
