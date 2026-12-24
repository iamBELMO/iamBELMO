import { useEffect, useState } from "react";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";
import { CareerCard, CareerPage } from "@/components/CareerUi";
import { AppText } from "@/components/Typography";
import { Notice } from "@/components/Experience";
import { supabase } from "@/lib/supabase";
import { errorMessage } from "@/lib/production";
import { type Portfolio } from "@/lib/workspace";
import { AppButton } from "@/components/Buttons";
import { portfolioShareId } from "@/lib/portfolioLink";

export default function PublicPortfolio() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const shareId = portfolioShareId(id);
  // Recover old /portfolio fallback URLs without issuing an invalid RPC.
  if (id === undefined || id === '') return <Redirect href="/" />;
  if (!shareId) return (
    <CareerPage title="BMOX · Portfolio / الملف المهني">
      <Notice message="Invalid profile link. Ask the owner for a new sharing link. / رابط الملف غير صالح. اطلب رابط مشاركة جديدًا من صاحبه." />
      <AppButton label="Back to start / العودة للبداية" onPress={() => router.replace('/')} />
    </CareerPage>
  );
  return <PortfolioContent key={shareId} shareId={shareId} />;
}

function PortfolioContent({ shareId }: { shareId: string }) {
  const [data, setData] = useState<Portfolio | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setData(null);
    setError(null);
    async function load() {
      try {
        const { data, error } = await supabase.rpc("read_public_portfolio", { p_share_id: shareId });
        if (!active) return;
        if (error) setError(errorMessage(error));
        else if (data?.snapshot) setData(data.snapshot);
      } catch (caught) {
        if (active) setError(errorMessage(caught));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [shareId]);
  return (
    <CareerPage title="BMOX · Portfolio / الملف المهني">
      {loading ? <AppText>Loading… / جارٍ التحميل</AppText> : null}
      {error ? <Notice message={error} /> : null}
      {!loading && !data && !error ? (
        <AppText>This profile is not published. / هذا الملف غير منشور.</AppText>
      ) : null}
      {data ? (
        <CareerCard title={typeof data.name === "string" ? data.name : ""}>
          <AppText variant="h3">
            {typeof data.headline === "string" ? data.headline : ""}
          </AppText>
          <AppText>{typeof data.bio === "string" ? data.bio : ""}</AppText>
          <AppText>
            {typeof data.education === "string" ? data.education : ""}
          </AppText>
          <AppText>
            {Array.isArray(data.skills)
              ? data.skills.filter((x) => typeof x === "string").join(" · ")
              : ""}
          </AppText>
          {Array.isArray(data.entries)
            ? data.entries.map((x, i) =>
                x && typeof x.title === "string" ? (
                  <View key={i}>
                    <AppText variant="bodyStrong">{x.title}</AppText>
                    <AppText>
                      {typeof x.organization === "string" ? x.organization : ""}
                    </AppText>
                    <AppText>
                      {typeof x.description === "string" ? x.description : ""}
                    </AppText>
                  </View>
                ) : null,
              )
            : null}
          <AppText variant="caption">
            Information provided by the profile owner. / معلومات أضافها صاحب
            الملف.
          </AppText>
        </CareerCard>
      ) : null}
    </CareerPage>
  );
}
