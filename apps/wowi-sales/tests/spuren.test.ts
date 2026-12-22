import { expect, it } from 'vitest';
import { spuren } from '@/domain/spuren';
import type { Termin } from '@/domain/typen';
import { vonBerlin } from '@/domain/zeit';

const t = (id: string, von: string, bis: string): Termin => ({ id, quelle: 'lokal', art: 'kunde', titel: id, start: vonBerlin('2026-12-22', von).toISOString(), ende: vonBerlin('2026-12-22', bis).toISOString() });
const lege = (...l: Termin[]) => spuren(l, vonBerlin('2026-12-22').getTime()).map((p) => [p.termin.id, p.spur, p.spuren]);
it('legt überlappende Termine nebeneinander und angrenzende untereinander', () => {
  expect(lege(t('a', '09:00', '10:00'), t('b', '09:30', '11:00'), t('c', '10:00', '10:30'), t('d', '11:00', '12:00'))).toEqual([['a', 0, 2], ['b', 1, 2], ['c', 0, 2], ['d', 0, 1]]);
});
it('gibt kurzen Terminen eine lesbare Höhe', () => {
  expect(spuren([t('a', '09:00', '09:05')], vonBerlin('2026-12-22').getTime())[0]).toMatchObject({ von: 540, bis: 570 });
});
