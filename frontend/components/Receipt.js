"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";
import { rupiah } from "@/lib/api";
import { Button } from "./ui";

const CHANNEL_NAMES = {
  mpm: "QRIS",
  bca: "VA BCA",
  bni: "VA BNI",
  bri: "VA BRI",
  mandiri: "VA Mandiri",
  bsi: "VA BSI",
  permata: "VA Permata",
  cimb: "VA CIMB Niaga",
  alfamart: "Alfamart",
  indomaret: "Indomaret",
};

export function paymentLabel(order) {
  if (order.paymentMethod === "cash") return "Tunai";
  const channel = CHANNEL_NAMES[order.payment?.channel];
  return channel ? `${channel} (iPaymu)` : "iPaymu";
}

const Line = () => (
  <div className="my-3 border-t border-dashed border-stone-300" />
);

function Row({ label, value, bold }) {
  return (
    <div
      className={`flex justify-between gap-3 ${bold ? "text-[13px] font-bold" : ""}`}
    >
      <span>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

// tampilan struk kasir (dipakai untuk pratinjau dan cetak)
export default function Receipt({ order }) {
  const fee = order.payment?.fee || 0;
  const date = new Date(order.paidAt || order.createdAt);

  return (
    <div className="mx-auto w-full max-w-[300px] bg-white px-5 py-6 font-mono text-[11px] leading-relaxed text-stone-800">
      <div className="text-center">
        <p className="font-serif text-2xl leading-none text-stone-950">
          Prototype
        </p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-stone-500">
          Coffee &amp; Kitchen
        </p>
        <p className="mt-2 text-[10px] text-stone-500">
          Jl. Sudirman No. 1, Kota Pekanbaru
        </p>
      </div>

      <Line />
      <Row label="No" value={order.orderNumber} />
      <Row
        label="Tanggal"
        value={date.toLocaleString("id-ID", {
          dateStyle: "short",
          timeStyle: "short",
        })}
      />
      <Row label="Kasir" value={order.cashier?.name || "-"} />
      <Line />

      <div className="space-y-1.5">
        {order.items.map((item, i) => (
          <div key={i}>
            <p className="text-stone-950">{item.name}</p>
            <div className="flex justify-between text-stone-500">
              <span>
                {item.quantity} x {rupiah(item.price)}
              </span>
              <span className="text-stone-800">{rupiah(item.subtotal)}</span>
            </div>
          </div>
        ))}
      </div>

      <Line />
      <Row label="Subtotal" value={rupiah(order.total)} />
      {fee > 0 && <Row label="Biaya layanan" value={rupiah(fee)} />}
      <Row
        label="TOTAL"
        value={rupiah(order.payment?.total || order.total)}
        bold
      />
      <Line />
      <Row label="Metode" value={paymentLabel(order)} />
      {order.paymentMethod === "cash" && order.cashReceived > 0 && (
        <>
          <Row label="Tunai" value={rupiah(order.cashReceived)} />
          <Row label="Kembalian" value={rupiah(order.change)} />
        </>
      )}
      <Row
        label="Status"
        value={order.status === "paid" ? "LUNAS" : "BELUM LUNAS"}
      />
      <Line />

      <p className="text-center text-stone-500">
        Terima kasih atas kunjungan Anda
      </p>
      <p className="mt-0.5 text-center text-[10px] text-stone-400">
        Simpan struk ini sebagai bukti pembayaran
      </p>
    </div>
  );
}

// tombol cetak: struk dirender di luar layout (portal) lalu dicetak lewat window.print()
export function PrintReceiptButton({
  order,
  className = "",
  variant = "secondary",
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <>
      <Button
        variant={variant}
        className={className}
        onClick={() => window.print()}
      >
        <Printer size={15} /> Cetak Struk
      </Button>
      {mounted &&
        createPortal(
          <div className="print-area hidden print:block">
            <Receipt order={order} />
          </div>,
          document.body,
        )}
    </>
  );
}
