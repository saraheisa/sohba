import { createGate } from "@/lib/admin/gate";

/**
 * «السجل»: the second secret page, with who posted and reported. Its own password
 * (SIJILL_PASSWORD), which must differ from the lantern's, so the lantern alone
 * never opens it.
 */
export const sijill = createGate({
  cookie: "sohba_sijill",
  password: () => {
    const value = process.env.SIJILL_PASSWORD ?? "";
    return value && value !== process.env.NOTIFY_ADMIN_PASSWORD ? value : "";
  },
  salt: "sohba-sijill-v1",
  hours: 2,
});
