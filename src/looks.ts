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
