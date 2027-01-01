// The provider tree shared by the browser entry (main.jsx) and the prerender entry
// (entry-server.jsx), so the server renders exactly what the client hydrates.
import { AuthProvider } from "./context/AuthContext";
import { DoctorAuthProvider } from "./context/DoctorAuthContext";
import { AdminProvider } from "./context/AdminContext";
import { PricingProvider } from "./context/PricingContext";
import { CurrencyProvider } from "./context/CurrencyContext";
import { EmployeeAdminProvider } from "./context/EmployeeAdminContext";
import { PartnerProvider } from "./context/PartnerContext";
import { ToastProvider } from "./components/ui/Toast";
import { ConfirmProvider } from "./components/ui/ConfirmDialog";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2, // Retry failed requests twice
      refetchOnWindowFocus: false, // Don't refetch when user returns to tab
      staleTime: 1000 * 60 * 5, // 5 minutes default staleTime
    },
  },
});

export default function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <DoctorAuthProvider>
              <AdminProvider>
                <EmployeeAdminProvider>
                  <PartnerProvider>
                    <CurrencyProvider>
                      <PricingProvider>{children}</PricingProvider>
                    </CurrencyProvider>
                  </PartnerProvider>
                </EmployeeAdminProvider>
              </AdminProvider>
            </DoctorAuthProvider>
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
