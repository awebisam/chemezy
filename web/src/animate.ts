type Step = (progress: number) => void;

interface Animation {
  elapsed: number;
  seconds: number;
  step: Step;
  done: () => void;
}

const running = new Set<Animation>();

/** Calls `step` with 0 to 1 over the given time. Await it to wait for the end. */
export function animate(seconds: number, step: Step): Promise<void> {
  return new Promise((done) => running.add({ elapsed: 0, seconds, step, done }));
}

/** Moves every animation forward. Called once per frame. */
export function advanceAnimations(delta: number) {
  for (const animation of running) {
    animation.elapsed += delta;
    const progress = Math.min(animation.elapsed / animation.seconds, 1);
    animation.step(progress);
    if (progress === 1) {
      running.delete(animation);
      animation.done();
    }
  }
}

/** Starts and stops gently instead of moving at one speed. */
export const smooth = (t: number) => t * t * (3 - 2 * t);
