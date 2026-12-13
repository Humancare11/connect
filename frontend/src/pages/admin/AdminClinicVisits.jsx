import BookingsListPage from "./appointments/BookingsListPage";

// White label clinic visit requests: the patient does not choose the clinic. The admin picks one (then the doctor) on
// the assign page, which Assign opens.
export default function AdminClinicVisits() {
  return <BookingsListPage variant="in-clinic" visitType="in-clinic" />;
}
