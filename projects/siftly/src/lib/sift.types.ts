/** How a facet's value is entered and validated. */
export type SiftFacetType = 'text' | 'number' | 'date' | 'select';

/** A comparison offered by `number` and `date` facets. `between` asks for a range. */
export type SiftRangeOp = '=' | '>' | '>=' | '<' | '<=' | 'between';

/** A one-click choice in a facet's picker, e.g. "Last 7 days". */
export interface SiftPreset {
  label: string;
  /** The facet value to add, e.g. `2026-01-01..2026-01-31`. A function is called on click. */
  value: string | (() => string);
}

/** A suggested value for a facet. A bare string is shorthand for `{ value }`. */
export interface SiftOption {
  value: string;
  /** Shown in the dropdown instead of `value`. */
  label?: string;
  /** Secondary text shown on the right of the option (e.g. a count). */
  hint?: string;
}

/** Anything that subscribes like an RxJS Observable. Siftly has no RxJS dependency. */
export interface SiftSubscribable<T> {
  subscribe(observer: { next: (value: T) => void; error?: (err: unknown) => void }): {
    unsubscribe(): void;
  };
}

/** A sync value, a Promise or an Observable — value sources may return any of them. */
export type SiftAsync<T> = T | Promise<T> | SiftSubscribable<T>;

/**
 * Where a facet's suggestions come from: a static list, or a function called
 * (debounced) with what the user has typed so far.
 */
export type SiftValueSource =
  | ReadonlyArray<string | SiftOption>
  | ((term: string, facet: SiftFacet) => SiftAsync<ReadonlyArray<string | SiftOption>>);

/** A category the user can filter on, e.g. `status`, `customer`, `created`. */
export interface SiftFacet {
  /** Stable identifier written into the query string and emitted in tokens. */
  key: string;
  /** Human label shown in chips and in the dropdown. Defaults to `key`. */
  label?: string;
  /** Value editor behaviour. Default `text`. */
  type?: SiftFacetType;
  /** Suggested values. Required for `select`, optional for the other types. */
  values?: SiftValueSource;
  /** Groups facets under a heading in the dropdown. */
  group?: string;
  /** One line of help shown under the facet name in the dropdown. */
  description?: string;
  /** Any CSS colour; tints this facet's chips. */
  color?: string;
  /** Write values without quotes in the query string. */
  unquoted?: boolean;
  /** How many chips of this facet may exist at once. Default unlimited. */
  max?: number;
  /** Placeholder shown while the user is typing this facet's value. */
  placeholder?: string;
  /** Return an error message to reject a value, or `null` to accept it. */
  validate?: (value: string) => string | null;
  /**
   * `number` and `date` facets: the comparisons offered in the picker, in order.
   * Default `['=', '<', '>', 'between']`. The first one is selected when the picker opens.
   */
  operators?: ReadonlyArray<SiftRangeOp>;
  /**
   * One-click choices shown in the picker. `date` facets get Today, Last 7 days,
   * Last 30 days, This month and This year by default; pass `false` to hide them.
   */
  presets?: ReadonlyArray<SiftPreset> | false;
}

/** One chip in the search box. */
export interface SiftToken {
  /** Unique per chip; stable across edits. */
  id: string;
  /** The facet key, or the `remainderKey` for free text. */
  facet: string;
  value: string;
}

/** Emitted whenever a search should run. */
export interface SiftSearchEvent {
  /** The serialized query, e.g. `status: "Open" customer: "Acme" late shipment`. */
  query: string;
  tokens: SiftToken[];
  /** All free-text chips joined with spaces. */
  text: string;
  /** What caused the search. */
  trigger: 'enter' | 'autosearch' | 'clear' | 'api';
}

export interface SiftTokenEvent {
  token: SiftToken;
  index: number;
  tokens: SiftToken[];
}

export interface SiftTokenUpdateEvent extends SiftTokenEvent {
  previous: SiftToken;
}

/** Text shown by the component. Pass a partial object to translate or reword it. */
export interface SiftLabels {
  placeholder: string;
  facetsHeading: string;
  valuesHeading: string;
  freeText: string;
  noFacets: string;
  noValues: string;
  loading: string;
  clear: string;
  remove: string;
  limitReached: string;
  invalidNumber: string;
  invalidDate: string;
  /** Shown when Apply is pressed with one end of a range missing. */
  invalidRange: string;
  apply: string;
  rangeFrom: string;
  rangeTo: string;
  /** Comparison names for `date` facets. */
  dateOps: Record<SiftRangeOp, string>;
  /** Comparison names for `number` facets. */
  numberOps: Record<SiftRangeOp, string>;
  presetToday: string;
  presetLast7: string;
  presetLast30: string;
  presetThisMonth: string;
  presetThisYear: string;
}

export const SIFT_DEFAULT_LABELS: SiftLabels = {
  placeholder: 'Filter by typing, or pick a field…',
  facetsHeading: 'Filter by',
  valuesHeading: 'Values',
  freeText: 'Search for',
  noFacets: 'No field matches that text. Press Enter to search it as free text.',
  noValues: 'No suggestions. Press Enter to use what you typed.',
  loading: 'Loading suggestions…',
  clear: 'Clear all filters',
  remove: 'Remove filter',
  limitReached: 'This field can only be used {max} time(s).',
  invalidNumber: 'Enter a number, a comparison such as >100, or a range such as 10..20.',
  invalidDate: 'Enter a date as YYYY-MM-DD, a comparison such as >2026-01-01, or a range such as 2026-01-01..2026-01-31.',
  invalidRange: 'Fill in both ends of the range.',
  apply: 'Apply',
  rangeFrom: 'From',
  rangeTo: 'To',
  dateOps: { '=': 'On', '<': 'Before', '>': 'After', '<=': 'On or before', '>=': 'On or after', between: 'Between' },
  numberOps: { '=': 'Equals', '<': 'Less than', '>': 'More than', '<=': 'At most', '>=': 'At least', between: 'Between' },
  presetToday: 'Today',
  presetLast7: 'Last 7 days',
  presetLast30: 'Last 30 days',
  presetThisMonth: 'This month',
  presetThisYear: 'This year'
};

/**
 * Optional async guard. Return `false` (or a Promise of `false`) to cancel the change.
 * Use it for confirmations, permission checks or server-side validation.
 */
export type SiftGuard<T> = (payload: T) => boolean | Promise<boolean>;

/** Shape of what the component binds to `[(ngModel)]` / `formControl`. */
export type SiftValueFormat = 'tokens' | 'query';

/** Controls matching facets and values against typed text. */
export type SiftMatcher = (term: string, label: string) => boolean;

/** Default matcher: every typed word must start a word in the label. */
export const siftWordStartMatcher: SiftMatcher = (term, label) => {
  const words = term.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const target = label.toLowerCase();
  return words.every((w) => target.startsWith(w) || target.includes(' ' + w) || target.includes('-' + w) || target.includes('_' + w));
};
