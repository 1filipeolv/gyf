import React, { useState } from 'react';
import { Pressable } from 'react-native';
import AvatarCircle from './AvatarCircle';
import ProfileSheet from './ProfileSheet';
import { useAuth } from '../contexts/AuthContext';
import { initialsOf, useAvatar } from '../utils/avatar';

export default function Avatar() {
  const { user } = useAuth();
  const a = useAvatar(user?.uid);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={8} accessibilityLabel="Perfil e ajustes">
        <AvatarCircle uri={a.uri} v={a.v} initials={initialsOf(a.name, user?.email ?? '?')} />
      </Pressable>
      <ProfileSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
