import React from 'react';
import { ResourceList } from '@/components/composite/resource/ResourceList';

export default function AcademicResourcesScreen() {
  return <ResourceList type="academic" title="Academic Files" path="/(main)/more/resources/academic" />;
}
