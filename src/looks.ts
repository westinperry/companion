/// <reference types="vite/client" />
import type { Object3D } from 'three';
import type { CharacterLooks } from './core.js';

export function isLookName(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isCharacterLooks(value: unknown): value is CharacterLooks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([name, nodes]) =>
    isLookName(name) && name !== 'default' && !Object.hasOwn(Object.prototype, name) &&
    Array.isArray(nodes) && nodes.every(isLookName) && new Set(nodes).size === nodes.length
  );
}

/** Resolve accessory nodes once, leaving all other scene state to the rig. */
export function createLookSwitcher(model: Object3D, looks: CharacterLooks | undefined, modelUrl: string) {
  const definitions = isCharacterLooks(looks) ? looks : {};
  const names = new Set(Object.values(definitions).flat());
  const managed: Object3D[] = [];
  const nodes = new Map<string, Object3D | null>();
  const warned = new Set<string>();
  let current = 'default';

  if (names.size) model.traverse(node => {
    const name = node.userData.name ?? node.name;
    if (!names.has(name)) return;
    managed.push(node);
    node.visible = false;
    nodes.set(name, nodes.has(name) ? null : node);
  });

  function warn(message: string) {
    if (import.meta.env?.DEV && !warned.has(message)) {
      warned.add(message);
      console.warn(`[companion] ${modelUrl}: ${message}`);
    }
    return false;
  }

  if (looks && definitions !== looks) warn('Invalid character looks. Use unique node names within each named look.');

  return (name: string) => {
    if (name === current) return true;
    const members = name === 'default' ? [] : Object.hasOwn(definitions, name) ? definitions[name] : undefined;
    if (!members) return warn(`Unknown look "${name}".`);

    const visible = new Set<Object3D>();
    for (const member of members) {
      const node = nodes.get(member);
      if (!node) return warn(`Look "${name}" needs exactly one node named "${member}".`);
      visible.add(node);
    }
    for (const node of managed) node.visible = visible.has(node);
    current = name;
    return true;
  };
}
