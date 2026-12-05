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
    // 1. Universal LPC 64x64 Character, NPC & Monster Spritesheets
    scene.load.spritesheet('spr_player', 'assets/player_vanguard.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_cmdr', 'assets/npc_cmdr.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_smith', 'assets/npc_smith.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_husk', 'assets/enemy_husk.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_cyborg', 'assets/enemy_cyborg.png', { frameWidth: 64, frameHeight: 64 });
    scene.load.spritesheet('spr_boss', 'assets/boss_assimilator.png', { frameWidth: 64, frameHeight: 64 });

    // 2. Cainos Top-Down Environment Tiles & Props (32x32 grid)
    scene.load.spritesheet('spr_grass', 'assets/tiles_grass.png', { frameWidth: 32, frameHeight: 32 });
    scene.load.spritesheet('spr_stone', 'assets/tiles_stone.png', { frameWidth: 32, frameHeight: 32 });
    scene.load.image('img_props', 'assets/props_ruins.png');

    // 3. Shikashi / RPG 32x32 Icon Spritesheet
    scene.load.spritesheet('spr_icons', 'assets/icons_rpg.png', { frameWidth: 32, frameHeight: 32 });
  }

  static setupAnimationsAndFallbacks(scene: Phaser.Scene): void {
    // Generate procedural fallbacks for any asset not yet uploaded
    this.ensureHumanoidFallback(scene, 'spr_player', 0x3b4d63, 0x38bdf8);
    this.ensureHumanoidFallback(scene, 'spr_cmdr', 0x4d5d2a, 0xfbbf24);
    this.ensureHumanoidFallback(scene, 'spr_smith', 0x7c2d12, 0xf97316);
    this.ensureHumanoidFallback(scene, 'spr_husk', 0x3f5243, 0xef4444);
    this.ensureHumanoidFallback(scene, 'spr_cyborg', 0x27272a, 0xff1e56);
    this.ensureHumanoidFallback(scene, 'spr_boss', 0x7f1d1d, 0xff1e56);

    this.makePet(scene, 'tex_pet');
    this.makeLootBox(scene, 'tex_loot');
    this.makeTree(scene, 'tex_tree');
    this.makePortalArch(scene, 'tex_portal');
    this.makeLightTexture(scene, 'tex_light', 256);
    this.makeConeLight(scene, 'tex_flashlight');

    // Register 4-direction LPC walk & slash animations for every loaded spritesheet
    for (const key of LPC_KEYS) {
      this.registerLPCAnims(scene, key);
    }
  }

  private static registerLPCAnims(scene: Phaser.Scene, key: string): void {
    const tex = scene.textures.get(key);
    const totalFrames = tex.frameTotal - 1; // exclude __BASE

    // Standard Universal LPC sheet: 13 columns per row (832px wide)
    // Walk rows: Up = row 8 (104..112), Left = row 9 (117..125), Down = row 10 (130..138), Right = row 11 (143..151)
    // Slash rows: Up = row 12 (156..161), Left = row 13 (169..174), Down = row 14 (182..187), Right = row 15 (195..200)
    const isFullLPC = totalFrames >= 152;
    const cols = 13;

    const dirs: { name: string; walkRow: number; slashRow: number }[] = [
      { name: 'up', walkRow: 8, slashRow: 12 },
      { name: 'left', walkRow: 9, slashRow: 13 },
      { name: 'down', walkRow: 10, slashRow: 14 },
      { name: 'right', walkRow: 11, slashRow: 15 }
    ];

    for (const d of dirs) {
      const walkKey = `${key}_walk_${d.name}`;
      if (!scene.anims.exists(walkKey)) {
        const start = isFullLPC ? d.walkRow * cols + 1 : 0;
        const end = isFullLPC ? d.walkRow * cols + 8 : 0;
        scene.anims.create({
          key: walkKey,
          frames: scene.anims.generateFrameNumbers(key, { start, end }),
          frameRate: 11,
          repeat: -1
        });
      }

      const idleKey = `${key}_idle_${d.name}`;
      if (!scene.anims.exists(idleKey)) {
        const frame = isFullLPC ? d.walkRow * cols : 0;
        scene.anims.create({
          key: idleKey,
          frames: [{ key, frame }],
          frameRate: 1
        });
      }

      const slashKey = `${key}_slash_${d.name}`;
      if (!scene.anims.exists(slashKey)) {
        const hasSlash = totalFrames >= 201;
        const start = hasSlash ? d.slashRow * cols : isFullLPC ? d.walkRow * cols : 0;
        const end = hasSlash ? d.slashRow * cols + 5 : isFullLPC ? d.walkRow * cols + 3 : 0;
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

  public static hasValidTiles(scene: Phaser.Scene): boolean {
    if (!scene.textures.exists('spr_grass')) return false;
    const tex = scene.textures.get('spr_grass');
    return tex.key !== '__MISSING' && tex.frameTotal > 2;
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
    g.fillStyle(0xfbbf24, 0.32);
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
    g.fillStyle(0x000000, 0.52);
    g.fillEllipse(32, 74, 48, 16);
    g.fillStyle(0x2b211b, 1);
    g.fillRect(24, 42, 16, 32);
    g.fillStyle(0x14261c, 1);
    g.fillCircle(32, 32, 26);
    g.fillStyle(0x1e3a29, 1);
    g.fillCircle(24, 28, 18);
    g.fillCircle(40, 29, 17);
    g.fillStyle(0x2d543c, 1);
    g.fillCircle(32, 22, 16);
    g.generateTexture(key, 64, 84);
    g.destroy();
  }

  private static makePortalArch(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.55);
    g.fillEllipse(44, 78, 72, 18);
    g.fillStyle(0xfbbf24, 0.25);
    g.fillRoundedRect(22, 22, 44, 56, 20);
    g.lineStyle(12, 0x4b5563, 1);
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
    const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
    grad.addColorStop(0, 'rgba(255, 240, 200, 1.0)');
    grad.addColorStop(0.45, 'rgba(255, 195, 130, 0.55)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvas.refresh();
  }

  private static makeConeLight(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const canvas = scene.textures.createCanvas(key, 340, 230)!;
    const ctx = canvas.context;
    const grad = ctx.createRadialGradient(20, 115, 8, 20, 115, 310);
    grad.addColorStop(0, 'rgba(235, 250, 255, 0.98)');
    grad.addColorStop(0.6, 'rgba(180, 225, 255, 0.48)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(16, 115);
    ctx.lineTo(330, 15);
    ctx.lineTo(330, 215);
    ctx.closePath();
    ctx.fill();
    canvas.refresh();
  }
}
