import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import AppRouter from "./routes/AppRouter";
import { StatusNotificationProvider } from "./components/StatusNotification";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StatusNotificationProvider>
          <AppRouter />
        </StatusNotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;