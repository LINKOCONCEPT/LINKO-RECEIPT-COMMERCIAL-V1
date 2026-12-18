import type { ReceiptRecord } from "./types";
import { money } from "./store";

async function loadShopLogo(logoUrl?: string): Promise<ImageBitmap | null> {
  if (!logoUrl) return null;
  try {
    const res = await fetch(logoUrl, { mode: "cors", cache: "force-cache" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await createImageBitmap(blob);
  } catch {
    return null;
  }
}

async function renderReceiptBlob(
  receipt: ReceiptRecord,
  fallbackSymbol: string,
  businessLogoUrl?: string
): Promise<Blob> {
  const width = 1200;
  const pad = 76;
  const rowGap = 66;
  const itemLines = receipt.lines.reduce(
    (sum, item) => sum + Math.max(1, Math.ceil((item.description || "Item").length / 42)),
    0
  );
  const height = 1720 + itemLines * rowGap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This device cannot prepare the receipt image.");

  const navy = "#14233d", gold = "#927238", muted = "#77808c", line = "#e7e3da", paper = "#ffffff";
  const currencySymbol = receipt.currencySymbol || fallbackSymbol;

  ctx.fillStyle = "#f7f5ef";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = paper;
  ctx.strokeStyle = "#d8c9a8";
  ctx.lineWidth = 3;
  ctx.fillRect(34, 34, width - 68, height - 68);
  ctx.strokeRect(34, 34, width - 68, height - 68);

  let y = 125;

  // === TOP: SHOP LOGO OR INITIAL CIRCLE (never LINKO logo) ===
  const shopLogo = await loadShopLogo(businessLogoUrl);
  if (shopLogo) {
    const logoSize = 116;
    ctx.drawImage(shopLogo, (width - logoSize) / 2, y - 76, logoSize, logoSize);
    shopLogo.close();
    y += 100;
  } else {
    const size = 116;
    const cx = width / 2;
    const cy = y - 76 + size / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = navy;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = gold;
    ctx.stroke();
    const initial = (receipt.businessName || "B").trim().charAt(0).toUpperCase() || "B";
    ctx.fillStyle = "#f5e6c8";
    ctx.font = "800 52px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initial, cx, cy + 2);
    ctx.textBaseline = "alphabetic";
    y += 100;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = navy;
  ctx.font = "800 48px Arial";
  ctx.fillText(receipt.businessName || "Business", width / 2, y, width - 2 * pad);
  y += 58;
  ctx.fillStyle = "#596579";
  ctx.font = "30px Arial";
  ctx.fillText(receipt.businessPhone || "", width / 2, y);

  y += 65;
  ctx.fillStyle = "#fbf8f0";
  ctx.strokeStyle = "#d8c9a8";
  ctx.lineWidth = 2;
  ctx.fillRect(width / 2 - 210, y - 36, 420, 68);
  ctx.strokeRect(width / 2 - 210, y - 36, 420, 68);
  ctx.fillStyle = gold;
  ctx.font = "bold 24px Arial";
  ctx.fillText("O F F I C I A L   R E C E I P T", width / 2, y + 8);

  y += 95;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(width - pad, y);
  ctx.stroke();
  y += 68;

  ctx.textAlign = "left";
  ctx.fillStyle = "#343b46";
  ctx.font = "28px Arial";
  ctx.fillText("Receipt no.", pad, y);
  ctx.font = "bold 29px Arial";
  ctx.fillStyle = navy;
  ctx.fillText(receipt.number, pad + 170, y);
  y += 58;
  ctx.font = "26px Arial";
  ctx.fillStyle = "#596579";
  ctx.fillText(
    new Date(receipt.date).toLocaleString("en-GB", {
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true
    }),
    pad, y
  );
  y += 62;

  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = "#d1d1d1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(width - pad, y);
  ctx.stroke();
  ctx.setLineDash([]);
  y += 58;

  ctx.fillStyle = navy;
  ctx.font = "bold 28px Arial";
  ctx.fillText("Customer", pad, y);
  y += 48;
  ctx.fillStyle = "#4d5663";
  ctx.font = "28px Arial";
  ctx.fillText(receipt.customerName || "Walk-in customer", pad, y, width - 2 * pad);
  y += 45;
  if (receipt.customerPhone) {
    ctx.fillText(receipt.customerPhone, pad, y);
    y += 48;
  } else y += 18;
  if (receipt.customerAddress) {
    ctx.fillText(receipt.customerAddress, pad, y, width - 2 * pad);
    y += 48;
  }

  const tableX = pad, tableW = width - pad * 2;
  const qtyX = tableX + tableW * .60, priceX = tableX + tableW * .78, amountX = tableX + tableW;
  ctx.fillStyle = "#f3f2ee";
  ctx.fillRect(tableX, y - 34, tableW, 62);
  ctx.fillStyle = "#465064";
  ctx.font = "bold 24px Arial";
  ctx.textAlign = "left";
  ctx.fillText("Description", tableX + 10, y + 6);
  ctx.textAlign = "right";
  ctx.fillText("Qty", qtyX, y + 6);
  ctx.fillText("Price", priceX, y + 6);
  ctx.fillText("Amount", amountX - 8, y + 6);
  y += 82;

  ctx.font = "25px Arial";
  ctx.fillStyle = "#343b46";
  for (const item of receipt.lines) {
    const words = (item.description || "Item").split(/\s+/);
    const rows: string[] = [];
    let current = "";
    for (const word of words) {
      const test = current ? current + " " + word : word;
      if (ctx.measureText(test).width > 500 && current) {
        rows.push(current);
        current = word;
      } else current = test;
    }
    if (current) rows.push(current);
    rows.forEach((row, index) => {
      ctx.textAlign = "left";
      ctx.fillText(row, tableX + 10, y + index * 34);
    });
    ctx.textAlign = "right";
    ctx.fillText(String(item.quantity), qtyX, y);
    ctx.fillText(money(item.unitPrice, currencySymbol), priceX, y);
    ctx.fillText(money(item.quantity * item.unitPrice, currencySymbol), amountX - 8, y);
    y += Math.max(54, rows.length * 34 + 18);
    ctx.strokeStyle = "#e8e8e8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, y - 10);
    ctx.lineTo(amountX, y - 10);
    ctx.stroke();
  }

  y += 42;
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tableX, y);
  ctx.lineTo(amountX, y);
  ctx.stroke();
  y += 55;

  const status =
    receipt.paymentStatus ||
    (receipt.amountPaid >= receipt.total ? "PAID" : receipt.amountPaid > 0 ? "PARTIAL" : "UNPAID");
  const tax = Number((receipt as any).tax || 0);
  const subtotal = receipt.total - tax + (receipt.discount || 0);

  const totals: [string, string, boolean][] = [
    ["Subtotal", money(subtotal, currencySymbol), false],
    ["Discount", money(receipt.discount || 0, currencySymbol), false],
    ...(tax > 0 ? ([["VAT", money(tax, currencySymbol), false]] as [string, string, boolean][]) : []),
    ["Total", money(receipt.total, currencySymbol), true],
    [
      receipt.amountPaid > 0
        ? `Amount paid${receipt.payments?.[0]?.method ? ` via ${receipt.payments[0].method}` : ""}`
        : `Payment method: ${receipt.paymentMethod || "Unpaid"}`,
      money(receipt.amountPaid, currencySymbol),
      false
    ],
    ["Balance due", money(Math.max(0, receipt.total - receipt.amountPaid), currencySymbol), false],
    ["Payment status", status, false]
  ];

  for (const [label, value, strong] of totals) {
    ctx.textAlign = "left";
    ctx.fillStyle = strong ? navy : muted;
    ctx.font = strong ? "bold 34px Arial" : "29px Arial";
    ctx.fillText(label, tableX, y);
    ctx.textAlign = "right";
    ctx.fillStyle = strong ? gold : navy;
    ctx.font = strong ? "bold 36px Arial" : "bold 29px Arial";
    ctx.fillText(value, amountX, y);
    y += strong ? 76 : 62;
  }

  if (receipt.dueDate) {
    ctx.textAlign = "left";
    ctx.fillStyle = muted;
    ctx.font = "27px Arial";
    ctx.fillText("Balance due date", tableX, y);
    ctx.textAlign = "right";
    ctx.fillStyle = navy;
    ctx.fillText(
      new Date(receipt.dueDate + "T00:00:00").toLocaleDateString("en-GB", {
        day: "2-digit", month: "2-digit", year: "numeric"
      }),
      amountX, y
    );
    y += 62;
  }

  // === BOTTOM: THANKS + SMALL LINKO BRANDING ===
  y += 42;
  ctx.textAlign = "center";
  ctx.fillStyle = gold;
  ctx.font = "bold 34px Arial";
  ctx.fillText("Thank you for your patronage.", width / 2, y);
  y += 44;
  ctx.fillStyle = "#9ca3af";
  ctx.font = "20px Arial";
  ctx.fillText("Powered by LINKO — LINKOCONCEPT LTD", width / 2, y);

  const dataUrl = canvas.toDataURL("image/png");
  const base64 = dataUrl.split(",")[1];
  if (!base64) throw new Error("The receipt image could not be exported.");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "image/png" });
}

