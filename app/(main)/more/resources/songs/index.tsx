import React from 'react';
import { ResourceList } from '@/components/composite/resource/ResourceList';

export default function SongsResourcesScreen() {
  return <ResourceList type="song" title="Orthodox Chants" path="/(main)/more/resources/songs" />;
}
