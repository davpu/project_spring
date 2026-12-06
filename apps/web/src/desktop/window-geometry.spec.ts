import {
  MIN_SIZE,
  fitRect,
  fromStored,
  loadGeometry,
  saveGeometry,
  toStored,
  type Rect,
} from './window-geometry';

const LAPTOP = { width: 1280, height: 720 };
const FOUR_K = { width: 3840, height: 2100 };

const stored = (rect: Rect, desk = FOUR_K) => toStored(rect, 300, desk, false);

describe('window geometry', () => {
  afterEach(() => localStorage.clear());

  it('puts a window back where it was on the same desk', () => {
    const rect = { x: 500, y: 200, width: 600, height: 400 };
    expect(fromStored(stored(rect, LAPTOP), LAPTOP)).toEqual(rect);
  });

  it('keeps a window at the right edge at the right edge of a smaller desk', () => {
    const rect = { x: 3840 - 600, y: 0, width: 600, height: 400 };
    expect(fromStored(stored(rect), LAPTOP)).toMatchObject({
      x: 1280 - 600,
      y: 0,
    });
  });

  it('keeps a centred window centred', () => {
    const rect = {
      x: (3840 - 600) / 2,
      y: (2100 - 400) / 2,
      width: 600,
      height: 400,
    };
    expect(fromStored(stored(rect), LAPTOP)).toEqual({
      x: (1280 - 600) / 2,
      y: (720 - 400) / 2,
      width: 600,
      height: 400,
    });
  });

  it('keeps the size in px, shrunk to fit a smaller desk', () => {
    const rect = { x: 0, y: 0, width: 2000, height: 1500 };
    const onLaptop = fromStored(stored(rect), LAPTOP);
    expect(onLaptop).toEqual({ x: 0, y: 0, width: 1280, height: 720 });
    // ...and grows back on the big screen.
    expect(fromStored(stored(rect), FOUR_K)).toEqual(rect);
  });

  it('places a window that fits its content by the height it had', () => {
    const rect = { x: 0, y: 2100 - 300, width: 600, height: null };
    expect(fromStored(stored(rect), LAPTOP)).toEqual({
      x: 0,
      y: 720 - 300,
      width: 600,
      height: null,
    });
  });

  it('moves a dragged window fully onto the desk, no smaller than the minimum', () => {
    expect(
      fitRect({ x: -50, y: 900, width: 100, height: 50 }, 0, LAPTOP),
    ).toEqual({
      x: 0,
      y: 720 - MIN_SIZE.height,
      width: MIN_SIZE.width,
      height: MIN_SIZE.height,
    });
  });

  it('remembers windows and forgets entries that no longer parse', () => {
    const geometry = stored({ x: 0, y: 0, width: 600, height: 400 });
    saveGeometry('spring', geometry);
    const saved = JSON.parse(localStorage.getItem('spring:windows:v1') ?? '');
    localStorage.setItem(
      'spring:windows:v1',
      JSON.stringify({ ...saved, recycle: { rx: 5 }, solitaire: geometry }),
    );
    expect(loadGeometry()).toEqual({ spring: geometry });

    localStorage.setItem('spring:windows:v1', '{not json');
    expect(loadGeometry()).toEqual({});
  });
});
