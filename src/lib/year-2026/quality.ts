/** Frames a new setting needs before its times mean anything, and frames to judge it by. */
const SETTLE = 12;
const WINDOW = 32;
/** The first pictures upload textures and say nothing about the device. */
const WARM_UP = 40;
/** A lower quality that wins less than this much time is not worth its blur. */
const WORTH_IT = 0.88;

const median = (values: readonly number[]) => [...values].sort((a, b) => a - b)[values.length >> 1];

/**
 * Finds the best quality a device can draw in time. Level 0 is the best one. Phones that
 * save power draw 30 pictures a second whatever they are given, so when even the
 * lowest level is no faster, the best one comes back and stays.
 */
export function createQualityWatch(levels: number, slowFrame: number) {
  let level = 0;
  let skip = WARM_UP;
  let done = false;
  let first = 0;
  let times: number[] = [];

  /** Takes the time of one frame. Returns the new level when it has to change. */
  return (elapsed: number): number | null => {
    if (done) return null;
    if (skip > 0) {
      skip -= 1;
      return null;
    }
    times.push(elapsed);
    if (times.length < WINDOW) return null;
    const time = median(times);
    times = [];
    if (time <= slowFrame) return null;
    if (level === 0) first = time;
    if (level < levels - 1) level += 1;
    else {
      done = true;
      if (time < first * WORTH_IT) return null;
      level = 0;
    }
    skip = SETTLE;
    return level;
  };
}
