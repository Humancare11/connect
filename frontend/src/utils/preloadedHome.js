// Home page code, loaded before React starts on the prerendered home page (see main.jsx).
//
// React hydrates a lazy route only when its code is ready. If a context changes before that (the login contexts set
// loading=false in their first effect), React throws the prerendered page away, shows the empty route loading screen and
// builds the page again. With the component already in hand there is nothing to wait for, so the page stays on screen.
let component = null;

// Never rejects: when the code cannot be loaded, the normal lazy route takes over (with its own retry and error screen).
export async function preloadHome(load) {
  try {
    const mod = await load();
    component = mod?.default ?? null;
  } catch {
    component = null;
  }
}

// The Home component once preloadHome() has finished, otherwise null (also while prerendering).
export const getPreloadedHome = () => component;
