# Siftly

**A faceted search box for Angular.** Users build filters as chips, like
`status: Shipped`, `amount: >1000` or `customer: Acme`, by typing, clicking, or using only the keyboard.

- One standalone component, **no runtime dependencies** (no RxJS, jQuery or UI kit required)
- Signals, `OnPush`, zoneless-ready
- Full keyboard model, ARIA combobox and screen-reader announcements
- Sync, Promise or Observable value suggestions, debounced, with stale replies dropped
- Date and number pickers: On, Before, After or **Between** (a range), plus quick dates like *Last 7 days*
- `formControl` / `ngModel` support
- Guards, validation, custom templates, CSS-variable theming, light/dark/auto
- A pure query parser you can use on the server: `parseQuery` / `serializeQuery`

![Siftly in use: picking Status Shipped, Amount more than 1000 and a Created date range, then switching the range to This month](https://raw.githubusercontent.com/ali3twi/siftly/main/docs/screenshots/siftly-demo.gif)

**[Try the live demo](https://ali3twi.github.io/siftly/)**. Source and issues: [github.com/ali3twi/siftly](https://github.com/ali3twi/siftly).

---

## Install

```bash
npm install siftly-search
```

Peer dependencies: `@angular/core`, `@angular/common` and `@angular/forms` `^22.0.0`.
Built and tested with Angular 22.

## Quick start

```ts
import { Component } from '@angular/core';
import { SIFTLY, SiftFacet, SiftSearchEvent } from 'siftly-search';

@Component({
  selector: 'app-orders',
  imports: [SIFTLY],
  template: `<sift-search [facets]="facets" (search)="onSearch($event)" />`
})
export class OrdersPage {
  facets: SiftFacet[] = [
    { key: 'status', type: 'select', values: ['Open', 'Shipped', 'Cancelled'] },
    { key: 'customer', values: (term) => this.api.customers(term) }, // Promise or Observable
    { key: 'amount', type: 'number', unquoted: true },               // 100, >100, 10..20
    { key: 'created', type: 'date' }                                 // on, before, after or between two dates
  ];

  onSearch(e: SiftSearchEvent) {
    e.query;   // 'status: "Open" amount: >100 late'
    e.tokens;  // [{ id, facet: 'status', value: 'Open' }, …]
    e.text;    // 'late'  (free text only)
  }
}
```

## Facets

| Property      | Type                                       | What it does |
|---------------|--------------------------------------------|--------------|
| `key`         | `string`                                   | Identifier written to the query and emitted in tokens. |
| `label`       | `string`                                   | Display name. Defaults to `key`. |
| `type`        | `'text' \| 'number' \| 'date' \| 'select'` | Value editor and validation. `select` accepts only listed values. |
| `values`      | `array \| (term, facet) => array \| Promise \| Observable` | Suggestions. Strings or `{ value, label?, hint? }`. |
| `group`       | `string`                                   | Groups facets under a heading in the dropdown. |
| `description` | `string`                                   | Help line under the facet name. |
| `color`       | CSS colour                                 | Tints this facet's chips. Default: derived from the key. |
| `unquoted`    | `boolean`                                  | Serialize values without quotes. |
| `max`         | `number`                                   | Maximum chips of this facet. |
| `placeholder` | `string`                                   | Placeholder while typing this facet's value. |
| `validate`    | `(value) => string \| null`                | Return an error message to reject a value. |
| `operators`   | `('=' \| '<' \| '>' \| '<=' \| '>=' \| 'between')[]` | `number` / `date` only: comparisons offered in the picker. Default `['=', '<', '>', 'between']`. |
| `presets`     | `{ label, value }[] \| false`               | One-click values in the picker. Dates get Today, Last 7 days, Last 30 days, This month, This year. |

## Dates and number ranges

Choosing a `date` or `number` facet opens a picker under the box: pick a comparison, fill in the value,
then press **Apply** or Enter. **Between** shows two fields (From and To). Dates also get one-click presets.

![The date range picker: On, Before, After and Between, From and To dates, an Apply button and presets such as Last 7 days](https://raw.githubusercontent.com/ali3twi/siftly/main/docs/screenshots/siftly-component@2x.png)

| Comparison | Date chip | Number chip | Stored value |
|---|---|---|---|
| On / Equals | `Created 2026-03-01` | `Amount 100` | `2026-03-01`, `100` |
| Before / Less than | `Created Before 2026-03-01` | `Amount < 100` | `<2026-03-01`, `<100` |
| After / More than | `Created After 2026-03-01` | `Amount > 100` | `>2026-03-01`, `>100` |
| Between | `Created 2026-03-01 – 2026-03-31` | `Amount 500 – 2000` | `2026-03-01..2026-03-31`, `500..2000` |

Users can also type these values directly, e.g. `created: 2026-03-01..2026-03-31`. Editing a chip loads it back into the picker.

```ts
facets: SiftFacet[] = [
  { key: 'created', type: 'date' },                                     // all comparisons + presets
  { key: 'due', type: 'date', operators: ['between'], presets: false },  // ranges only
  { key: 'amount', type: 'number', operators: ['>=', '<=', 'between'] },
  {
    key: 'shipped', type: 'date',
    presets: [{ label: 'Q1 2026', value: '2026-01-01..2026-03-31' }]   // your own presets
  }
];
```

Filter rows on the client with `matchesDate(row.created, token.value)` and `matchesNumber(row.amount, token.value)`.
Every label (comparison names, From, To, Apply, presets) can be translated through the `labels` input.

## Inputs

| Input | Default | Description |
|---|---|---|
| `facets` | `[]` | The fields users can filter on. |
| `[(tokens)]` | `[]` | The chips. Two-way bindable. |
| `query` | — | Set the chips from a query string (e.g. from the URL). |
| `placeholder` | `'Filter by typing…'` | Shown while the box is empty. |
| `autosearch` | `true` | Emit `(search)` after every add, edit or remove. |
| `showFacetsOnFocus` | `true` | Open the field list when the input gets focus. |
| `allowFreeText` | `true` | Allow text that isn't tied to a field. |
| `allowUnknownFacets` | `false` | Accept `anykey: value` for keys not in `facets`. |
| `allowDuplicates` | `false` | Allow the same facet and value twice. |
| `maxTokens` | — | Maximum number of chips. |
| `remainderKey` | `'text'` | Facet key used for free-text chips. |
| `beforeAdd` / `beforeRemove` / `beforeClear` | — | Guards: `(payload) => boolean \| Promise<boolean>`. Return false to cancel. |
| `readOnly`, `disabled` | `false` | Lock the box. |
| `size` | `'md'` | `'sm' \| 'md' \| 'lg'`. |
| `theme` | `'light'` | `'light' \| 'dark' \| 'auto'` (`auto` follows the OS). |
| `valueFormat` | `'tokens'` | What `formControl` / `ngModel` holds: `'tokens'` or `'query'`. |
| `matcher` | word-start | `(term, label) => boolean` for matching typed text. |
| `debounce` | `200` | Milliseconds before calling an async value source. |
| `labels` | English | Partial `SiftLabels` to translate or reword every visible string. |
| `showHints` | `true` | Keyboard hints at the bottom of the dropdown. |
| `ariaLabel` | `'Search filters'` | Accessible name of the box. |

## Outputs

| Output | Payload | When |
|---|---|---|
| `(search)` | `{ query, tokens, text, trigger }` | Enter, or after changes when `autosearch` is on. `trigger` is `'enter' \| 'autosearch' \| 'clear' \| 'api'`. |
| `(tokenAdd)` | `{ token, index, tokens }` | A chip was added. |
| `(tokenRemove)` | `{ token, index, tokens }` | A chip was removed. |
| `(tokenUpdate)` | `{ token, previous, index, tokens }` | A chip was edited. |
| `(cleared)` | `SiftToken[]` | Everything was cleared (payload: removed chips). |
| `(facetSelect)` | `SiftFacet` | A field was picked; the user is typing its value. |
| `(invalid)` | `{ facet, value, message }` | Validation rejected a value. |
| `(queryChange)` | `string` | The serialized query changed. |
| `(textChange)` | `string` | The raw input text changed. |
| `(focused)`, `(blurred)` | — | Focus entered or left the component. |
| `(panelOpen)` | `boolean` | The dropdown opened or closed. |

## Methods

Get the instance with `#s="siftSearch"` or `viewChild(SiftSearch)`.

```ts
s.setQuery('status: Open amount: >100');  // replace chips, no (search)
s.getQuery();                              // 'status: "Open" amount: >100'
s.getFilters();                            // { status: ['Open'], amount: ['>100'] }
s.addToken('status', 'Shipped');           // Promise<boolean>; runs validation and beforeAdd
s.removeToken(0);                          // by index or token id
s.editToken(1);                            // open a chip for editing
s.startFacet('customer');                  // start a chip and focus its value
s.selectAll(); s.clear(); s.focus();
s.runSearch();                             // emit (search) with trigger 'api'
```

## Custom templates

```html
<sift-search [facets]="facets">
  <ng-template siftToken let-token let-label="label" let-remove="remove" let-edit="edit" let-selected="selected">
    <span class="my-chip">{{ label }}: {{ token.value }} <button (click)="$event.stopPropagation(); remove()">×</button></span>
  </ng-template>

  <ng-template siftOption let-kind="kind" let-label="label" let-facet="facet" let-option="option" let-active="active">
    {{ label }} @if (option?.hint) { <small>{{ option.hint }}</small> }
  </ng-template>

  <ng-template siftEmpty let-term let-kind="kind">Nothing matches “{{ term }}”.</ng-template>
  <ng-template siftPrefix><my-saved-searches-menu /></ng-template>
  <ng-template siftSuffix><button (click)="save()">Save view</button></ng-template>
</sift-search>
```

All template contexts are typed (`SiftTokenContext`, `SiftOptionContext`, `SiftEmptyContext`).

## Forms

```html
<sift-search [facets]="facets" [formControl]="filters" />                     <!-- SiftToken[] -->
<sift-search [facets]="facets" valueFormat="query" [(ngModel)]="queryString" /> <!-- string -->
```

## Theming

Every colour and size is a CSS custom property. Set them on `sift-search` or any ancestor:

```css
sift-search {
  --sift-accent: #6d28d9;
  --sift-radius: 999px;
  --sift-chip-radius: 999px;
  --sift-font: 'Inter', sans-serif;
}
```

Tokens: `--sift-font`, `--sift-font-size`, `--sift-height`, `--sift-radius`, `--sift-chip-radius`,
`--sift-bg`, `--sift-fg`, `--sift-muted`, `--sift-border`, `--sift-border-hover`, `--sift-accent`,
`--sift-ring`, `--sift-chip-bg`, `--sift-chip-fg`, `--sift-panel-bg`, `--sift-panel-shadow`,
`--sift-active-bg`, `--sift-hit`, `--sift-danger`, `--sift-z`.

## Keyboard

| Keys | Action |
|---|---|
| `field` `:` | Start a chip for that field |
| `↑` `↓` | Move through suggestions |
| `Enter` | Pick a suggestion, commit the value, or search |
| `Tab` | Commit what you typed and keep going |
| `Backspace` at the start | Select the previous chip; press again to remove it |
| `←` `→` | Move between chips |
| `Enter` / `F2` on a chip | Edit it in place |
| `Delete` / `Backspace` on a chip | Remove it |
| `Ctrl/Cmd` + `A` | Select all chips (then `Delete` clears) |
| `Esc` | Close the list, then cancel the chip being edited |

## Query helpers (no Angular needed)

```ts
import { parseQuery, serializeQuery, groupTokens, parseNumberValue, matchesNumber, parseDateValue, matchesDate } from 'siftly-search';

const tokens = parseQuery('status: "On hold" amount: 10..20 urgent', { facets });
serializeQuery(tokens, { facets });   // round-trips
groupTokens(tokens);                  // { status: ['On hold'], amount: ['10..20'], text: ['urgent'] }
parseNumberValue('>=5');              // { op: '>=', value: 5 }
matchesNumber(15, '10..20');          // true
parseDateValue('2026-03-31..2026-03-01'); // { op: 'between', value: '2026-03-01', to: '2026-03-31' }
matchesDate('2026-03-15', '>2026-03-01'); // true (also accepts a Date or an ISO timestamp)
```

Use them to sync filters to the URL, to build backend queries, or in Node.

## Licence

MIT. Free for personal and commercial use; see [LICENSE](LICENSE).

Feedback shapes what comes next: please open an issue or a discussion for bugs and feature requests.

## Run the demo locally

```bash
git clone https://github.com/ali3twi/siftly.git
cd siftly
npm install
npx ng serve siftly-demo   # http://localhost:4200
```

The demo has a live orders table with an event log, plus seven examples: basic setup, server suggestions,
custom chips, Angular forms, guards and validation, theming, and the programmatic API.
See [CONTRIBUTING.md](CONTRIBUTING.md) for tests, builds and how to contribute.