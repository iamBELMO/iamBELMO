export async function printResume(html: string) {
  const frame = document.createElement("iframe");
  frame.title = "BMOX resume";
  frame.style.cssText =
    "position:fixed;width:1px;height:1px;left:-10000px;border:0";
  document.body.appendChild(frame);
  await new Promise<void>((resolve, reject) => {
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        setTimeout(() => frame.remove(), 60000);
        resolve();
      } catch (error) {
        frame.remove();
        reject(error);
      }
    };
    frame.srcdoc = html;
  });
}