export async function shareReceiptImage(
  receipt: ReceiptRecord,
  fallbackSymbol: string,
  businessLogoUrl?: string
): Promise<string> {
  const blob = await renderReceiptBlob(receipt, fallbackSymbol, businessLogoUrl);
  const filename = `${receipt.number}.png`;
  const status =
    receipt.paymentStatus ||
    (receipt.amountPaid >= receipt.total ? "PAID" : receipt.amountPaid > 0 ? "PARTIAL" : "UNPAID");
  const symbol = receipt.currencySymbol || fallbackSymbol;
  const caption = `${receipt.businessName}\nOfficial receipt ${receipt.number}\nTotal: ${money(receipt.total, symbol)} · ${status}\nThank you for your patronage.`;
  const file =
    typeof File !== "undefined"
      ? new File([blob], filename, { type: "image/png", lastModified: Date.now() })
      : null;

  if (
    file &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({ files: [file], title: `Receipt ${receipt.number}`, text: caption });
    return "The share sheet has closed. If you selected WhatsApp, check that the receipt image is attached before sending.";
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  return navigator.onLine
    ? "Receipt image downloaded. Open WhatsApp and attach the downloaded receipt image to send it. Text-only sharing was not used."
    : "Receipt image saved on this device. When internet returns, attach the saved image in WhatsApp to send it. Text-only sharing was not used.";
}