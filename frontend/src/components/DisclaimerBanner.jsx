import React from 'react';
import { Gavel } from 'lucide-react';
import { MANDATORY_DISCLAIMER } from '../api';

export default function DisclaimerBanner({ compact = false, text }) {
  const message = text || MANDATORY_DISCLAIMER;

  if (compact) {
    return (
      <div
        role="alert"
        className="flex items-center gap-gutter-sm px-3 py-2 rounded border border-light-secondary/40 bg-light-secondary-container text-light-on-secondary-container"
      >
        <Gavel className="w-4 h-4 shrink-0 text-light-secondary" aria-hidden="true" />
        <span className="font-label text-label-sm">{message}</span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="flex items-center gap-gutter-sm p-gutter-md rounded border border-light-secondary bg-light-secondary-container text-light-on-secondary-container"
    >
      <Gavel className="w-5 h-5 shrink-0 text-light-secondary" aria-hidden="true" />
      <span className="font-label text-label-lg">{message}</span>
    </div>
  );
}
