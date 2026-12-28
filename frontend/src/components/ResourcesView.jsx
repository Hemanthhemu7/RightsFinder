import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  Phone,
  Search,
} from 'lucide-react';
import DisclaimerBanner from './DisclaimerBanner';

export default function ResourcesView({
  locations,
  helplines,
  documents,
  selectedLocation,
  onSelectLocation,
  loading,
  error,
}) {
  const [locationQuery, setLocationQuery] = useState('');

  const filteredLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      if (selectedLocation && selectedLocation !== 'all' && loc.id !== selectedLocation) {
        return false;
      }
      if (!q) return true;
      return (
        loc.state.toLowerCase().includes(q) ||
        loc.authority_name.toLowerCase().includes(q) ||
        loc.high_court.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q)
      );
    });
  }, [locations, locationQuery, selectedLocation]);

  return (
    <div className="flex flex-col w-full">
      {/* Deep Navy Editorial Header Band */}
      <section className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-5xl mx-auto px-gutter-lg py-gutter-xl flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs max-w-prose">
            <div className="inline-flex w-fit items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono text-mono-md">
                LEGAL AID &amp; DOWNLOADABLE RESOURCES
              </span>
            </div>
            <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-primary">
              Location-Based Legal Aid &amp; Document Downloads
            </h1>
            <p className="font-body text-body-md text-light-on-primary-container text-balance">
              Find your State Legal Services Authority, official emergency helplines, and
              printable awareness guides and draft templates.
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <div className="bg-light-primary-container border border-accent-gold rounded px-gutter-md py-gutter-sm flex flex-col">
              <span className="font-mono text-title-lg text-light-on-primary tabular-nums">
                {locations.length}
              </span>
              <span className="font-label text-label-sm text-light-on-primary-container">
                States &amp; UTs
              </span>
            </div>
            <div className="bg-light-primary-container border border-accent-gold rounded px-gutter-md py-gutter-sm flex flex-col">
              <span className="font-mono text-title-lg text-light-on-primary tabular-nums">
                {documents.length}
              </span>
              <span className="font-label text-label-sm text-light-on-primary-container">
                Downloads
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        <DisclaimerBanner />

        {loading && (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            Loading location directory and downloadable files...
          </div>
        )}

        {error && (
          <div className="p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}

        {/* Section 1: National Emergency Helplines */}
        {helplines.length > 0 && (
          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              National Helplines (All India)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-sm">
              {helplines.map((h) => (
                <a
                  key={h.number}
                  href={`tel:${h.number}`}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-1 hover:border-light-primary transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-title-lg text-light-primary tabular-nums">
                    <Phone className="w-4 h-4 text-accent-gold" aria-hidden="true" />
                    {h.number}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {h.label}
                  </span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Section 2: Downloadable Documents & Templates */}
        <section className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Downloadable Files &amp; Templates
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Printable citizen-awareness guides and blank draft templates (TXT format, offline-ready).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {documents.map((doc) => (
              <article
                key={doc.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm hover:border-light-primary transition-colors"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex items-center gap-2">
                    <span className="px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-md">
                      {doc.format}
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {doc.category}
                    </span>
                  </div>
                  <FileText className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
                </div>

                <h3 className="font-headline text-title-lg text-light-on-surface leading-snug">
                  {doc.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant flex-1">
                  {doc.description}
                </p>

                <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-[11px] text-light-on-surface-variant truncate">
                    {doc.filename.replace(/\.txt$/i, '')}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`${doc.download_url}?format=pdf`}
                      download={doc.filename.replace(/\.txt$/i, '.pdf')}
                      className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>PDF</span>
                    </a>
                    <a
                      href={`${doc.download_url}?format=txt`}
                      download={doc.filename}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded border border-light-outline-variant text-light-primary font-label text-label-sm hover:bg-light-surface-container-low transition-colors"
                    >
                      <span>TXT</span>
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 3: Location-Based State Legal Services Directory */}
        <section className="flex flex-col gap-gutter-md">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Find Your State Legal Services Authority
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Select your State or Union Territory or search by city, authority, or High Court.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
              <div className="md:col-span-5 flex flex-col gap-1">
                <label
                  htmlFor="location-filter-select"
                  className="font-label text-label-sm text-light-on-surface"
                >
                  Filter by State / UT
                </label>
                <select
                  id="location-filter-select"
                  value={selectedLocation || 'all'}
                  onChange={(e) => onSelectLocation(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                >
                  <option value="all">All States &amp; UTs ({locations.length})</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.state}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-7 flex flex-col gap-1">
                <label
                  htmlFor="location-search-input"
                  className="font-label text-label-sm text-light-on-surface"
                >
                  Search directory
                </label>
                <div className="relative flex items-center">
                  <Search
                    className="w-4 h-4 absolute left-3 text-light-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="location-search-input"
                    type="search"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="e.g., Bengaluru, Bombay High Court, DSLSA, Kerala..."
                    className="w-full pl-9 pr-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {filteredLocations.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant">
              No Legal Services Authorities match your current filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {filteredLocations.map((loc) => (
                <article
                  key={loc.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm hover:border-light-primary transition-colors"
                >
                  <header className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-md">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      {loc.state}
                    </span>
                    <span className="font-mono text-label-sm text-light-primary">
                      Helpline: {loc.helpline}
                    </span>
                  </header>

                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    {loc.authority_name}
                  </h3>

                  <div className="text-body-sm font-body text-light-on-surface-variant space-y-1 flex-1">
                    <p className="flex items-start gap-2">
                      <Landmark className="w-4 h-4 text-light-primary shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{loc.high_court}</span>
                    </p>
                    <p>{loc.address}</p>
                    <p className="text-light-on-surface pt-1">{loc.constitutional_note}</p>
                  </div>

                  <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                    <a
                      href={loc.official_portal}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-primary hover:text-light-secondary underline"
                    >
                      <span>Official Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <span className="font-label text-[11px] text-light-on-surface-variant">
                      {loc.type}
                    </span>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
