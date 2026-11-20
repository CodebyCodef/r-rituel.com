"use server";

import { revalidatePath } from "next/cache";
import { cancelBooking } from "@/lib/booking";
import { resolveBookingDeps } from "@/lib/server/resolve";

/**
 * Cancel from the customer's manage link.
 *
 * The token is the capability: it comes from a hidden field, never the URL, so a
 * shared screenshot of the page cannot cancel anything.
 */
export async function cancelAppointment(
  _previous: string | null,
  formData: FormData,
): Promise<string | null> {
  const id = String(formData.get("id") ?? "");
  const token = String(formData.get("token") ?? "");
  if (!id || !token) return "Bağlantı eksik. E-postanızdaki bağlantıyı kullanın.";

  try {
    const result = await cancelBooking(resolveBookingDeps(), { id, token });

    if (!result.ok) {
      switch (result.error.code) {
        case "already_cancelled":
          return "Bu randevu zaten iptal edilmiş.";
        case "upstream_error":
          return "Takvime ulaşılamadı, randevu iptal edilmedi. Biraz sonra tekrar deneyin.";
        default:
          return "Bu bağlantı geçerli değil.";
      }
    }

    revalidatePath(`/booking/${id}`);
    return null;
  } catch {
    return "İptal şu anda tamamlanamadı. Biraz sonra tekrar deneyin.";
  }
}
