import React from 'react';
import { PartnerBanners } from '../../components/public/PartnerBanners';

export interface PartnerBannersAdapterProps {
  title?: string;
}

/** Blok editoru stránek: bannery pro partnery s kódem pro vložení. */
export const PartnerBannersAdapter: React.FC<PartnerBannersAdapterProps> = () => (
  <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
    <PartnerBanners />
  </div>
);
