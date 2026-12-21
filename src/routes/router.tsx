import { createBrowserRouter, Navigate, Outlet, type RouteObject } from "react-router";
import { admins, managers, staffManagers } from "@/features/auth/current-user";
import { RequireAccess } from "@/features/auth/RequireAccess";
import { RequireAuth } from "@/features/auth/RequireAuth";
import { RequireGlificAdmin } from "@/features/auth/RequireGlificAdmin";
import { NotFoundPage } from "./NotFoundPage";
import { RootLayout } from "./RootLayout";
import { RouteErrorBoundary } from "./RouteErrorBoundary";

export function createRoutes(): RouteObject[] {
  return [
    // Every page is lazy so the first load is only the shell; each route fetches its own chunk.
    {
      path: "login",
      lazy: async () => ({
        Component: (await import("@/features/auth/LoginPage")).LoginPage,
      }),
      errorElement: <RouteErrorBoundary />,
    },
    {
      path: "register",
      lazy: async () => ({
        Component: (await import("@/features/auth/RegisterPage")).RegisterPage,
      }),
      errorElement: <RouteErrorBoundary />,
    },
    {
      path: "forgot-password",
      lazy: async () => ({
        Component: (await import("@/features/auth/ForgotPasswordPage")).ForgotPasswordPage,
      }),
      errorElement: <RouteErrorBoundary />,
    },
    {
      path: "trial",
      lazy: async () => ({
        Component: (await import("@/features/auth/TrialSignUpPage")).TrialSignUpPage,
      }),
      errorElement: <RouteErrorBoundary />,
    },
    // The current app's sign-in addresses, still in old emails and bookmarks once this app takes over.
    { path: "registration", element: <Navigate to="/register" replace /> },
    { path: "confirmotp", element: <Navigate to="/register" replace /> },
    {
      path: "resetpassword-phone",
      element: <Navigate to="/forgot-password" replace />,
    },
    {
      path: "resetpassword-confirmotp",
      element: <Navigate to="/forgot-password" replace />,
    },
    { path: "trial-registration", element: <Navigate to="/trial" replace /> },
    { path: "logout/*", element: <Navigate to="/logout" replace /> },
    {
      path: "logout",
      lazy: async () => ({
        Component: (await import("@/features/auth/LogoutPage")).LogoutPage,
      }),
    },
    {
      element: (
        <RequireAuth>
          <RootLayout />
        </RequireAuth>
      ),
      errorElement: <RouteErrorBoundary />,
      children: [
        {
          errorElement: <RouteErrorBoundary />,
          children: [
            {
              index: true,
              lazy: async () => ({
                Component: (await import("@/features/home")).HomePage,
              }),
            },
            {
              path: "contacts",
              lazy: async () => ({
                Component: (await import("@/features/contacts")).ContactsPage,
              }),
            },
            {
              path: "assistants",
              element: (
                <RequireAccess allow={managers}>
                  <Outlet />
                </RequireAccess>
              ),
              children: [
                {
                  index: true,
                  lazy: async () => ({ Component: (await import("@/features/assistants/list")).AssistantsPage }),
                },
                {
                  path: ":assistantId",
                  lazy: async () => ({ Component: (await import("@/features/assistants/assistant")).AssistantPage }),
                },
              ],
            },
            {
              path: "library",
              element: (
                <RequireAccess allow={managers}>
                  <Outlet />
                </RequireAccess>
              ),
              children: [
                {
                  lazy: async () => ({
                    Component: (await import("@/features/library")).LibraryLayout,
                  }),
                  children: [
                    {
                      index: true,
                      lazy: async () => ({
                        Component: (await import("@/features/library")).LibraryIndex,
                      }),
                    },
                    {
                      path: "*",
                      lazy: async () => ({
                        Component: (await import("@/features/library")).ComingSoonPage,
                      }),
                    },
                  ],
                },
              ],
            },
            {
              path: "settings",
              // Managers see only the Staff tab, as in the current app; every other tab is for admins.
              element: (
                <RequireAccess allow={staffManagers}>
                  <Outlet />
                </RequireAccess>
              ),
              children: [
                {
                  lazy: async () => ({
                    Component: (await import("@/features/settings")).SettingsLayout,
                  }),
                  children: [
                    {
                      index: true,
                      lazy: async () => ({
                        Component: (await import("@/features/settings")).SettingsIndex,
                      }),
                    },
                    {
                      path: "organization",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/settings")).OrganizationSettingsPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "staff",
                      lazy: async () => ({
                        Component: (await import("@/features/staff")).StaffPage,
                      }),
                    },
                    {
                      path: "flows",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/organization-flows")).OrganizationFlowsPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "bigquery",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/providers")).BigQueryPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "google_sheets",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/providers")).GoogleSheetsPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "google_slides",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/providers")).GoogleSlidesPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "google_cloud_storage",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/providers")).GoogleCloudStoragePage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "exotel",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/providers")).ExotelPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "maytapi",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/providers")).MaytapiPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "gupshup",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/gupshup")).GupshupPage,
                          }),
                        },
                      ],
                    },
                    {
                      path: "web-channel",
                      element: (
                        <RequireAccess allow={admins}>
                          <Outlet />
                        </RequireAccess>
                      ),
                      children: [
                        {
                          index: true,
                          lazy: async () => ({
                            Component: (await import("@/features/web-channel")).WebChannelPage,
                          }),
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              path: "design-system",
              element: (
                <RequireGlificAdmin>
                  <Outlet />
                </RequireGlificAdmin>
              ),
              children: [
                {
                  index: true,
                  lazy: async () => ({
                    Component: (await import("@/features/design-system")).DesignSystemPage,
                  }),
                },
              ],
            },
            { path: "*", element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ];
}

export const createRouter = () => createBrowserRouter(createRoutes());
