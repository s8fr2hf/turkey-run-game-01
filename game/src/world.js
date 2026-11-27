// The game's rules and state, with no drawing and no browser in it: the running turkey, the
// farmer closing in behind it, the obstacles and pickups scrolling past, the three zones of the
// escape, score, distance, lives and the win. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens or
// sound. Nothing here allocates after createWorld returns.
import {
  ESCAPE_METRES, FARMER, FIELD, LIVES, OBSTACLES, PICKUPS, PICKUP_SPAWN, POOL_SIZE,
  PX_PER_METRE, SPAWN, SPEED, TURKEY, ZONES,
} from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_PUDDLE = 'puddle';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';

export const PICK_CORN = 'corn';
export const PICK_PIE = 'pie';
export const PICK_FEATHER = 'feather';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ZONE = 8;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** The obstacle kinds the turkey can meet at this distance into the escape. */
function kindsAt(metres) {
  const kinds = [KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_PUDDLE];
  if (metres > 80) kinds.push(KIND_KNIFE);
  if (metres >= ZONES[1].until) kinds.push(KIND_KNIFE, KIND_KNIFE);
  if (metres >= ZONES[2].until) kinds.push(KIND_OVEN, KIND_OVEN, KIND_KNIFE);
  return kinds;
}

export function createWorld(random) {
  const turkey = {
    y: FIELD.groundY - TURKEY.height, vy: 0, onGround: true,
    sliding: false, invulnerable: 0, feather: 0,
  };
  const obstacles = [];
  const pickups = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, scored: false });
    pickups.push({ active: false, kind: PICK_CORN, x: 0, y: 0, size: 0, bob: 0 });
  }
  const state = {
    turkey, obstacles, pickups,
    score: 0, bonus: 0, lives: LIVES, distance: 0, metres: 0,
    zone: 0, speed: SPEED.base, gap: FARMER.startGap, elapsed: 0,
    obstacleTimer: 1.2, pickupTimer: 2.0, over: null,
  };

  function reset() {
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.sliding = false;
    turkey.invulnerable = 0;
    turkey.feather = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    state.score = 0;
    state.bonus = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.metres = 0;
    state.zone = 0;
    state.speed = SPEED.base;
    state.gap = FARMER.startGap;
    state.elapsed = 0;
    state.obstacleTimer = 1.2;
    state.pickupTimer = 2.0;
    state.over = null;
  }

  function zoneAt(metres) {
    return metres < ZONES[0].until ? 0 : metres < ZONES[1].until ? 1 : 2;
  }

  function runSpeed() {
    let speed = SPEED.base + SPEED.perZone * state.zone + SPEED.perMetre * state.metres;
    if (turkey.feather > 0) speed += 90;
    return Math.min(SPEED.max + 90, speed);
  }

  function freeObstacle() {
    for (let index = 0; index < obstacles.length; index += 1) {
      if (!obstacles[index].active) return obstacles[index];
    }
    return null;
  }

  function freePickup() {
    for (let index = 0; index < pickups.length; index += 1) {
      if (!pickups[index].active) return pickups[index];
    }
    return null;
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    const kinds = kindsAt(state.metres);
    const kind = kinds[Math.floor(random() * kinds.length)];
    const spec = OBSTACLES[kind];
    item.active = true;
    item.kind = kind;
    item.width = spec.width;
    item.height = spec.height;
    item.x = FIELD.width + 40 + random() * 60;
    // A hanging knife dangles at head height, low enough to catch a standing turkey
    // (its blade ends 48 px above the ground) but high enough to slide under.
    item.y = spec.hang ? FIELD.groundY - 78 : FIELD.groundY - spec.height;
    item.scored = false;
  }

  function spawnPickup() {
    const item = freePickup();
    if (item === null) return;
    const roll = random();
    const kind = roll < PICKUP_SPAWN.featherChance ? PICK_FEATHER
      : roll < PICKUP_SPAWN.featherChance + PICKUP_SPAWN.pieChance ? PICK_PIE : PICK_CORN;
    const spec = PICKUPS[kind];
    item.active = true;
    item.kind = kind;
    item.size = spec.size;
    item.x = FIELD.width + 40;
    // Corn and pie sit where a jump can reach them; a feather floats higher.
    item.y = kind === PICK_FEATHER
      ? FIELD.groundY - 190 - random() * 60
      : FIELD.groundY - 60 - random() * 130;
    item.bob = random() * Math.PI * 2;
  }

  function turkeyBox() {
    const height = turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
    return {
      x: TURKEY.x, y: turkey.y + (TURKEY.height - height),
      width: TURKEY.width, height,
    };
  }

  function stumble() {
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    state.gap = Math.max(0, state.gap - FARMER.lunge);
    if (state.lives <= 0 || state.gap <= FARMER.catchGap) {
      state.over = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /**
   * One fixed step. `jump` is true only on the frame the jump key was pressed; `slide` is held.
   * With `harmless` set (the title screen's backdrop) the world scrolls but nothing touches the
   * turkey and nothing scores.
   */
  function step(dt, jump, slide, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.speed = runSpeed();
    const speed = state.speed;

    if (!harmless) {
      state.distance += speed * dt;
      state.metres = state.distance / PX_PER_METRE;
      const zone = zoneAt(state.metres);
      if (zone !== state.zone) {
        state.zone = zone;
        events |= EVENT_ZONE;
      }
      state.score = Math.floor(state.metres) + state.bonus;
      if (state.metres >= ESCAPE_METRES) {
        state.over = 'escaped';
        return EVENT_OVER;
      }
    }

    // The turkey's jump and slide.
    if (turkey.onGround && jump && !turkey.sliding) {
      turkey.vy = -TURKEY.jumpSpeed;
      turkey.onGround = false;
    }
    turkey.sliding = slide && turkey.onGround;
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= FIELD.groundY - TURKEY.height) {
        turkey.y = FIELD.groundY - TURKEY.height;
        turkey.vy = 0;
        turkey.onGround = true;
      }
    }
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (turkey.feather > 0) turkey.feather = Math.max(0, turkey.feather - dt);

    // The farmer: he lunges on a stumble and drifts back while the turkey runs clean.
    if (!harmless) {
      state.gap = Math.min(FARMER.startGap + 40, state.gap + FARMER.fallBack * dt);
      if (state.gap <= FARMER.catchGap) {
        state.over = 'caught';
        return EVENT_OVER;
      }
    }

    // Spawn and scroll the obstacles.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const interval = Math.max(SPAWN.min, SPAWN.base + SPAWN.perZone * state.zone);
      state.obstacleTimer += interval + random() * SPAWN.jitter;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer += PICKUP_SPAWN.interval + random() * PICKUP_SPAWN.jitter;
    }

    const box = turkeyBox();
    for (let index = 0; index < obstacles.length; index += 1) {
      const item = obstacles[index];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < -20) {
        item.active = false;
        continue;
      }
      if (!item.scored && item.x + item.width < TURKEY.x) {
        item.scored = true;
        if (!harmless) state.bonus += OBSTACLES[item.kind].points;
      }
      if (harmless || turkey.invulnerable > 0 || turkey.feather > 0) continue;
      if (!overlaps(item, box)) continue;
      item.active = false;
      events |= stumble();
      if (events & EVENT_OVER) return events;
    }

    for (let index = 0; index < pickups.length; index += 1) {
      const item = pickups[index];
      if (!item.active) continue;
      item.x -= speed * dt;
      item.bob += dt * 4;
      if (item.x + item.size < -20) {
        item.active = false;
        continue;
      }
      if (harmless) continue;
      const pickupBox = { x: item.x, y: item.y + Math.sin(item.bob) * 4, width: item.size, height: item.size };
      if (!overlaps(pickupBox, box)) continue;
      item.active = false;
      if (item.kind === PICK_CORN) state.bonus += PICKUPS.corn.points;
      else if (item.kind === PICK_PIE) state.bonus += PICKUPS.pie.points;
      else turkey.feather = PICKUPS.feather.seconds;
      events |= EVENT_PICKUP;
    }

    return events;
  }

  reset();
  return { state, reset, step, turkeyBox };
}
