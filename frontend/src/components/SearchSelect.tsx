import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface SearchSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  icon?: ReactNode;
}

interface SearchSelectProps {
  id: string;
  name: string;
  label: string;
  headerTitle: string;
  value: string;
  options: readonly SearchSelectOption[];
  onChange: (value: string) => void;
  leadingIcon?: ReactNode;
  compact?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  align?: 'left' | 'right';
  footerAction?: {
    label: string;
    onClick: () => void;
  };
}

export function SearchSelect({
  id,
  name,
  label,
  headerTitle,
  value,
  options,
  onChange,
  leadingIcon,
  compact = false,
  searchable = false,
  searchPlaceholder = 'Filter options...',
  align = 'left',
  footerAction,
}: SearchSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [above, setAbove] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const labelId = useId();

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? options[0],
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        (opt.description && opt.description.toLowerCase().includes(trimmed))
    );
  }, [options, query]);

  const closeMenu = (restoreFocus = false) => {
    setIsOpen(false);
    setQuery('');
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  };

  const openMenu = () => {
    const bounds = triggerRef.current?.getBoundingClientRect();
    setAbove(!!compact && !!bounds && bounds.top > 240 && window.innerHeight - bounds.bottom < 240);
    const selectedIdx = options.findIndex((opt) => opt.value === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setQuery('');
    setIsOpen(true);
  };

  const toggleMenu = () => {
    if (isOpen) {
      closeMenu(false);
    } else {
      openMenu();
    }
  };

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    closeMenu(true);
  };

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery('');
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        setQuery('');
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && searchable) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, searchable]);

  const handleNavigationKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!isOpen) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filteredOptions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filteredOptions.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length);
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      if (filteredOptions.length > 0) {
        setActiveIndex(filteredOptions.length - 1);
      }
    } else if (event.key === 'Enter') {
      const target = filteredOptions[activeIndex];
      if (target) {
        event.preventDefault();
        handleSelect(target.value);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative w-full min-w-0" onBlur={event => {
      if (compact && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
    }}>
      <input type="hidden" name={name} value={value} />

      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={compact && isOpen ? `${listboxId}-${activeIndex}` : undefined}
        onClick={toggleMenu}
        onKeyDown={handleNavigationKey}
        className={`group w-full flex items-center ${compact ? 'gap-1 h-8 md:h-7 px-1' : 'gap-2.5 px-2.5 py-1.5'} rounded-xl md:rounded-full text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#174C3C]/40 ${
          isOpen ? 'bg-[#EFF5EF]' : 'hover:bg-[#F3F7F3]/80'
        }`}
      >
        {leadingIcon && <span
          className={`shrink-0 transition-colors duration-150 ${
            isOpen ? 'text-[#064B38]' : 'text-[#174C3C] group-hover:text-[#064B38]'
          }`}
          aria-hidden="true"
        >
          {leadingIcon}
        </span>}

        <span className="flex-1 min-w-0">
          <span
            id={labelId}
            className={compact ? 'sr-only' : 'block text-[11px] font-medium text-on-surface-variant leading-tight'}
            data-design-text-token="label-sm"
          >
            {label}
          </span>
          <span className="block text-[13.5px] font-bold text-[#18221D] truncate leading-snug mt-0.5">
            {selectedOption?.label ?? value}
          </span>
        </span>

        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#064B38]' : 'text-[#434844] group-hover:text-[#174C3C]'
          }`}
          stroke="currentColor"
          strokeWidth="1.9"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5.5 7.75L10 12.25L14.5 7.75" />
        </svg>
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={headerTitle}
          onKeyDown={handleNavigationKey}
          className={`moveon-dropdown-enter absolute ${above ? 'bottom-[calc(100%+12px)]' : 'top-[calc(100%+12px)]'} ${
            align === 'right' ? 'right-0 md:left-auto md:right-0' : 'left-0'
          } ${compact ? 'w-56' : 'w-full min-w-[260px] sm:w-[292px]'} z-50 rounded-2xl bg-[#FCFBF8] border border-[#D4E2D6] shadow-[0_22px_48px_rgba(6,75,56,0.18),0_6px_16px_rgba(6,75,56,0.08)] overflow-hidden`}
        >
          {/* Styled Theme Header */}
          <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#064B38] to-[#145C45] text-white flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.11em] text-[#C8F59C]">
              {headerTitle}
            </span>
            <span className="text-[10.5px] font-medium text-white/75">
              {filteredOptions.length} option{filteredOptions.length === 1 ? '' : 's'}
            </span>
          </div>

          {/* Optional Search Input for City Lists */}
          {searchable && (
            <div className="p-2 pb-1.5 border-b border-[#E7EDE8] bg-[#F7FAF7]">
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-[#D7E3D9] focus-within:border-[#174C3C] focus-within:ring-2 focus-within:ring-[#174C3C]/15 transition-all">
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className="w-3.5 h-3.5 text-[#174C3C]/70 shrink-0"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="9" r="5.5" />
                  <path strokeLinecap="round" d="M16 16L13.2 13.2" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full border-0 bg-transparent p-0 text-[12.5px] font-medium text-[#18221D] placeholder:text-[#6B756E] focus:ring-0 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setActiveIndex(0);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear filter"
                    className="text-[11px] font-semibold text-[#5A655D] hover:text-[#064B38] px-1"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="p-1.5 max-h-[256px] overflow-y-auto moveon-dropdown-scroll flex flex-col gap-0.5">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => {
                const isSelected = option.value === value;
                const isActive = index === activeIndex;
                return (
                  <button
                    key={option.value}
                    id={`${listboxId}-${index}`}
                    tabIndex={compact ? -1 : undefined}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(option.value)}
                    className={`group w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left transition-all duration-150 focus:outline-none ${
                      isSelected
                        ? 'bg-[#E7F4EA] text-[#064B38] ring-1 ring-[#174C3C]/15'
                        : isActive
                          ? 'bg-[#F1F6F1] text-[#18221D]'
                          : 'text-[#18221D] hover:bg-[#F1F6F1]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {option.icon && (
                        <span
                          className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#064B38] text-[#B8F58A]'
                              : 'bg-[#EEF5EF] text-[#174C3C] group-hover:bg-[#E2EFE4]'
                          }`}
                          aria-hidden="true"
                        >
                          {option.icon}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span
                          className={`flex items-center gap-1.5 text-[13px] truncate ${
                            isSelected ? 'font-bold text-[#064B38]' : 'font-semibold text-[#18221D]'
                          }`}
                        >
                          <span className="truncate">{option.label}</span>
                          {option.badge && (
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold uppercase tracking-wide ${
                                isSelected
                                  ? 'bg-[#064B38]/10 text-[#064B38]'
                                  : 'bg-[#E9F5D8] text-[#174C3C]'
                              }`}
                            >
                              {option.badge}
                            </span>
                          )}
                        </span>
                        {option.description && (
                          <span className="block text-[11px] text-[#5C665F] truncate mt-0.5">
                            {option.description}
                          </span>
                        )}
                      </span>
                    </span>

                    {isSelected ? (
                      <span
                        className="w-5 h-5 rounded-full bg-[#B8F58A] text-[#064B38] inline-flex items-center justify-center shrink-0 shadow-xs"
                        aria-hidden="true"
                      >
                        <svg viewBox="0 0 16 16" fill="none" className="w-3 h-3" stroke="currentColor" strokeWidth="2.3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8.2L6.5 11.2L12.5 5" />
                        </svg>
                      </span>
                    ) : (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#C4D6C8] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mr-1.5"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-3 py-5 text-center">
                <p className="text-[12.5px] font-semibold text-[#18221D]">No matching city found</p>
                <p className="text-[11px] text-[#5C665F] mt-0.5">Try another hub or browse all Indian cities.</p>
              </div>
            )}
          </div>

          {/* Optional Footer Action */}
          {footerAction && (
            <div className="p-2 border-t border-[#E6EDE7] bg-[#F5F9F5]">
              <button
                type="button"
                onClick={() => {
                  closeMenu(false);
                  footerAction.onClick();
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#EAF5EC] hover:bg-[#DCEEE0] text-[#064B38] text-[12px] font-semibold flex items-center justify-between transition-colors"
              >
                <span>{footerAction.label}</span>
                <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 8H12.5M9.2 4.8L12.5 8L9.2 11.2" />
                </svg>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
