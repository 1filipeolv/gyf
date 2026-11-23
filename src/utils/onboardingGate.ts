import { useEffect, useState } from 'react';

export type Gate = 'loading' | 'needed' | 'done';

let gate: Gate = 'loading';
const subs = new Set<() => void>();

export const getGate = () => gate;

export const setGate = (g: Gate) => {
  gate = g;
  subs.forEach((f) => f());
};

export function useGate(): Gate {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  }, []);
  return gate;
}
