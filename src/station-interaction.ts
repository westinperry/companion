import type { TrailGesture, TrailStation } from './winding-path.js';
import { isLookName } from './looks.js';

export interface StationStep {
  duration: number;
  clip?: string;
  yaw?: number;
  faceYaw?: number;
  gesture?: TrailGesture;
  event?: string;
}

export interface StationEvent {
  type: 'start' | 'step' | 'complete' | 'cancel';
  station: TrailStation;
  stepIndex: number;
  cue?: string;
  /** The look just applied by this event, when an available actor changed appearance. */
  look?: string;
}

export function validateStationLook({ id, look, lookCue, steps }: {
  id: string; look?: unknown; lookCue?: unknown; steps?: readonly StationStep[];
}) {
  if (look !== undefined && !isLookName(look))
    throw Error(`Station "${id}" needs a nonempty look name.`);
  if (lookCue === undefined) return;
  if (look === undefined || !isLookName(lookCue) || steps?.filter(step => step.event === lookCue).length !== 1)
    throw Error(`Station "${id}" needs a look and exactly one step matching its look cue.`);
}

function validateTiming({ id, duration, steps }: TrailStation) {
  const valid = (seconds: number) => Number.isFinite(seconds) && seconds > 0;
  if (duration != null && !valid(duration))
    throw new RangeError(`Station "${id}" needs a positive, finite duration`);
  if (!steps) return;
  if (!steps.length) throw new RangeError(`Station "${id}" has an empty steps array`);
  if (!steps.every(step => valid(step.duration)))
    throw new RangeError(`Every step of station "${id}" needs a positive, finite duration`);
}

/** Check a station and add its ID to `seen`. */
export function validateStation(station: TrailStation, seen: Set<string>) {
  if (!isLookName(station.id)) throw new Error('Every station needs an ID');
  if (seen.has(station.id)) throw new Error(`Station IDs must be unique, but "${station.id}" appears twice`);
  seen.add(station.id);
  validateTiming(station);
  validateStationLook(station);
}

/** Play a station's steps. Call `advance(0)` on arrival to send the first events. */
export function createStationInteraction(station: TrailStation, applyLook?: (look: string) => boolean) {
  const steps = station.steps;
  validateTiming(station);
  validateStationLook(station);
  const { look, lookCue } = station;
  const durations = steps?.map(step => step.duration) ?? [station.duration ?? 3.6];
  let stepIndex = 0;
  let elapsed = 0;
  let ended = false;
  let started = false;
  let effective: TrailStation = steps ? { ...station, ...steps[0] } : station;
  function emit(type: StationEvent['type'], index = stepIndex, cue?: string) {
    const changesLook = lookCue === undefined ? type === 'start' : type === 'step' && cue === lookCue;
    const changed = look !== undefined && changesLook && applyLook?.(look);
    station.onEvent?.({ type, station, stepIndex: index, ...(cue ? { cue } : {}), ...(changed ? { look } : {}) });
  }
  function begin() {
    if (started) return;
    started = true;
    emit('start');
    if (steps?.[0] && !ended) emit('step', 0, steps[0].event);
  }
  return {
    get station() { return station; },
    get stepIndex() { return stepIndex; },
    get progress() { return ended ? 1 : Math.min(1, elapsed / durations[stepIndex]); },
    get current() { return effective; },
    get complete() { return ended && stepIndex >= durations.length; },
    advance(dt: number) {
      if (ended) return false;
      begin();
      elapsed += Math.max(0, dt);
      while (!ended && elapsed >= durations[stepIndex]) {
        elapsed -= durations[stepIndex];
        stepIndex++;
        if (stepIndex >= durations.length) {
          ended = true;
          emit('complete', durations.length - 1);
          return false;
        }
        effective = { ...station, ...steps?.[stepIndex] };
        emit('step', stepIndex, steps?.[stepIndex]?.event);
      }
      return !ended;
    },
    cancel() {
      if (ended) return;
      ended = true;
      if (started) emit('cancel');
    }
  };
}
