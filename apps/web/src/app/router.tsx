import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  retainSearchParams,
  type RouterHistory,
} from '@tanstack/react-router';
import { z } from 'zod';
import {
  stringifySearch,
  validateWindowSearch,
} from '../desktop/window-search';
import { DashboardView } from '../features/dashboard/DashboardView';
import { GatewaysView } from '../features/gateways/GatewaysView';
import { PlanterView } from '../features/planters/PlanterView';
import { PlantersView } from '../features/planters/PlantersView';
import { NotFoundView } from '../features/spring/NotFoundView';
import { SpringApp } from '../features/spring/SpringApp';
import { App } from './App';

/**
 * The URL is shared by the whole desktop: the search params say which windows
 * are open, and the path is where the Spring window is. `/` is the desktop
 * itself, which is also Spring's dashboard.
 */
const rootRoute = createRootRoute({
  validateSearch: validateWindowSearch,
  // Moving around inside Spring keeps the other windows open.
  search: { middlewares: [retainSearchParams(['open', 'min'])] },
  beforeLoad: ({ location, search }) => {
    // Any other path is a page in Spring (the reset link from the email,
    // a shared link), so its window has to be open to show it.
    if (location.pathname !== '/' && !search.open?.includes('spring')) {
      throw redirect({
        href:
          location.pathname +
          stringifySearch({
            ...location.search,
            open: [...(search.open ?? []), 'spring'],
          }),
        replace: true,
      });
    }
  },
  component: App,
  notFoundComponent: NotFoundView,
});

/** Spring's own pages, behind its logon. Rendered inside the Spring window. */
const springRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'spring',
  component: SpringApp,
});

const dashboardRoute = createRoute({
  getParentRoute: () => springRoute,
  path: '/',
  component: DashboardView,
});

const plantersRoute = createRoute({
  getParentRoute: () => springRoute,
  path: 'planters',
  component: PlantersView,
});

const planterRoute = createRoute({
  getParentRoute: () => springRoute,
  path: 'planters/$planterId',
  // Each planter starts from scratch (chart range, open dialogs).
  remountDeps: ({ params }) => params.planterId,
  component: PlanterView,
});

const gatewaysRoute = createRoute({
  getParentRoute: () => springRoute,
  path: 'gateways',
  validateSearch: z.object({
    /** Opens the pairing dialog as soon as the page shows. */
    pair: z.boolean().optional().catch(undefined),
  }),
  component: GatewaysView,
});

/**
 * Target of the link in the password-reset email. SpringApp shows it in
 * place of the logon, signed in or not, so it has no component of its own.
 */
const resetPasswordRoute = createRoute({
  getParentRoute: () => springRoute,
  path: 'reset-password',
  validateSearch: z.object({
    token: z.string().optional().catch(undefined),
  }),
});

const routeTree = rootRoute.addChildren([
  springRoute.addChildren([
    dashboardRoute,
    plantersRoute,
    planterRoute,
    gatewaysRoute,
    resetPasswordRoute,
  ]),
]);

/** Pass a memory history in tests; the app uses the browser's. */
export function createAppRouter(history?: RouterHistory) {
  return createRouter({ routeTree, history, stringifySearch });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
