// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real rules
// forward from a fresh world for a fixed stretch, steered by a simple autopilot (jump the
// fences, hay, pumpkins, puddles and ovens; slide under the hanging knives), so the frame is
// what a short game really looks like and the same seed always gives the same frame.
import { FIELD, OBSTACLES, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 3;
const PLAY_SECONDS = 14;
const KITCHEN_METRES = 720;
const KITCHEN_EXTRA_SECONDS = 5;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot starts its jump or slide. */
const JUMP_AHEAD = 0.24;
const SLIDE_AHEAD_PX = 170;

/** The nearest obstacle still ahead of the turkey, or null when the road is clear. */
function nextObstacle(state) {
  let nearest = null;
  for (let index = 0; index < state.obstacles.length; index += 1) {
    const item = state.obstacles[index];
    if (!item.active || item.x + item.width < TURKEY.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  return nearest;
}

/** Jump the low things, slide under the knives; do nothing when the road is clear. */
function autopilot(state) {
  const obstacle = nextObstacle(state);
  if (obstacle === null) return { jump: false, slide: false };
  const gapPx = obstacle.x - (TURKEY.x + TURKEY.width);
  const pass = OBSTACLES[obstacle.kind].pass;
  if (pass === 'jump') {
    return { jump: gapPx / state.speed < JUMP_AHEAD && state.turkey.onGround, slide: false };
  }
  return { jump: false, slide: gapPx < SLIDE_AHEAD_PX && state.turkey.onGround };
}

/** A hurried pilot: it jumps far too late and never slides, so the farmer catches it. */
function clumsyPilot(state) {
  const obstacle = nextObstacle(state);
  if (obstacle === null) return { jump: false, slide: false };
  const gapPx = obstacle.x - (TURKEY.x + TURKEY.width);
  return { jump: gapPx / state.speed < 0.05 && state.turkey.onGround, slide: false };
}

function drive(world, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const move = pilot(world.state);
    if (world.step(STEP, move.jump, move.slide, false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, false, false, true);
    }
    // The title frame stays clean: no obstacle or pickup in the way of the turkey.
    for (const item of world.state.obstacles) item.active = false;
    for (const item of world.state.pickups) item.active = false;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    drive(world, PLAY_SECONDS, autopilot);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    // Run forward until the turkey reaches the kitchen, then a little further in.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const move = autopilot(world.state);
      if (world.step(STEP, move.jump, move.slide, false) & EVENT_OVER) break;
      if (world.state.metres >= KITCHEN_METRES) break;
    }
    drive(world, KITCHEN_EXTRA_SECONDS, autopilot);
    const over = world.state.over !== null;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // The end scene: a hurried turkey that stumbles until the farmer grabs it.
  drive(world, END_LIMIT_SECONDS, clumsyPilot);
  const escaped = world.state.over === 'escaped';
  return { screen: escaped ? SCREEN_ESCAPED : SCREEN_OVER, best: world.state.score };
}
