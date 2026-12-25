import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three';
import type { Stage, Stop } from '../src/anchors.js';
import type { Character } from '../src/core.js';

export const robot: Character = {
  model: '/robot.glb',
  scale: 0.48,
  floor: 0.01,
  yaw: 0,
  speed: 1.46,
  art: '/robot.svg',
  alt: 'Robot',
  clips: { idle: 'Idle', walk: 'Walking' },
  joints: {},
  sockets: {}
};

export const photographer: Character = {
  ...robot,
  clips: { ...robot.clips, pickUp: 'PickUp', shoot: 'Shoot', putBack: 'PutBack' },
  sockets: { right: { node: 'hand.r', offset: [0, 0, 0] } },
  markers: { grip: 0.52, shutter: 0.75, release: 0.57 }
};

export const camera: Stop = {
  id: 'camera',
  actions: [
    {
      id: 'picture',
      label: 'Take a picture',
      text: 'Click.',
      steps: [
        { clip: 'walk', duration: 0.19 },
        { clip: 'pickUp', duration: 0.78, events: [{ marker: 'grip', attach: 'right' }] },
        { clip: 'shoot', duration: 1.28, events: [{ marker: 'shutter' }] },
        { clip: 'putBack', duration: 1.2, events: [{ marker: 'release', restore: true }] }
      ]
    }
  ]
};

export const desk: Stop = { id: 'desk', actions: [{ id: 'note', label: 'Read note', text: 'Back at noon.' }] };

export function createCamera(): Stage {
  const root = new Group();
  const prop = new Group();
  prop.add(new Mesh(new BoxGeometry(0.3, 0.2, 0.2), new MeshBasicMaterial()));
  prop.position.set(0.1, 1.2, 0);
  root.add(prop);
  return { root, prop };
}
