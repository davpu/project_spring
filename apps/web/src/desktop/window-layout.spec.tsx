import { act, fireEvent, screen, within } from '@testing-library/react';
import { renderApp, startApi } from '../test/render-app';
import { toStored } from './window-geometry';

// jsdom's viewport is 1024 × 768; the taskbar takes 48 px of it.
const DESK = { width: 1024, height: 720 };

const resizeBrowser = (width: number, height = 768) =>
  act(() => {
    Object.assign(window, { innerWidth: width, innerHeight: height });
    window.dispatchEvent(new Event('resize'));
  });

const remember = (rect: {
  x: number;
  y: number;
  width: number;
  height: number;
}) =>
  localStorage.setItem(
    'spring:windows:v1',
    JSON.stringify({ recycle: toStored(rect, rect.height, DESK, false) }),
  );

const recycleBin = () => screen.getByRole('dialog', { name: 'Recycle Bin' });

const placement = (el: HTMLElement) => ({
  left: el.style.left,
  top: el.style.top,
  width: el.style.width,
  height: el.style.height,
});

describe('window layout', () => {
  let restore: () => void = () => undefined;
  beforeEach(() => {
    restore = startApi(() => undefined, false).restore;
  });
  afterEach(() => {
    restore();
    localStorage.clear();
    resizeBrowser(1024);
  });

  it('opens a remembered window where it was left', async () => {
    remember({ x: 1024 - 300, y: 0, width: 300, height: 200 });
    await renderApp('/?open=recycle');
    expect(placement(recycleBin())).toEqual({
      left: '724px',
      top: '0px',
      width: '300px',
      height: '200px',
    });
  });

  it('keeps windows in their relative place when the browser resizes', async () => {
    remember({ x: 1024 - 300, y: 0, width: 300, height: 200 });
    await renderApp('/?open=recycle');

    resizeBrowser(800);
    expect(recycleBin().style.left).toBe(`${800 - 300}px`);
  });

  it('moves a window by its title bar and remembers it', async () => {
    remember({ x: 100, y: 100, width: 300, height: 200 });
    await renderApp('/?open=recycle');
    const title = within(recycleBin()).getByText('Recycle Bin');

    fireEvent.pointerDown(title, { button: 0, clientX: 150, clientY: 110 });
    fireEvent.pointerMove(title, { clientX: 250, clientY: 160 });
    fireEvent.pointerUp(title);
    expect(placement(recycleBin())).toMatchObject({
      left: '200px',
      top: '150px',
    });

    // Dragged off the bottom-right corner: stops at the edge of the desk.
    fireEvent.pointerDown(title, { button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(title, { clientX: 5000, clientY: 5000 });
    fireEvent.pointerUp(title);
    expect(placement(recycleBin())).toMatchObject({
      left: `${1024 - 300}px`,
      top: `${720 - 200}px`,
    });

    const saved = JSON.parse(localStorage.getItem('spring:windows:v1') ?? '');
    expect(saved.recycle).toMatchObject({ rx: 1, ry: 1 });
  });

  it('maximises and restores, and remembers which', async () => {
    remember({ x: 100, y: 100, width: 300, height: 200 });
    await renderApp('/?open=recycle');

    fireEvent.click(screen.getByRole('button', { name: 'Maximize' }));
    expect(placement(recycleBin())).toEqual({
      left: '0px',
      top: '0px',
      width: '1024px',
      height: '720px',
    });
    const saved = JSON.parse(localStorage.getItem('spring:windows:v1') ?? '');
    expect(saved.recycle.maximized).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(placement(recycleBin())).toMatchObject({
      left: '100px',
      width: '300px',
    });
  });

  it('shows windows maximised on a phone, whatever was remembered', async () => {
    remember({ x: 100, y: 100, width: 300, height: 200 });
    resizeBrowser(400, 700);
    await renderApp('/?open=recycle');
    expect(placement(recycleBin())).toEqual({
      left: '0px',
      top: '0px',
      width: '400px',
      height: '652px',
    });
    expect(screen.queryByRole('button', { name: 'Maximize' })).toBeNull();
  });
});
