import { useState } from "react";
import { CareerCard } from "@/components/CareerUi";
import { AppButton } from "@/components/Buttons";
import { AppText } from "@/components/Typography";
import { networkMetrics } from "@/lib/network";
import { usePreferences } from "@/providers/PreferencesProvider";
export function ConnectionMetrics() {
  const [value, setValue] = useState(networkMetrics);
  const { language } = usePreferences();
  const ar = language === "ar";
  return (
    <CareerCard
      title={
        ar
          ? "أداء الاتصال في هذه الجلسة"
          : "Connection performance this session"
      }
    >
      <AppText>
        {ar ? "الطلبات" : "Requests"}: {value.requests} ·{" "}
        {ar ? "محاولات غير ناجحة" : "Unsuccessful attempts"}: {value.failures}
      </AppText>
      <AppText>
        {ar ? "الزمن الوسيط" : "Median"}: {value.medianMs} ms · P95:{" "}
        {value.p95Ms} ms
      </AppText>
      <AppText variant="caption">
        {ar
          ? "قياسات آخر 100 محاولة، بما فيها إعادة المحاولة. لا تتضمن نصوص الرسائل أو مفاتيح أو روابط."
          : "Last 100 attempts, including retries. No message content, keys or URLs are recorded."}
      </AppText>
      <AppButton
        variant="outline"
        label={ar ? "تحديث القياسات" : "Refresh measurements"}
        onPress={() => setValue(networkMetrics())}
      />
    </CareerCard>
  );
}
