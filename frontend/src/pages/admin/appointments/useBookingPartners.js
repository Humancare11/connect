import { useEffect, useState } from "react";
import { getBookingPartners } from "./bookingApi";

// The white label companies for the Partner dropdown, loaded once. A failure leaves the list empty: the dropdown still
// offers All and Direct, and the list itself is unaffected.
export default function useBookingPartners() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    let alive = true;
    getBookingPartners()
      .then((res) => alive && setItems(Array.isArray(res.data?.items) ? res.data.items : []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return items;
}
