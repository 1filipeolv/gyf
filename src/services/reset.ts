import { getDocs, setDoc, writeBatch } from 'firebase/firestore';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CollectionName, colRef, getProfile, userRef } from './db';
import { PHOTOS_DIR } from './photos';
import { db } from './firebase';
import { cancelAllNotifications } from '../utils/notify';
import { AVATAR_PATH, resetAvatar } from '../utils/avatar';
import { chunk, freshProfile, keysToWipe, RESET_COLLECTIONS } from '../utils/onboarding';

const list: readonly CollectionName[] = RESET_COLLECTIONS;
type Missing = Exclude<CollectionName, (typeof RESET_COLLECTIONS)[number]>;
const complete: [Missing] extends [never] ? true : false = true;
void complete;

export async function wipeUserData(uid: string, email: string) {
  for (const name of list) {
    const snap = await getDocs(colRef(uid, name));
    for (const part of chunk(snap.docs, 500)) {
      const b = writeBatch(db);
      part.forEach((d) => b.delete(d.ref));
      await b.commit();
    }
  }
  await FileSystem.deleteAsync(PHOTOS_DIR, { idempotent: true });
  await FileSystem.deleteAsync(AVATAR_PATH, { idempotent: true });
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keysToWipe(keys));
  await cancelAllNotifications();
  const old = await getProfile(uid).catch(() => null);
  await setDoc(userRef(uid), freshProfile(uid, old?.name ?? '', email, Date.now()));
  resetAvatar();
}
