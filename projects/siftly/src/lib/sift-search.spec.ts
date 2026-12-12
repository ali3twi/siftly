import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { SiftSearch } from './sift-search';
import type { SiftFacet, SiftSearchEvent, SiftToken } from './sift.types';

@Component({
  imports: [SiftSearch],
  template: `<sift-search
    [facets]="facets"
    [(tokens)]="tokens"
    [beforeRemove]="guard"
    (search)="searches.push($event)"
  />`
})
class Host {
  facets: SiftFacet[] = [
    { key: 'status', label: 'Status', type: 'select', values: ['Open', 'Closed'] },
    { key: 'amount', type: 'number' },
    { key: 'created', label: 'Created', type: 'date' },
    { key: 'due', type: 'date', operators: ['between'], presets: false }
  ];
  tokens = signal<SiftToken[]>([]);
  searches: SiftSearchEvent[] = [];
  allowRemove = true;
  guard = () => this.allowRemove;
}

describe('SiftSearch', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let input: HTMLInputElement;
  let search: SiftSearch;

  const type = async (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const key = async (k: string, el: HTMLElement = input) => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
    input = fixture.nativeElement.querySelector('.sift-input');
    search = fixture.debugElement.children[0].componentInstance;
    input.focus();
    await fixture.whenStable();
  });

  it('turns "field:" into a draft and Enter commits a value', async () => {
    await type('status:');
    expect(fixture.nativeElement.querySelector('.sift-draft')?.textContent).toContain('Status');
    await type('Op');
    await key('Enter');
    await fixture.whenStable();
    expect(host.tokens().map((t) => [t.facet, t.value])).toEqual([['status', 'Open']]);
    expect(host.searches.at(-1)?.query).toBe('status: "Open"');
  });

  const q = (sel: string): HTMLElement => fixture.nativeElement.querySelector(sel);
  const qa = (sel: string): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll(sel));
  const click = async (el: HTMLElement) => {
    el.click();
    await fixture.whenStable();
  };
  const fill = async (el: HTMLInputElement, value: string) => {
    el.value = value;
    el.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  it('adds a date range from the Between picker and shows it as a range', async () => {
    await type('created:');
    const seg = qa('.sift-seg');
    expect(seg.map((b) => b.textContent?.trim())).toEqual(['On', 'Before', 'After', 'Between']);
    await click(seg[3]);
    const [from, to] = qa('.sift-field__input') as HTMLInputElement[];
    expect(from.type).toBe('date');
    await fill(from, '2026-03-01');
    await fill(to, '2026-03-31');
    await click(q('.sift-apply'));
    await fixture.whenStable();
    expect(host.tokens().map((t) => [t.facet, t.value])).toEqual([['created', '2026-03-01..2026-03-31']]);
    expect(q('.sift-chip__value').textContent?.trim()).toBe('2026-03-01 – 2026-03-31');
    expect(document.activeElement).toBe(input);
  });

  it('asks for both ends of a range before applying', async () => {
    await type('created:');
    await click(qa('.sift-seg')[3]);
    await fill(qa('.sift-field__input')[0] as HTMLInputElement, '2026-03-01');
    await click(q('.sift-apply'));
    expect(host.tokens()).toEqual([]);
    expect(q('.sift-error').textContent).toContain('both ends');
  });

  it('uses a comparison and presets for dates', async () => {
    await type('created:');
    await click(qa('.sift-seg')[2]);
    await fill(qa('.sift-field__input')[0] as HTMLInputElement, '2026-01-01');
    await key('Enter', qa('.sift-field__input')[0]);
    await fixture.whenStable();
    expect(host.tokens()[0].value).toBe('>2026-01-01');
    expect(q('.sift-chip__value').textContent?.trim()).toBe('After 2026-01-01');

    await type('created:');
    expect(qa('.sift-preset').map((b) => b.textContent?.trim())).toContain('Last 7 days');
    await click(qa('.sift-preset')[1]);
    await fixture.whenStable();
    expect(host.tokens()[1].value).toMatch(/^\d{4}-\d{2}-\d{2}\.\.\d{4}-\d{2}-\d{2}$/);
  });

  it('offers a number range and honours facet.operators and presets: false', async () => {
    await type('amount:');
    await click(qa('.sift-seg')[3]);
    const [from, to] = qa('.sift-field__input') as HTMLInputElement[];
    expect(from.type).toBe('number');
    await fill(from, '500');
    await fill(to, '2000');
    await click(q('.sift-apply'));
    await fixture.whenStable();
    expect(host.tokens()[0].value).toBe('500..2000');

    await type('due:');
    expect(qa('.sift-seg').map((b) => b.textContent?.trim())).toEqual(['Between']);
    expect(qa('.sift-field__input').length).toBe(2);
    expect(qa('.sift-preset').length).toBe(0);
  });

  it('lets Enter press a comparison button instead of applying', async () => {
    await type('created:');
    const seg = qa('.sift-seg')[3];
    const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    seg.dispatchEvent(ev);
    await fixture.whenStable();
    expect(ev.defaultPrevented).toBe(false);
    expect(q('.sift-error')).toBeNull();
    expect(host.tokens()).toEqual([]);
  });

  it('loads an edited range chip back into the picker', async () => {
    search.addToken('created', '2026-03-01..2026-03-31');
    await fixture.whenStable();
    search.editToken(0);
    await fixture.whenStable();
    expect(q('.sift-seg.is-on').textContent?.trim()).toBe('Between');
    const [from, to] = qa('.sift-field__input') as HTMLInputElement[];
    expect([from.value, to.value]).toEqual(['2026-03-01', '2026-03-31']);
  });

  it('accepts typed date ranges', async () => {
    await type('created:');
    await type('2026-05-01..2026-05-10');
    await key('Enter');
    await fixture.whenStable();
    expect(host.tokens()[0].value).toBe('2026-05-01..2026-05-10');
  });

  it('rejects invalid numbers', async () => {
    await type('amount:');
    await type('abc');
    await key('Enter');
    await fixture.whenStable();
    expect(host.tokens()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.sift-error')?.textContent).toContain('number');
  });

  it('adds free text on Enter and searches', async () => {
    await type('late order');
    // Dropdown shows the free-text row; pick it.
    await key('ArrowDown');
    await key('Enter');
    await fixture.whenStable();
    expect(host.tokens()[0]).toMatchObject({ facet: 'text', value: 'late order' });
  });

  it('Backspace selects the last chip, then removes it', async () => {
    search.setQuery('status: Open amount: 5');
    await fixture.whenStable();
    await key('Backspace');
    const chip = fixture.nativeElement.querySelector('.sift-chip.is-selected') as HTMLElement;
    expect(chip.textContent).toContain('5');
    await key('Backspace', chip);
    await fixture.whenStable();
    expect(host.tokens().map((t) => t.value)).toEqual(['Open']);
  });

  it('respects beforeRemove', async () => {
    search.setQuery('status: Open');
    await fixture.whenStable();
    host.allowRemove = false;
    expect(await search.removeToken(0)).toBe(false);
    expect(host.tokens().length).toBe(1);
  });

  it('keeps the chip in [(tokens)] while it is being edited, and replaces it in place', async () => {
    search.setQuery('status: Open amount: 5');
    await fixture.whenStable();
    const ids = host.tokens().map((t) => t.id);
    search.editToken(0);
    await fixture.whenStable();
    expect(host.tokens().map((t) => t.value)).toEqual(['Open', '5']); // still there mid-edit
    await type('Closed');
    await key('Enter');
    await fixture.whenStable();
    expect(host.tokens().map((t) => [t.id, t.value])).toEqual([[ids[0], 'Closed'], [ids[1], '5']]);
  });

  it('refuses an edit that duplicates another chip, keeping both chips', async () => {
    search.setQuery('status: Open status: Closed');
    await fixture.whenStable();
    search.editToken(0);
    await fixture.whenStable();
    await type('Closed');
    await key('Enter');
    await fixture.whenStable();
    expect(host.tokens().map((t) => t.value)).toEqual(['Open', 'Closed']);
    expect(fixture.nativeElement.querySelector('.sift-error')?.textContent).toContain('already');
  });

  it('addToken() during an edit adds a new chip and leaves the edit alone', async () => {
    search.setQuery('status: Open');
    await fixture.whenStable();
    search.editToken(0);
    await fixture.whenStable();
    expect(await search.addToken('amount', '7')).toBe(true);
    expect(host.tokens().map((t) => t.value)).toEqual(['Open', '7']);
  });

  it('addToken() and clear() from code do not move focus', async () => {
    input.blur();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    await search.addToken('status', 'Open');
    await search.clear();
    await fixture.whenStable();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('exposes the query and grouped filters', async () => {
    search.setQuery('status: Open status: Closed hello');
    await fixture.whenStable();
    expect(search.getFilters()).toEqual({ status: ['Open', 'Closed'], text: ['hello'] });
    expect(search.getQuery()).toBe('status: "Open" status: "Closed" hello');
  });
});
