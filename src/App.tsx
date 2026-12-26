import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute } from "./components";
import { AppErrorProvider, AuthProvider } from "./context";
import {
  AskAiPage,
  DashboardPage,
  DataSourcesPage,
  DatasetsPage,
  ForgotPasswordPage,
  HistoryPage,
  InsightsPage,
  LoginPage,
  OrganizationSettingsPage,
  ProfilePage,
  RegisterPage,
  UploadDataPage,
} from "./pages";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/ask-ai" element={<AskAiPage />} />
        <Route path="/data-sources" element={<DataSourcesPage />} />
        <Route path="/upload" element={<UploadDataPage />} />
        <Route path="/datasets" element={<DatasetsPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/organizations" element={<OrganizationSettingsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppErrorProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </AppErrorProvider>
    </BrowserRouter>
  );
}

export default App;
