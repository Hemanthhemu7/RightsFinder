import React from 'react';
import { MANDATORY_DISCLAIMER } from '../api';

export default function Footer() {
  return (
    <footer className="bg-light-surface-container-low border-t border-light-outline-variant mt-auto">
      <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <span className="font-body text-body-sm text-light-on-surface-variant">
          RightsFinder · Constitution of India (Part III: Fundamental Rights)
        </span>
        <span className="font-label text-label-sm text-light-secondary">
          {MANDATORY_DISCLAIMER}
        </span>
      </div>
    </footer>
  );
}
