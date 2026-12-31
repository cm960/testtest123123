import type { RouteObject } from "react-router";
import App from "./App";
import Admin from "./pages/Admin";
import Dev from "./pages/Dev";
import Home from "./pages/Home";
import Landing from "./pages/Landing";
import Play from "./pages/Play";
import JournalPage from "./pages/JournalPage";

// Every page of the app is listed here, and only here. main.tsx builds the router from this
// array and exposes it as window.__baze.routes so the BAZE preview can list the pages.
// App (src/App.tsx) is the shell around every page; it renders the current page in <Outlet />.
// A page only the owner opens carries handle: { owner: true }: the preview's page list groups it
// apart from the visitor pages. The owner layer is in src/owner/ (src/owner/OWNER.md).
export const routes: RouteObject[] = [
  {
    element: <App />,
    children: [
      { path: "/admin", element: <Admin />, handle: { owner: true } },
      { path: "/dev", element: <Dev />, handle: { owner: true } },
      { index: true, element: <Landing /> },
      { path: "/jobs", element: <Home /> },
      { path: "/play/:id", element: <Play /> },
      { path: "/journal/:id", element: <JournalPage /> },
      { path: "*", element: <Home /> },
    ],
  },
];
