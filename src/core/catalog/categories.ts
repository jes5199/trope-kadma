export type Category = 'Torah' | 'Haftarah' | 'Holidays' | 'Megillot' | 'Tehillim' | 'Demo';
export const CATEGORY_ORDER: readonly Category[] = ['Torah', 'Haftarah', 'Holidays', 'Megillot', 'Tehillim', 'Demo'];

const BY_TYPE: Record<string, Category> = {
  Torah: 'Torah', Maftir: 'Torah', Haftarah: 'Haftarah', HiHoliday: 'Holidays',
  Esther: 'Megillot', Eichah: 'Megillot', 'Ruth-Koheles-ShirHashirim': 'Megillot', Tehillim: 'Tehillim',
};

/** Picker category for an option. An unmapped TYPE throws. */
export function categoryFor(o: { type: string; name: string }): Category {
  if (o.name.startsWith('Demo -')) return 'Demo';
  const c = BY_TYPE[o.type];
  if (!c) throw new Error(`unmapped TYPE "${o.type}"`);
  return c;
}
