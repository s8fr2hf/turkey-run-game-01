// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is drawn from flat shapes: a sunset farm, a barn and hay in the farmyard,
// fences in the barnyard, a tiled kitchen wall in the last stretch, a turkey that runs, jumps
// and slides, and the farmer chasing it from behind. Canvas text for the HUD and the panels.
import { ESCAPE_METRES, FARMER, FIELD, FONT, LIVES, PALETTE, TURKEY, ZONES } from './config.js';
import { KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PUDDLE, KIND_PUMPKIN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 640, top: 120, line: 34, bottom: 76 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline = 'alphabetic') {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function ellipse(cx, cy, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, width, height, color) {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  }

  /** Sunset sky, sun, drifting clouds and two hill lines that scroll slower than the ground. */
  function drawSky(state) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);

    ellipse(1060, 110, 52, 52, PALETTE.sun);
    ellipse(1060, 110, 70, 70, 'rgba(255, 209, 102, 0.25)');

    const scroll = state.distance;
    for (let index = 0; index < 4; index += 1) {
      const cx = ((index * 380 - scroll * 0.12) % 1520 + 1520) % 1520 - 120;
      const cy = 70 + index * 42;
      ellipse(cx, cy, 62, 20, PALETTE.cloud);
      ellipse(cx + 38, cy + 6, 44, 16, PALETTE.cloud);
    }

    // Far hills, then near hills, each scrolling at its own pace.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const hill = 540 + Math.sin((x + scroll * 0.25) * 0.006) * 36;
      context.lineTo(x, hill);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();

    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const hill = 580 + Math.sin((x + scroll * 0.5) * 0.008 + 2) * 26;
      context.lineTo(x, hill);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  /** The kitchen's tiled wall, window and hanging pans, for the last stretch of the escape. */
  function drawKitchenWall(state) {
    rect(0, 0, FIELD.width, FIELD.groundY, PALETTE.tile);
    context.fillStyle = PALETTE.tileDark;
    for (let row = 0; row < 9; row += 1) {
      for (let col = -1; col < 17; col += 1) {
        const offset = row % 2 === 0 ? 0 : 40;
        context.fillRect(col * 80 + offset, row * 72, 76, 68);
      }
    }
    // A window onto the yard the turkey is running from.
    rect(90, 90, 220, 170, '#f7b267');
    rect(100, 100, 200, 150, '#ffe9b8');
    ellipse(250, 150, 30, 30, PALETTE.sun);
    rect(195, 88, 10, 174, PALETTE.tileDark);
    rect(88, 168, 224, 10, PALETTE.tileDark);
    // Hanging pans and a shelf of jars, scrolling slowly past.
    const scroll = state.distance;
    for (let index = 0; index < 5; index += 1) {
      const px = ((index * 300 - scroll * 0.3) % 1500 + 1500) % 1500 - 110;
      context.fillStyle = '#3a3f4a';
      context.beginPath();
      context.arc(px, 330, 34, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#565d6b';
      context.beginPath();
      context.arc(px, 330, 24, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** The ground: dirt with a grass strip outdoors, floorboards in the kitchen. */
  function drawGround(state) {
    if (state.zone === 2) {
      rect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY, '#8a6a44');
      context.fillStyle = '#6e5233';
      for (let x = 0; x < FIELD.width; x += 120) rect(x, FIELD.groundY + 30, 116, 4);
      return;
    }
    rect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY, PALETTE.ground);
    rect(0, FIELD.groundY, FIELD.width, 14, PALETTE.grass);
    // Grass tufts scrolling with the world.
    const scroll = state.distance;
    context.fillStyle = PALETTE.grassDark;
    for (let index = 0; index < 26; index += 1) {
      const gx = ((index * 97 - scroll) % 1400 + 1400) % 1400 - 60;
      context.beginPath();
      context.moveTo(gx, FIELD.groundY + 14);
      context.lineTo(gx + 5, FIELD.groundY + 2);
      context.lineTo(gx + 10, FIELD.groundY + 14);
      context.closePath();
      context.fill();
    }
  }

  /** Barn, fence posts and haystacks scrolling past in the farmyard and barnyard. */
  function drawFarmProps(state) {
    if (state.zone === 2) return;
    const scroll = state.distance;
    // The barn stands far back and scrolls slowly.
    const barnX = ((1000 - scroll * 0.35) % 2600 + 2600) % 2600 - 700;
    rect(barnX, 420, 260, 200, PALETTE.barn);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(barnX - 20, 420);
    context.lineTo(barnX + 130, 330);
    context.lineTo(barnX + 280, 420);
    context.closePath();
    context.fill();
    rect(barnX + 105, 520, 50, 100, PALETTE.barnRoof);
    context.fillStyle = PALETTE.text;
    context.beginPath();
    context.moveTo(barnX + 130, 500);
    context.lineTo(barnX + 155, 520);
    context.lineTo(barnX + 105, 520);
    context.closePath();
    context.fill();
    // Fence posts along the ground, scrolling at full speed.
    context.fillStyle = PALETTE.fence;
    for (let index = 0; index < 12; index += 1) {
      const fx = ((index * 130 - scroll) % 1560 + 1560) % 1560 - 140;
      context.fillRect(fx, FIELD.groundY - 52, 10, 52);
    }
    context.fillRect(0, FIELD.groundY - 44, FIELD.width, 6);
    context.fillRect(0, FIELD.groundY - 24, FIELD.width, 6);
    // A haystack rolling by now and then.
    const hayX = ((1500 - scroll * 0.8) % 2400 + 2400) % 2400 - 600;
    ellipse(hayX, FIELD.groundY, 70, 46, PALETTE.hay);
    ellipse(hayX, FIELD.groundY - 8, 46, 30, '#f2c94c');
  }

  /** The turkey: tail fan, body, head, beak and wattle, legs running, wings out when jumping.
   *  It blinks while invulnerable after a stumble, except on an end screen, where the game is
   *  over and the turkey stays visible. */
  function drawTurkey(state, screen) {
    const turkey = state.turkey;
    const box = { x: TURKEY.x, y: turkey.y, width: TURKEY.width, height: TURKEY.height };
    if (turkey.invulnerable > 0 && screen !== SCREEN_OVER && screen !== SCREEN_ESCAPED
      && Math.floor(turkey.invulnerable * 10) % 2 === 0) return;
    const cx = box.x + box.width / 2;
    const feet = box.y + box.height;
    const run = Math.sin(state.elapsed * 16);
    const golden = turkey.feather > 0;

    if (turkey.sliding) {
      // Low and long, tail streaming behind.
      ellipse(cx, feet - 12, 40, 14, PALETTE.turkeyBody);
      for (let index = 0; index < 3; index += 1) {
        context.fillStyle = PALETTE.tail[index];
        context.beginPath();
        context.arc(cx - 34 - index * 8, feet - 14, 16 - index * 3, 0, Math.PI * 2);
        context.fill();
      }
      ellipse(cx + 26, feet - 26, 13, 11, PALETTE.head);
      context.fillStyle = PALETTE.beak;
      context.beginPath();
      context.moveTo(cx + 38, feet - 28);
      context.lineTo(cx + 52, feet - 24);
      context.lineTo(cx + 38, feet - 20);
      context.closePath();
      context.fill();
      return;
    }

    // Legs: two strokes alternating while running, tucked while airborne.
    context.strokeStyle = PALETTE.leg;
    context.lineWidth = 5;
    context.beginPath();
    if (turkey.onGround) {
      context.moveTo(cx - 10, feet - 8);
      context.lineTo(cx - 10 + run * 10, feet);
      context.moveTo(cx + 10, feet - 8);
      context.lineTo(cx + 10 - run * 10, feet);
    } else {
      context.moveTo(cx - 10, feet - 8);
      context.lineTo(cx - 16, feet - 2);
      context.moveTo(cx + 10, feet - 8);
      context.lineTo(cx + 16, feet - 2);
    }
    context.stroke();

    // Tail fan: four feathers fanning up and back from behind the body.
    for (let index = 0; index < 4; index += 1) {
      const angle = -2.35 + index * 0.42;
      const length = 46 - index * 5;
      const fx = cx - 12 + Math.cos(angle) * length * 0.5;
      const fy = feet - 30 + Math.sin(angle) * length * 0.5;
      context.fillStyle = golden && index % 2 === 0 ? PALETTE.feather : PALETTE.tail[index];
      context.beginPath();
      context.ellipse(fx, fy, length / 2, 11, angle, 0, Math.PI * 2);
      context.fill();
    }
    // Body.
    ellipse(cx, feet - 24, 26, 28, golden ? '#c98a3a' : PALETTE.turkeyBody);
    ellipse(cx + 4, feet - 20, 16, 20, PALETTE.turkeyDark);
    // Wing: tucked while running, raised while jumping.
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    if (turkey.onGround) context.ellipse(cx - 4, feet - 26, 14, 10, -0.4, 0, Math.PI * 2);
    else context.ellipse(cx - 14, feet - 44, 16, 7, -0.9, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle, eye.
    ellipse(cx + 16, feet - 56, 13, 12, PALETTE.head);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 26, feet - 58);
    context.lineTo(cx + 42, feet - 54);
    context.lineTo(cx + 26, feet - 50);
    context.closePath();
    context.fill();
    rect(cx + 24, feet - 48, 5, 10, PALETTE.wattle);
    context.fillStyle = '#222';
    context.beginPath();
    context.arc(cx + 20, feet - 60, 2.5, 0, Math.PI * 2);
    context.fill();
  }

  /** The farmer, chasing from behind: hat, shirt, overalls, arms reaching for the turkey. */
  function drawFarmer(state) {
    const fx = TURKEY.x - state.gap - FARMER.width;
    if (fx + FARMER.width < -20) return;
    const feet = FIELD.groundY;
    const run = Math.sin(state.elapsed * 14);
    const close = state.gap < 90;
    // Legs.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(fx + 28, feet - 52);
    context.lineTo(fx + 28 + run * 14, feet);
    context.moveTo(fx + 48, feet - 52);
    context.lineTo(fx + 48 - run * 14, feet);
    context.stroke();
    // Body: overalls over a shirt.
    rect(fx + 16, feet - 104, 44, 54, PALETTE.farmerShirt);
    rect(fx + 20, feet - 96, 36, 46, PALETTE.farmerOveralls);
    // Arms reaching forward, longer when he is close.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(fx + 52, feet - 92);
    context.lineTo(fx + 52 + (close ? 34 : 22), feet - 78 - run * 4);
    context.stroke();
    // Head and hat.
    ellipse(fx + 38, feet - 116, 15, 15, PALETTE.farmerSkin);
    rect(fx + 20, feet - 136, 36, 8, PALETTE.farmerHat);
    rect(fx + 26, feet - 152, 24, 18, PALETTE.farmerHat);
    // A shout when he is close enough to grab.
    if (close) text('GOBBLE!', fx + 38, feet - 168, 22, PALETTE.danger, 'center');
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y, 8, item.height);
    context.fillRect(item.x + item.width - 8, item.y, 8, item.height);
    context.fillRect(item.x, item.y + 8, item.width, 7);
    context.fillRect(item.x, item.y + 30, item.width, 7);
  }

  function drawHay(item) {
    ellipse(item.x + item.width / 2, item.y + item.height, item.width / 2, item.height / 2 + 8, PALETTE.hay);
    ellipse(item.x + item.width / 2, item.y + item.height - 6, item.width / 3, item.height / 3, '#f2c94c');
    context.strokeStyle = '#b98a2e';
    context.lineWidth = 2;
    for (let index = 0; index < 3; index += 1) {
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + item.height, 14 + index * 12, Math.PI, 0);
      context.stroke();
    }
  }

  function drawPumpkin(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + 6;
    ellipse(cx, cy, item.width / 2, item.height / 2, '#e8702a');
    context.strokeStyle = '#c85a1d';
    context.lineWidth = 3;
    for (const offset of [-16, 0, 16]) {
      context.beginPath();
      context.ellipse(cx + offset, cy, 8, item.height / 2 - 4, 0, 0, Math.PI * 2);
      context.stroke();
    }
    rect(cx - 4, item.y - 6, 8, 12, '#4a7030');
  }

  function drawPuddle(item) {
    ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, '#5aa9e6');
    ellipse(item.x + item.width / 2 - 12, item.y + item.height / 2 - 2, item.width / 4, 3, '#bfe3ff');
  }

  function drawKnife(item, time) {
    // A carving knife dangling from a rope, swaying as the turkey runs under it.
    const cx = item.x + item.width / 2;
    const sway = Math.sin(time * 2 + item.x * 0.01) * 6;
    context.strokeStyle = '#6b4a2a';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(cx, 0);
    context.lineTo(cx + sway, item.y);
    context.stroke();
    context.save();
    context.translate(cx + sway, item.y);
    context.rotate(Math.sin(time * 2 + item.x * 0.01) * 0.12);
    rect(-7, 0, 14, 12, PALETTE.knifeHandle);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(-13, 12);
    context.lineTo(13, 12);
    context.lineTo(0, item.height);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawOven(item) {
    rect(item.x, item.y, item.width, item.height, PALETTE.oven);
    rect(item.x + 8, item.y + 8, item.width - 16, 26, '#565d6b');
    // The glowing door: the turkey must clear the whole hot box.
    context.fillStyle = PALETTE.ovenGlow;
    context.fillRect(item.x + 18, item.y + 46, item.width - 36, 62);
    context.fillStyle = '#ffb85c';
    context.fillRect(item.x + 18, item.y + 46, item.width - 36, 10);
    rect(item.x + item.width - 24, item.y + 116, 12, 6, '#c9ced6');
    rect(item.x + 14, item.y - 22, 30, 22, '#2f333d');
  }

  function drawObstacles(state) {
    for (const item of state.obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_PUMPKIN) drawPumpkin(item);
      else if (item.kind === KIND_PUDDLE) drawPuddle(item);
      else if (item.kind === KIND_KNIFE) drawKnife(item, state.elapsed);
      else if (item.kind === KIND_OVEN) drawOven(item);
    }
  }

  function drawPickups(state) {
    for (const item of state.pickups) {
      if (!item.active) continue;
      const bobY = item.y + Math.sin(item.bob) * 4;
      const cx = item.x + item.size / 2;
      const cy = bobY + item.size / 2;
      if (item.kind === 'corn') {
        ellipse(cx, cy, 9, 13, PALETTE.corn);
        context.strokeStyle = '#d9a520';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(cx - 5, cy - 8);
        context.lineTo(cx + 5, cy + 8);
        context.moveTo(cx + 5, cy - 8);
        context.lineTo(cx - 5, cy + 8);
        context.stroke();
        context.fillStyle = PALETTE.grass;
        context.beginPath();
        context.moveTo(cx - 10, cy + 8);
        context.lineTo(cx, cy + 18);
        context.lineTo(cx + 10, cy + 8);
        context.closePath();
        context.fill();
      } else if (item.kind === 'pie') {
        context.fillStyle = PALETTE.pie;
        context.beginPath();
        context.moveTo(cx, cy);
        context.arc(cx, cy, 15, -0.5, 0.9);
        context.closePath();
        context.fill();
        context.fillStyle = '#e8b64c';
        context.beginPath();
        context.arc(cx, cy, 15, -0.5, 0.9);
        context.lineTo(cx, cy);
        context.closePath();
        context.fill();
        ellipse(cx + 4, cy + 2, 4, 4, '#a63d2f');
      } else {
        // The golden feather glows.
        context.fillStyle = 'rgba(255, 217, 74, 0.25)';
        context.beginPath();
        context.arc(cx, cy, 22, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.feather;
        context.beginPath();
        context.ellipse(cx, cy, 6, 14, 0.5, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#c98a3a';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(cx, cy - 12);
        context.lineTo(cx + 4, cy + 12);
        context.stroke();
      }
    }
  }

  function drawHud(state) {
    text(`Score ${state.score}`, 24, 18, 28, PALETTE.text, 'left', 'top');
    const left = Math.max(0, Math.ceil(ESCAPE_METRES - state.metres));
    text(`${left} m to freedom`, FIELD.width / 2, 18, 28, PALETTE.text, 'center', 'top');
    text(ZONES[state.zone].name, FIELD.width - 24, 18, 28, PALETTE.text, 'right', 'top');
    // Lives as little turkey heads, filled while the turkey still has them.
    for (let life = 0; life < LIVES; life += 1) {
      const lx = FIELD.width - 24 - (LIVES - life) * 34;
      ellipse(lx + 10, 66, 11, 10, life < state.lives ? PALETTE.head : 'rgba(255,246,232,0.25)');
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(229,83,75,0.25)';
      context.fillRect(lx + 14, 68, 4, 7);
    }
    if (state.turkey.feather > 0) {
      text('GOLDEN FEATHER!', FIELD.width / 2, 56, 22, PALETTE.feather, 'center', 'top');
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PANEL ? PALETTE.panel : '#000';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 76, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. The farmer is coming faster.',
    'Run 1000 m from the farmyard to freedom.',
    'Jump the fences and the oven — slide under the knives.',
    'Space / ↑ / click to jump, ↓ to slide, P to pause.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits. The oven stays hot.'];
  const CAUGHT_LINES = ['', '', 'The farmer caught up with you.'];
  const ESCAPED_LINES = ['', '', 'You made it past the kitchen and into the wild.'];

  /** Paint one frame: the world, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#11141b';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (state.zone === 2) drawKitchenWall(state);
    else drawSky(state);
    drawGround(state);
    drawFarmProps(state);
    drawObstacles(state);
    drawPickups(state);
    drawFarmer(state);
    drawTurkey(state, screen);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = `Best score ${best}`;
      drawPanel('GOBBLE DASH', TITLE_LINES, 'Press Space or click to run');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      CAUGHT_LINES[0] = `Score ${state.score}`;
      CAUGHT_LINES[1] = `Best ${best}  ·  ${Math.floor(state.metres)} m run`;
      drawPanel('Caught for dinner', CAUGHT_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = `Score ${state.score}`;
      ESCAPED_LINES[1] = `Best ${best}  ·  1000 m escaped`;
      drawPanel('Escaped!', ESCAPED_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
