import { listDocs, removeDoc, saveDoc } from './db';
import { Shoe } from '../types';

export const listShoes = (uid: string) => listDocs<Shoe>(uid, 'shoes');

export type ShoeInput = { id?: string; name: string; startKm: number; retireKm: number };

export const saveShoe = (uid: string, s: ShoeInput) =>
  saveDoc<Shoe>(uid, 'shoes', {
    ...(s.id ? { id: s.id } : {}),
    name: s.name.trim(),
    startKm: s.startKm,
    retireKm: s.retireKm,
  });

export const removeShoe = (uid: string, id: string) => removeDoc(uid, 'shoes', id);
