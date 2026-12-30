import { MathUtils, OrthographicCamera, Scene, WebGLRenderer, Vector3 } from 'three';
import type { Character } from './core.js';
import type { TrailGesture, TrailStation } from './winding-path.js';
import { addShadow, dispose, lighting, loadActor } from './renderer.js';
import { createLookSwitcher } from './looks.js';

export async function createWalker(
  canvas: HTMLCanvasElement, signal: AbortSignal, actor: Character, gesture?: TrailGesture
) {
  const pace = actor.walkSpeedMultiplier ?? 1;
  const rig = await loadActor(actor, signal);
  const setLook = createLookSwitcher(rig.body, actor.looks, actor.model);
  const scene = new Scene();
  scene.add(rig.body, lighting());
  addShadow(rig.body);
  const view = new OrthographicCamera(-1.55, 1.55, 2.65, -0.45, 0.1, 50);
  view.position.set(0, 2.68, 10);
  view.lookAt(0, 0, 0);
  view.updateMatrixWorld();
  let renderer: WebGLRenderer | undefined;
  const destroy = () => {
    rig.mixer.stopAllAction();
    dispose(scene);
    renderer?.dispose();
  };
  if (signal.aborted) return destroy();
  signal.addEventListener('abort', destroy, { once: true });
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(256, 256, false);
  } catch (error) {
    signal.removeEventListener('abort', destroy);
    destroy();
    throw error;
  }
  const feet = new Vector3().project(view);
  canvas.style.top = -((1 - feet.y) * 50) + '%';
  rig.body.rotation.y = actor.restYaw ?? .4;
  // Alternate between looking at the viewer and looking to one side.
  let glanceIn = 0;
  let look = .65;
  let yaw = 0, pitch = 0;
  function idleFacing(elapsed: number) {
    glanceIn -= elapsed;
    if (glanceIn <= 0) {
      const viewer = look !== 0;
      look = viewer ? 0 : (Math.random() < .5 ? -1 : 1) * (.55 + Math.random() * .6);
      glanceIn = viewer ? 1.4 + Math.random() * 1.4 : 2.6 + Math.random() * 2.4;
    }
    yaw = MathUtils.damp(yaw, look * .48, 6, elapsed);
    pitch = MathUtils.damp(pitch, look === 0 ? .21 : -.03, 5, elapsed);
    return look * .52;
  }
  const pose = { joints: rig.joints, sockets: rig.sockets, actor: rig.body };
  // The mixer does not reset bones that a clip leaves out, so undo gestures after each draw.
  const adjusted = Object.values(rig.joints)
    .map(joint => ({ joint, saved: joint.quaternion.clone() }));
  const unknownClips = new Set<string>();
  return {
    speed: actor.speed * pace / (view.top - view.bottom),
    setLook,
    draw(dx: number, dy: number, elapsed: number, walking: boolean, station: TrailStation | undefined, progress: number, speed = 1, lookAround = true, snapshotYaw?: number) {
      const clipKey = station?.clip;
      const clip = clipKey && Object.hasOwn(actor.clips, clipKey) ? clipKey : undefined;
      if (clipKey && !clip && !unknownClips.has(clipKey)) {
        unknownClips.add(clipKey);
        console.warn(`[companion] Station "${station.id}" uses clip "${clipKey}", which actor.clips does not define.`);
      }
      rig.blend(walking ? 'walk' : clip ?? 'idle');
      const idle = !walking && !station;
      if (!idle) {
        look = (Math.sign(dx) || 1) * .65;
        glanceIn = 2;
        yaw = pitch = 0;
      }
      const facing = walking ? Math.atan2(dx, dy)
        : idle ? (actor.restYaw ?? (lookAround ? idleFacing(elapsed) : rig.body.rotation.y)) : station?.faceYaw ?? (station?.at != null && station.yaw == null
          ? Math.atan2(dx, dy) : (Math.sign(dx) || 1) * (station?.yaw ?? 1.45));
      const turn = facing - rig.body.rotation.y;
      // An explicit resting pose applies on the first idle frame, even after a paused frame.
      if (idle && actor.restYaw !== undefined) rig.body.rotation.y = facing;
      else rig.body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-elapsed * (idle ? 3.5 : 14)));
      rig.mixer.update(walking || clip === 'walk' ? elapsed * pace * speed : elapsed);
      if (!walking) {
        for (const { joint, saved } of adjusted) saved.copy(joint.quaternion);
        if (station) (station.gesture ?? gesture)?.(pose, station, Math.sign(dx) || 1, progress);
        else if (lookAround) {
          rig.joints.head?.rotateY(yaw);
          rig.joints.head?.rotateX(pitch);
        }
      }
      let snapshot: string | undefined;
      if (snapshotYaw) {
        view.position.set(10 * Math.sin(snapshotYaw), 2.68, 10 * Math.cos(snapshotYaw));
        view.lookAt(0, 0, 0);
        renderer!.render(scene, view);
        snapshot = canvas.toDataURL();
        view.position.set(0, 2.68, 10);
        view.lookAt(0, 0, 0);
      }
      renderer!.render(scene, view);
      if (snapshotYaw === 0) snapshot = canvas.toDataURL();
      if (!walking) {
        for (const { joint, saved } of adjusted) joint.quaternion.copy(saved);
      }
      return snapshot;
    }
  };
}
