import LoginForm from "@/components/LoginForm";
import { getCachedOperationalHours } from "@/lib/dal";

export const revalidate = 300;

export default async function LoginPage() {
  const hours = await getCachedOperationalHours();
  const todayCount = hours.length;
  const outletHint =
    todayCount > 0
      ? `Operasional outlet aktif (${todayCount} hari terjadwal).`
      : undefined;

  return <LoginForm outletHint={outletHint} />;
}
