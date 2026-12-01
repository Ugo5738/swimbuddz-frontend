"use client";

import { timeZones } from "@/lib/timezones";
import clsx from "clsx";
import { X } from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";

type TimezoneComboboxProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  name?: string;
  placeholder?: string;
  helperNote?: string;
};

export const NIGERIA_TIME_ZONE = "Africa/Lagos";

const ZONE_ALIASES: Record<string, { label?: string; keywords: string }> = {
  "Africa/Lagos": {
    label: "Nigeria (Africa/Lagos)",
    keywords: "nigeria africa lagos abuja port harcourt ibadan west africa time wat",
  },
  "Africa/Accra": {
    label: "Accra — Ghana (Africa/Accra)",
    keywords: "ghana accra gmt",
  },
  "Africa/Johannesburg": {
    label: "Johannesburg — South Africa (Africa/Johannesburg)",
    keywords: "south africa johannesburg cape town pretoria sast",
  },
  "Africa/Nairobi": {
    label: "Nairobi — Kenya (Africa/Nairobi)",
    keywords: "kenya nairobi east africa time eat",
  },
  "Africa/Cairo": {
    label: "Cairo — Egypt (Africa/Cairo)",
    keywords: "egypt cairo eet",
  },
  "Europe/London": {
    label: "London — United Kingdom (Europe/London)",
    keywords: "uk united kingdom britain england london gmt bst",
  },
  "Europe/Dublin": {
    label: "Dublin — Ireland (Europe/Dublin)",
    keywords: "ireland dublin ist gmt",
  },
  "Europe/Paris": {
    label: "Paris — France (Europe/Paris)",
    keywords: "france paris cet cest",
  },
  "Europe/Berlin": {
    label: "Berlin — Germany (Europe/Berlin)",
    keywords: "germany berlin frankfurt munich cet cest",
  },
  "Europe/Amsterdam": {
    label: "Amsterdam — Netherlands (Europe/Amsterdam)",
    keywords: "netherlands holland amsterdam cet",
  },
  "America/New_York": {
    label: "New York — US Eastern (America/New_York)",
    keywords: "usa united states new york washington miami atlanta boston est edt eastern",
  },
  "America/Chicago": {
    label: "Chicago — US Central (America/Chicago)",
    keywords: "usa united states chicago houston dallas austin cst cdt central",
  },
  "America/Denver": {
    label: "Denver — US Mountain (America/Denver)",
    keywords: "usa united states denver mst mdt mountain",
  },
  "America/Los_Angeles": {
    label: "Los Angeles — US Pacific (America/Los_Angeles)",
    keywords: "usa united states los angeles san francisco seattle california pst pdt pacific",
  },
  "America/Toronto": {
    label: "Toronto — Canada Eastern (America/Toronto)",
    keywords: "canada toronto ottawa montreal est edt",
  },
  "America/Vancouver": {
    label: "Vancouver — Canada Pacific (America/Vancouver)",
    keywords: "canada vancouver pst pdt",
  },
  "Asia/Dubai": {
    label: "Dubai — UAE (Asia/Dubai)",
    keywords: "uae united arab emirates dubai abu dhabi gst",
  },
  "Asia/Calcutta": {
    label: "India — IST (Asia/Calcutta)",
    keywords: "india mumbai delhi bengaluru bangalore kolkata calcutta ist",
  },
  "Australia/Sydney": {
    label: "Australia Eastern (Australia/Sydney)",
    keywords: "australia sydney melbourne aest aedt",
  },
};

export function detectDefaultTimeZone(): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected && timeZones.includes(detected)) return detected;
  } catch {
    // Fall back to SwimBuddz's primary Lagos timezone.
  }
  return NIGERIA_TIME_ZONE;
}

function zoneLabel(zone: string) {
  return ZONE_ALIASES[zone]?.label ?? zone.replaceAll("_", " ");
}

function zoneMeta(zone: string): string {
  try {
    const now = new Date();
    const offsetPart = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      timeZoneName: "shortOffset",
    })
      .formatToParts(now)
      .find((part) => part.type === "timeZoneName")
      ?.value?.replace("GMT", "UTC");
    const localTime = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hour: "numeric",
      minute: "2-digit",
    }).format(now);
    return offsetPart ? `${offsetPart} · ${localTime}` : localTime;
  } catch {
    return "";
  }
}

function searchText(text: string) {
  return text.trim().toLowerCase().replace(/[\/_]+/g, " ");
}

