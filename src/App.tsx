import { AppErrorProvider } from "./context";
import { DashboardPage } from "./pages";

export function App() {
  return (
    <AppErrorProvider>
      <DashboardPage />
    </AppErrorProvider>
  );
}

export default App;
