// SPDX-License-Identifier: GPL-3.0-or-later
// SONGCODE by JMSCNC, Copyright (C) 2026 Rev. J. Money / JMSCNC (jmscnc.com).
import { describe, it, expect } from 'vitest';
import { arrange, partNotes, rolesOf, PRESETS, songcode } from '../src/music/arrange.js';
import { bookTracks } from '../src/music/book.js';
import { BOOK } from '../songs/book.js';

const n = (t, key, dur = 0.5) => ({ t, key, dur });

describe('per-track motor assignment', () => {
  const tracks = { A: [n(0, 72), n(1, 74)], B: [n(0.5, 60), n(2, 62)], C: [n(0, 40)] };
  it('rolesOf groups tracks by motor job and drops off', () => {
    expect(rolesOf({ A: 'lead', B: 'lead', C: 'bass', D: 'off' })).toEqual({ lead: ['A', 'B'], fill: [], bass: ['C'], c: [] });
  });
  it('partNotes merges several tracks in time order and accepts one name', () => {
    expect(partNotes(tracks, ['A', 'B']).map((x) => x.t)).toEqual([0, 0.5, 1, 2]);
    expect(partNotes(tracks, 'C')).toBe(tracks.C);
    expect(partNotes(tracks, null)).toEqual([]);
  });
  it('arrange plays two tracks on one motor, one note at a time', () => {
    const { high, low } = arrange(tracks, { lead: ['A', 'B'], bass: ['C'] });
    expect(high.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < high.length; i++) expect(high[i].t).toBeGreaterThanOrEqual(high[i - 1].t + high[i - 1].dur - 1e-9);
    expect(low.map((x) => x.key)).toEqual([40]);
  });
  it('a single name still gives the same result as before', () => {
    expect(arrange(tracks, { lead: 'A', bass: 'C' })).toEqual(arrange(tracks, { lead: ['A'], bass: ['C'] }));
  });
});

describe('Creality Ender 3 Pro preset', () => {
  const p = PRESETS['Creality Ender 3 Pro (Marlin, X + Y)'];
  it('is a Marlin X+Y machine with the stock steps', () => {
    expect(p.flavor).toBe('marlin');
    expect([p.a.axis, p.b.axis, p.a.steps, p.b.steps]).toEqual(['X', 'Y', 80, 80]);
  });
  it('lifts Z before homing, homes X Y, and keeps the song inside the box', () => {
    const r = songcode(bookTracks(BOOK.find((s) => s.id === 'ode-to-joy')), { lead: 'Melody', bass: 'Bass' }, p);
    const iLift = r.lines.findIndex((l) => /^G1 Z10/.test(l));
    const iHome = r.lines.findIndex((l) => /^G28 X Y/.test(l));
    const firstSong = r.lines.findIndex((l, i) => i > iHome && /^G1 .*[XY]-?\d/.test(l) && !/X110 Y110/.test(l));
    expect(iLift).toBeGreaterThan(0);
    expect(iHome).toBeGreaterThan(iLift);
    expect(firstSong).toBeGreaterThan(iHome);
    expect(r.text).not.toMatch(/\bN\d/);
    expect(r.text).not.toMatch(/\bM30\b/);
    expect(r.travel.maxX).toBeLessThanOrEqual(25 + 1e-6);
    expect(r.travel.maxZ).toBeLessThanOrEqual(25 + 1e-6);
  });
});
