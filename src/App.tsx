import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute } from "./components";
import { AppErrorProvider, AuthProvider } from "./context";
import {
  DashboardPage,
  ForgotPasswordPage,
  LoginPage,
  OrganizationSettingsPage,
  ProfilePage,
  RegisterPage,
} from "./pages";

export function App() {
  return (
    <BrowserRouter>
      <AppErrorProvider>
        <AuthProvider>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/organizations" element={<OrganizationSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </AppErrorProvider>
    </BrowserRouter>
  );
}

export default App;
