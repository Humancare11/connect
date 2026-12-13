import BookingsListPage from "./appointments/BookingsListPage";

// Video appointments and category consultations in one list (see appointments/BookingsListPage.jsx). White label house calls and clinic visits are on their own pages.
export default function AdminAppointments() {
  return <BookingsListPage variant="video" visitType="video" />;
}
