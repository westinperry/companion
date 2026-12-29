import { Group, Object3D } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { createLookSwitcher } from '../src/looks.js';

const looks = { graduate: ['Cap'], photographer: ['Camera'], incomplete: ['Camera', 'Strap'] };

function rig() {
  const root = new Group();
  const base = new Object3D();
  const cap = new Object3D();
  const camera = new Object3D();
  cap.name = 'Cap';
  camera.userData.name = 'Camera';
  root.add(base, cap, camera);
  return { root, base, cap, camera };
}

afterEach(() => vi.restoreAllMocks());

it('hides the managed nodes before drawing and swaps complete looks without touching the base scene', () => {
  const { root, base, cap, camera } = rig();
  const setLook = createLookSwitcher(root, looks, 'actor.glb');
  expect([base.visible, cap.visible, camera.visible]).toEqual([true, false, false]);
  expect(setLook('graduate')).toBe(true);
  expect(setLook('graduate')).toBe(true);
  expect([base.visible, cap.visible, camera.visible]).toEqual([true, true, false]);
  expect(setLook('photographer')).toBe(true);
  expect([base.visible, cap.visible, camera.visible]).toEqual([true, false, true]);
  expect(setLook('default')).toBe(true);
  expect([base.visible, cap.visible, camera.visible]).toEqual([true, false, false]);
});

it('keeps the previous look when any target node is missing or the look is unknown', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { root, cap, camera } = rig();
  const setLook = createLookSwitcher(root, looks, 'actor.glb');
  setLook('graduate');
  expect(setLook('incomplete')).toBe(false);
  expect(setLook('incomplete')).toBe(false);
  expect(setLook('unknown')).toBe(false);
  expect([cap.visible, camera.visible]).toEqual([true, false]);
  expect(warn).toHaveBeenCalledTimes(2);
  expect(warn.mock.calls[0][0]).toMatch(/actor\.glb.*Strap/);
});

it('hides duplicate names and rejects selecting those nodes without affecting another actor', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const first = rig(), second = rig();
  const duplicate = new Object3D();
  duplicate.name = 'Cap';
  first.root.add(duplicate);
  const setFirst = createLookSwitcher(first.root, looks, 'first.glb');
  const setSecond = createLookSwitcher(second.root, looks, 'second.glb');
  expect(setFirst('graduate')).toBe(false);
  expect(setSecond('graduate')).toBe(true);
  expect([first.cap.visible, duplicate.visible, second.cap.visible]).toEqual([false, false, true]);
});