export function TimezoneCombobox({
  label,
  value,
  onChange,
  required,
  name,
  placeholder,
  helperNote,
}: TimezoneComboboxProps) {
  const [query, setQuery] = useState(value);
  const [deviceZone, setDeviceZone] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const resultsId = useId();

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    try {
      setDeviceZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
    } catch {
      setDeviceZone("");
    }
  }, []);

  const filteredOptions = useMemo(() => {
    const term = query === value ? "" : searchText(query);
    const options = [...new Set([deviceZone, NIGERIA_TIME_ZONE, ...timeZones])].filter(Boolean);
    return options
      .filter((zone) => {
        if (!term) return true;
        const aliasKeywords = ZONE_ALIASES[zone]?.keywords ?? "";
        const searchable = `${aliasKeywords} ${searchText(zone)}`;
        return searchable.includes(term);
      })
      .slice(0, 12);
  }, [deviceZone, query, value]);

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const nextValue = event.target.value;
    setQuery(nextValue);
    if (!nextValue && !required) onChange("");
    setOpen(true);
  }

  function handleSelect(option: string) {
    onChange(option);
    setQuery(option);
    setOpen(false);
    setActiveIndex(-1);
  }

  useEffect(() => {
    if (!open) {
      setActiveIndex(-1);
      return;
    }
    if (!filteredOptions.length) {
      setActiveIndex(-1);
      return;
    }
    const currentIndex = filteredOptions.findIndex(
      (option) => option === value,
    );
    setActiveIndex(currentIndex >= 0 ? currentIndex : 0);
  }, [open, filteredOptions, value]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    itemRefs.current[activeIndex]?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, open]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
        return;
      }
      setActiveIndex((prev) => {
        const next =
          prev < 0 ? 0 : Math.min(prev + 1, filteredOptions.length - 1);
        return next;
      });
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!filteredOptions.length) return;
      if (!open) {
        setOpen(true);
        setActiveIndex(filteredOptions.length - 1);
        return;
      }
      setActiveIndex((prev) => {
        if (prev <= 0) return filteredOptions.length - 1;
        return prev - 1;
      });
      return;
    }

    if (event.key === "Enter") {
      if (!open) return;
      event.preventDefault();
      const index = activeIndex >= 0 ? activeIndex : 0;
      const option = filteredOptions[index];
      if (option) handleSelect(option);
      return;
    }

    if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
      setQuery(value);
    }
  }

  const selectedMeta = value ? zoneMeta(value) : "";

  return (
    <div className="relative">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        <span className="flex items-center gap-1">
          {label}
          {required ? (
            <span aria-hidden="true" className="text-rose-500">
              *
            </span>
          ) : null}
        </span>
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            name={name}
            value={query}
            onChange={handleInputChange}
            onFocus={(event) => {
              setOpen(true);
              if (query && query === value) {
                event.currentTarget.select();
              }
            }}
            onBlur={() => {
              setOpen(false);
              setQuery(value);
            }}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open && filteredOptions.length > 0}
            aria-controls={open && filteredOptions.length ? resultsId : undefined}
            aria-activedescendant={
              open && activeIndex >= 0 && filteredOptions[activeIndex]
                ? `${resultsId}-${activeIndex}`
                : undefined
            }
            placeholder={
              placeholder ?? "Search by city, country, or code (e.g. Lagos, UK, EST)"
            }
            required={required}
            className={clsx(
              "w-full rounded-md border border-slate-200 px-3 py-2 pr-9 text-sm text-slate-900 shadow-sm transition focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50",
              "placeholder:text-slate-400",
            )}
            autoComplete="off"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear time zone search"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setQuery("");
                setOpen(true);
                inputRef.current?.focus();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </label>

      {value && !open ? (
        <p className="mt-1 text-xs text-slate-500">
          {zoneLabel(value)}
          {selectedMeta ? ` (${selectedMeta})` : ""}
          {helperNote ? ` · ${helperNote}` : ""}
        </p>
      ) : null}

      {open && filteredOptions.length ? (
        <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-md border border-slate-200 bg-white shadow-lg">
          <ul id={resultsId} role="listbox" aria-label={label}>
            {filteredOptions.map((option, index) => {
              const meta = zoneMeta(option);
              return (
                <li key={option} role="presentation">
                  <button
                    id={`${resultsId}-${index}`}
                    type="button"
                    role="option"
                    aria-selected={option === value}
                    tabIndex={-1}
                    className={clsx(
                      "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-slate-700",
                      option === value || index === activeIndex
                        ? "bg-cyan-50 text-cyan-900"
                        : "hover:bg-slate-50",
                    )}
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(option)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{zoneLabel(option)}</span>
                      {meta ? (
                        <span className="block text-xs text-slate-500">{meta}</span>
                      ) : null}
                    </span>
                    {option === value || option === deviceZone ? (
                      <span className="shrink-0 rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-cyan-700">
                        {option === value ? "Selected" : "Your device"}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : open ? (
        <p role="status" className="mt-2 text-sm text-slate-600">No matching time zones.</p>
      ) : null}

      {deviceZone && deviceZone !== value && (
        <button
          type="button"
          onClick={() => handleSelect(deviceZone)}
          className="mt-2 text-left text-sm font-semibold text-cyan-700 underline underline-offset-2"
        >
          Use device time zone ({zoneLabel(deviceZone)})
        </button>
      )}
    </div>
  );
}
