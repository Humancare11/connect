import BookingsListPage from "./appointments/BookingsListPage";

// Video appointments and category consultations in one list (see appointments/BookingsListPage.jsx). White label bookings are handled from White Label Cases.
export default function AdminAppointments() {
  return <BookingsListPage visitType="video" />;
}
