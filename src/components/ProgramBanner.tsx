import React, { useCallback, useState } from 'react';
import { Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Banner from './Banner';
import { useAuth } from '../contexts/AuthContext';
import { getProfile } from '../services/db';
import { listPhotos } from '../services/photos';
import { updateProfile } from '../services/profile';
import { RootStackParamList } from '../navigation/types';
import { startBannerText } from '../utils/onboarding';
import { toDateKey } from '../utils/date';

export default function ProgramBanner() {
  const { user } = useAuth();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [start, setStart] = useState<string | null>(null);
  const [photo, setPhoto] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let alive = true;
      (async () => {
        try {
          const p = await getProfile(user.uid);
          if (!alive || !p) return;
          setStart(p.startDate ?? null);
          if (p.photoPending) {
            const has = (await listPhotos(user.uid)).some((x) => x.angle === 'front');
            if (has) await updateProfile(user.uid, { photoPending: undefined });
            if (alive) setPhoto(!has);
          } else setPhoto(false);
        } catch {}
      })();
      return () => {
        alive = false;
      };
    }, [user])
  );

  const startText = start ? startBannerText(start, toDateKey()) : null;
  if (!startText && !photo) return null;
  return (
    <>
      {!!startText && <Banner kind="info" text={startText} />}
      {photo && (
        <Pressable onPress={() => nav.navigate('Photos')}>
          <Banner kind="warning" text="Falta a sua foto de frente do Dia 1. Toque para tirar." />
        </Pressable>
      )}
    </>
  );
}
