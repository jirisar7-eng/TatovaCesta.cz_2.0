import {
  ExperimentalFeature,
  ExperimentalFeatureCategory,
  ExperimentalFeatureStatus,
} from '../types/experimental';
import { EXPERIMENTAL_FEATURES_1 } from './experimentalFeatures1';
import { EXPERIMENTAL_FEATURES_2 } from './experimentalFeatures2';
import { EXPERIMENTAL_FEATURES_3 } from './experimentalFeatures3';

export const EXPERIMENTAL_FEATURES: ExperimentalFeature[] = [
  ...EXPERIMENTAL_FEATURES_1,
  ...EXPERIMENTAL_FEATURES_2,
  ...EXPERIMENTAL_FEATURES_3,
];

// Helper functions for filtering and statistics
export const getExperimentalFeatures = (): ExperimentalFeature[] => {
  return EXPERIMENTAL_FEATURES.filter((f) => f.visible);
};

export const getExperimentalFeatureById = (id: string): ExperimentalFeature | undefined => {
  return EXPERIMENTAL_FEATURES.find((f) => f.id === id);
};

export const filterExperimentalFeatures = (
  category?: string,
  status?: string,
  search?: string
): ExperimentalFeature[] => {
  return EXPERIMENTAL_FEATURES.filter((feature) => {
    if (!feature.visible) return false;

    if (category && category !== 'vse' && feature.category !== category) {
      return false;
    }

    if (status && status !== 'vse' && feature.status !== status) {
      return false;
    }

    if (search && search.trim() !== '') {
      const q = search.toLowerCase();
      const matchName = feature.name.toLowerCase().includes(q);
      const matchDesc = feature.description.toLowerCase().includes(q);
      const matchCap = feature.backendCapability?.toLowerCase().includes(q);
      const matchTags = feature.tags?.some((t) => t.toLowerCase().includes(q));
      if (!matchName && !matchDesc && !matchCap && !matchTags) {
        return false;
      }
    }

    return true;
  });
};

export const getFeatureStatusStats = () => {
  const visible = getExperimentalFeatures();
  return {
    total: visible.length,
    ready: visible.filter((f) => f.status === 'READY').length,
    beta: visible.filter((f) => f.status === 'BETA').length,
    experiment: visible.filter((f) => f.status === 'EXPERIMENT').length,
    planned: visible.filter((f) => f.status === 'PLANNED').length,
    error: visible.filter((f) => f.status === 'ERROR').length,
  };
};
