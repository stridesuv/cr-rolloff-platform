"use client";

import { useEffect, useMemo, useState } from "react";

export interface AddressPrediction {
  id: string;
  primaryText: string;
  secondaryText: string;
  fullText: string;
  source: "google" | "saved";
}

interface AddressAutocompleteFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  emptyLabel: string;
  onChange: (value: string) => void;
  savedSuggestions?: AddressPrediction[];
}

function filterSavedSuggestions(query: string, savedSuggestions: AddressPrediction[]) {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return savedSuggestions.slice(0, 5);
  }

  return savedSuggestions
    .filter((suggestion) =>
      [suggestion.primaryText, suggestion.secondaryText, suggestion.fullText].some((field) =>
        field.toLowerCase().includes(normalizedQuery),
      ),
    )
    .slice(0, 6);
}

export function AddressAutocompleteField({
  id,
  label,
  value,
  placeholder,
  emptyLabel,
  onChange,
  savedSuggestions = [],
}: AddressAutocompleteFieldProps) {
  const [active, setActive] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<AddressPrediction[]>([]);
  const [loading, setLoading] = useState(false);

  const localSuggestions = useMemo(
    () => filterSavedSuggestions(value, savedSuggestions),
    [savedSuggestions, value],
  );

  useEffect(() => {
    let activeRequest = true;
    const query = value.trim();

    if (query.length < 3) {
      setRemoteSuggestions([]);
      setLoading(false);
      return () => {
        activeRequest = false;
      };
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);

      try {
        const response = await fetch(`/api/maps/autocomplete?q=${encodeURIComponent(query)}`, {
          cache: "no-store",
        });
        const data = (await response.json()) as { predictions?: AddressPrediction[] };

        if (!activeRequest) {
          return;
        }

        setRemoteSuggestions(data.predictions ?? []);
      } catch {
        if (activeRequest) {
          setRemoteSuggestions([]);
        }
      } finally {
        if (activeRequest) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      activeRequest = false;
      window.clearTimeout(timer);
    };
  }, [value]);

  const suggestions = useMemo(() => {
    const seen = new Set<string>();
    const merged = [...remoteSuggestions, ...localSuggestions].filter((suggestion) => {
      const key = suggestion.fullText.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });

    return merged.slice(0, 6);
  }, [localSuggestions, remoteSuggestions]);

  return (
    <div className="field address-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setActive(true)}
        onBlur={() => window.setTimeout(() => setActive(false), 120)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {active ? (
        <div className="address-suggestions">
          {suggestions.length > 0 ? (
            suggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                className="address-suggestion"
                type="button"
                onMouseDown={(event) => {
                  event.preventDefault();
                  onChange(suggestion.fullText);
                  setActive(false);
                }}
              >
                <span className="address-suggestion-copy">
                  <strong>{suggestion.primaryText}</strong>
                  <span>{suggestion.secondaryText || suggestion.fullText}</span>
                </span>
                <span className="address-suggestion-meta">
                  {suggestion.source === "google" ? "Google" : "Saved"}
                </span>
              </button>
            ))
          ) : (
            <div className="address-suggestion empty">
              {loading ? "Looking up addresses..." : emptyLabel}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
