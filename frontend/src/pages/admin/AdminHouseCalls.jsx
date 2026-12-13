import BookingsListPage from "./appointments/BookingsListPage";

// White label house call requests: the partner's customer gave an address; the admin assigns a doctor.
export default function AdminHouseCalls() {
  return <BookingsListPage variant="house-call" visitType="house-call" />;
}
