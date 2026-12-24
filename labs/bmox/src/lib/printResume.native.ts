import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
export async function printResume(html: string) {
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync())
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: ".pdf" });
  else await Print.printAsync({ uri });
}
