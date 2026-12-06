import {
  fireEvent,
  render,
  screen,
  type RenderResult,
} from '@testing-library/react';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import type { GatewayDto, PlanterDto, UserDto } from '@org/shared';
import { Providers } from '../app/Providers';
import { createAppRouter } from '../app/router';
import { mockApi, type MockHandler } from './mock-api';

/** Shared fixtures and helpers for the desktop and Spring window tests. */

export const USER: UserDto = { id: 'u1', email: 'gardener@example.com' };

export const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000).toISOString();

export const planter = (over: Partial<PlanterDto> = {}): PlanterDto => ({
  id: 'p1',
  gatewayId: 'g1',
  gatewayName: 'Balcony',
  name: 'Basil box',
  sensorKey: 'basil',
  createdAt: minutesAgo(10_000),
  latest: {
    soilHumidity: { value: 22, time: minutesAgo(2) },
    airTemperature: { value: 21.4, time: minutesAgo(2) },
    airHumidity: { value: 45, time: minutesAgo(2) },
  },
  ...over,
});

export const gateway = (over: Partial<GatewayDto> = {}): GatewayDto => ({
  id: 'g1',
  name: 'Balcony',
  lastSeenAt: minutesAgo(1),
  createdAt: minutesAgo(10_000),
  planterCount: 1,
  ...over,
});

const unauthorized = {
  status: 401,
  body: { statusCode: 401, message: 'Unauthorized' },
};

/** Answers `/auth/me` and `/auth/logout` for you; everything else comes from `routes`. */
export function startApi(
  routes: MockHandler = () => undefined,
  signedIn = true,
) {
  return mockApi((request) => {
    if (request.method === 'GET' && request.path === '/auth/me') {
      return signedIn ? { body: USER } : unauthorized;
    }
    if (request.method === 'POST' && request.path === '/auth/logout') {
      return { status: 204 };
    }
    return routes(request);
  });
}

/** Both lists empty: a signed-in user with nothing paired yet. */
export const emptyLists: MockHandler = ({ method, path }) =>
  method === 'GET' && (path === '/planters' || path === '/gateways')
    ? { body: [] }
    : undefined;

/**
 * Renders the whole desktop at `path`. The router is returned so tests can
 * check the URL and go back and forward.
 */
export async function renderApp(
  path = '/',
): Promise<RenderResult & { router: ReturnType<typeof createAppRouter> }> {
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: [path] }),
  );
  // Resolve the first URL before rendering, as the browser build does while
  // the page loads, so tests start on a settled desktop.
  await router.load();
  const result = render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { ...result, router };
}

/** The current URL, path and search, e.g. `/planters?open=spring`. */
export const currentUrl = (router: ReturnType<typeof createAppRouter>) =>
  router.state.location.href;

/** Double-clicks the Spring icon and waits for the window to show its content. */
export async function openSpring() {
  fireEvent.doubleClick(screen.getByText('Spring'));
  return screen.findByRole('dialog', { name: /Spring/ });
}

export const type = (label: RegExp | string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { selector: 'input' }), {
    target: { value },
  });
