import { stringifySearch, validateWindowSearch } from './window-search';

describe('validateWindowSearch', () => {
  it('reads comma lists and arrays', () => {
    expect(
      validateWindowSearch({ open: 'spring,recycle', min: ['recycle'] }),
    ).toEqual({
      open: ['spring', 'recycle'],
      min: ['recycle'],
    });
  });

  it('drops unknown ids and duplicates but keeps the rest', () => {
    expect(validateWindowSearch({ open: 'spring,nope,spring' })).toEqual({
      open: ['spring'],
      min: undefined,
    });
  });

  it('treats empty, wrong-typed or missing lists as no list', () => {
    expect(validateWindowSearch({ open: '', min: 42 })).toEqual({
      open: undefined,
      min: undefined,
    });
    expect(validateWindowSearch({})).toEqual({
      open: undefined,
      min: undefined,
    });
  });

  it('only minimises open windows', () => {
    expect(
      validateWindowSearch({ open: 'spring', min: 'spring,recycle' }),
    ).toEqual({
      open: ['spring'],
      min: ['spring'],
    });
    expect(validateWindowSearch({ min: 'spring' })).toEqual({
      open: undefined,
      min: undefined,
    });
  });

  it('reads back what stringifySearch writes', () => {
    const search = { open: ['spring', 'recycle'], min: ['recycle'] } as const;
    const query = stringifySearch(search);
    expect(query).toBe('?open=spring,recycle&min=recycle');
    const params = Object.fromEntries(new URLSearchParams(query));
    expect(validateWindowSearch(params)).toEqual(search);
  });
});
