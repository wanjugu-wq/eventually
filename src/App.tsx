import { BrowserRouter, Route, Routes } from "react-router-dom";
import { DefaultProviders } from "./components/providers/default.tsx";
import AuthCallback from "./pages/auth/Callback.tsx";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import DashboardLayout from "./pages/dashboard/layout.tsx";
import DashboardPage from "./pages/dashboard/page.tsx";
import NewEventPage from "./pages/dashboard/new/page.tsx";
import EventDashboardPage from "./pages/dashboard/events/page.tsx";
import GuestEventPage from "./pages/event/page.tsx";
import BusinessSettingsPage from "./pages/dashboard/business/page.tsx";
import AdminPage from "./pages/dashboard/admin/page.tsx";
import JoinTeamPage from "./pages/join/page.tsx";
import ClientViewPage from "./pages/client/page.tsx";
import LiveScreenPage from "./pages/live/page.tsx";

export default function App() {
  return (
    <DefaultProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/e/:slug" element={<GuestEventPage />} />
          <Route path="/join/:code" element={<JoinTeamPage />} />
          <Route path="/client/:code" element={<ClientViewPage />} />
          <Route path="/live/:eventId" element={<LiveScreenPage />} />
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="new" element={<NewEventPage />} />
            <Route path="business" element={<BusinessSettingsPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="events/:eventId" element={<EventDashboardPage />} />
          </Route>
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </DefaultProviders>
  );
}