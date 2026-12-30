/**
 * Aksharwadi BAPS Mandir (Bhavnagar) v4 — Guided Darshan Tour State Machine
 *
 * Supports single-pose steps and multi-segment subWaypoints (e.g. clockwise pradakshina),
 * with epoch-based cancellation so rapid Next / Prev / Stop / user-orbit drags
 * never fire stale timer or flight completion callbacks.
 */

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createTourController({
  waypoints = [],
  onStep = null,
  onStateChange = null,
  flyToPose = null,
} = {}) {
  const steps = Array.isArray(waypoints) ? waypoints : [];
  let active = false;
  let playing = false;
  let stepIndex = 0;
  let subIndex = 0;
  let epoch = 0;
  let holdTimer = null;

  function clearHoldTimer() {
    if (holdTimer !== null) {
      clearTimeout(holdTimer);
      holdTimer = null;
    }
  }

  function currentSubCount() {
    const wp = steps[stepIndex];
    return Array.isArray(wp?.subWaypoints) && wp.subWaypoints.length > 0 ? wp.subWaypoints.length : 1;
  }

  function emitState(extra = {}) {
    onStateChange?.({
      active,
      playing,
      stepIndex,
      subIndex,
      subCount: currentSubCount(),
      totalSteps: steps.length,
      completed: false,
      ...extra,
    });
  }

  function emitStep() {
    const wp = steps[stepIndex];
    if (!wp) return;
    onStep?.(wp, stepIndex, {
      totalSteps: steps.length,
      subIndex,
      subCount: currentSubCount(),
    });
  }

  function scheduleAfter(delayMs, myEpoch, fn) {
    clearHoldTimer();
    holdTimer = setTimeout(() => {
      holdTimer = null;
      if (myEpoch !== epoch || !active || !playing) return;
      fn();
    }, Math.max(0, delayMs));
  }

  function runCurrentPose(shouldEmitStep = true) {
    const wp = steps[stepIndex];
    if (!wp) {
      active = false;
      playing = false;
      emitState({ completed: false });
      return;
    }

    const myEpoch = ++epoch;
    clearHoldTimer();

    const subList = Array.isArray(wp.subWaypoints) && wp.subWaypoints.length > 0 ? wp.subWaypoints : null;
    const pose = subList ? subList[clamp(subIndex, 0, subList.length - 1)] : wp.camera;
    const totalDuration = typeof wp.durationMs === 'number' && wp.durationMs > 0 ? wp.durationMs : 6500;

    let flyDur;
    let holdMs;
    if (subList) {
      const segDur = Math.max(1200, Math.round(totalDuration / subList.length));
      flyDur = subIndex === 0 ? Math.min(2200, segDur) : segDur;
      holdMs = subIndex === subList.length - 1 ? 350 : 0;
    } else {
      flyDur = clamp(Math.round(totalDuration * 0.42), 1100, 3200);
      holdMs = Math.max(0, totalDuration - flyDur);
    }

    if (shouldEmitStep) {
      emitStep();
    }
    emitState();

    let settled = false;
    const handleArrived = () => {
      if (settled || myEpoch !== epoch || !active) return;
      settled = true;
      if (!playing) return;

      const advance = () => {
        if (myEpoch !== epoch || !active || !playing) return;
        if (subList && subIndex < subList.length - 1) {
          subIndex += 1;
          runCurrentPose(false);
        } else if (stepIndex < steps.length - 1) {
          stepIndex += 1;
          subIndex = 0;
          runCurrentPose(true);
        } else {
          // Tour finished cleanly at the final step; keep bar open for replay/close.
          playing = false;
          emitState({ completed: true });
        }
      };

      scheduleAfter(holdMs, myEpoch, advance);
    };

    if (pose && typeof flyToPose === 'function') {
      const maybePromise = flyToPose(
        {
          position: pose.position,
          target: pose.target,
          fov: pose.fov,
          dur: flyDur,
        },
        handleArrived,
      );
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(handleArrived, () => {
          // Ignore rejected/cancelled flight promises silently when stale.
        });
      }
    } else {
      handleArrived();
    }
  }

  function start(startIndex = 0) {
    if (steps.length === 0) return;
    stepIndex = clamp(Number.isInteger(startIndex) ? startIndex : 0, 0, steps.length - 1);
    subIndex = 0;
    active = true;
    playing = true;
    runCurrentPose(true);
  }

  function stop() {
    if (!active && !playing && holdTimer === null) return;
    epoch += 1;
    clearHoldTimer();
    active = false;
    playing = false;
    subIndex = 0;
    emitState({ completed: false });
  }

  function togglePlayPause() {
    if (steps.length === 0) return;
    if (!active) {
      start(stepIndex);
      return;
    }
    if (playing) {
      epoch += 1;
      clearHoldTimer();
      playing = false;
      emitState({ completed: false });
    } else {
      playing = true;
      const wp = steps[stepIndex];
      const subList = Array.isArray(wp?.subWaypoints) && wp.subWaypoints.length > 0 ? wp.subWaypoints : null;
      if (stepIndex === steps.length - 1 && (!subList || subIndex >= subList.length - 1)) {
        // Restart smoothly from step 0 when pressing Play after completion.
        stepIndex = 0;
        subIndex = 0;
        runCurrentPose(true);
      } else {
        runCurrentPose(false);
      }
    }
  }

  function goTo(index, options = {}) {
    if (steps.length === 0) return;
    const clamped = clamp(Number(index) | 0, 0, steps.length - 1);
    stepIndex = clamped;
    subIndex = 0;
    active = true;
    playing = options.keepPlaying !== undefined ? Boolean(options.keepPlaying) : true;
    runCurrentPose(true);
  }

  function next() {
    if (steps.length === 0) return;
    if (!active) {
      start(0);
      return;
    }
    const target = (stepIndex + 1) % steps.length;
    goTo(target, { keepPlaying: playing });
  }

  function prev() {
    if (steps.length === 0) return;
    if (!active) {
      start(steps.length - 1);
      return;
    }
    const target = (stepIndex - 1 + steps.length) % steps.length;
    goTo(target, { keepPlaying: playing });
  }

  return {
    start,
    stop,
    togglePlayPause,
    next,
    prev,
    goTo,
    isActive: () => active,
    isPlaying: () => playing,
    getStepIndex: () => stepIndex,
  };
}
