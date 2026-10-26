import { render } from '@testing-library/react-native';
import { ExpoRoot } from 'expo-router';
import { store as routerStore } from 'expo-router/build/global-state/router-store';
// Imported from the build path on purpose: the package entry also installs
// Expo Router's own module mocks, which would replace the ones in jest.setup.ts.
import { getMockContext } from 'expo-router/build/testing-library/mock-config';

/**
 * Mounts the real route tree (src/app) at `initialUrl`.
 *
 * Expo Router's own `renderRouter` renders synchronously and switches Jest to
 * fake timers, which conflicts with @testing-library/react-native 14's async
 * `render`/`fireEvent` ("overlapping act() calls"). This awaits the render and
 * keeps real timers.
 */
export const renderApp = async (initialUrl = '/') => {
  process.env.EXPO_ROUTER_IMPORT_MODE = 'sync';
  const context = getMockContext('./src/app');
  const result = await render(<ExpoRoot context={context} location={initialUrl} />);
  return Object.assign(result, {
    getPathname: (): string => routerStore.getRouteInfo().pathname,
  });
};
