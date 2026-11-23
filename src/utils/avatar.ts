import { useEffect, useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { getProfile } from '../services/db';
import { updateProfile } from '../services/profile';

export const AVATAR_PATH = `${FileSystem.documentDirectory}avatar.jpg`;

type State = { name: string; uri?: string; v: number };

const initial: State = { name: '', v: 0 };
let state: State = initial;
let loadedFor: string | null = null;
const subs = new Set<() => void>();

const set = (p: Partial<State>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};

export async function loadAvatar(uid: string, force = false, bump = false) {
  if (loadedFor === uid && !force) return;
  loadedFor = uid;
  try {
    const p = await getProfile(uid);
    const has = !!p?.avatarUri && (await FileSystem.getInfoAsync(AVATAR_PATH)).exists;
    set({ name: p?.name ?? '', uri: has ? AVATAR_PATH : undefined, v: bump ? state.v + 1 : state.v });
  } catch {
    loadedFor = null;
  }
}

export const resetAvatar = () => {
  loadedFor = null;
  set({ ...initial, v: state.v + 1 });
};

export function useAvatar(uid?: string) {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  }, []);
  useEffect(() => {
    if (uid) loadAvatar(uid);
  }, [uid]);
  return state;
}

export async function pickAvatar(uid: string): Promise<'ok' | 'denied' | 'cancel'> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return 'denied';
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (r.canceled || !r.assets[0]) return 'cancel';
  const out = await ImageManipulator.manipulateAsync(r.assets[0].uri, [{ resize: { width: 256 } }], {
    compress: 0.8,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  await FileSystem.deleteAsync(AVATAR_PATH, { idempotent: true });
  await FileSystem.copyAsync({ from: out.uri, to: AVATAR_PATH });
  await updateProfile(uid, { avatarUri: AVATAR_PATH });
  set({ uri: AVATAR_PATH, v: state.v + 1 });
  return 'ok';
}

export const initialsOf = (name: string, fallback = '?') =>
  (name || fallback).trim().split(/\s+/).slice(0, 2).map((s) => s[0] ?? '').join('').toUpperCase() || '?';
