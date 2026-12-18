import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { buildDonationReceiptPdf } from "@/lib/donation-pdf";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ trxId: string }> }
) {
  const { trxId } = await context.params;
  const cleaned = decodeURIComponent(trxId).trim();

  if (!cleaned) {
    return NextResponse.json({ error: "Invalid transaction ID" }, { status: 400 });
  }

  try {
    const donation = await prisma.donation.findFirst({
      where: {
        OR: [{ gatewayTrxId: cleaned }, { receiptNo: cleaned }],
      },
      select: {
        receiptNo: true,
        gatewayTrxId: true,
        donorName: true,
        donorPhone: true,
        fundType: true,
        channel: true,
        amountBdt: true,
        smsReceiptSent: true,
        verificationHash: true,
        status: true,
        createdAt: true,
      },
    });

    if (!donation || donation.status !== "AUTO_VERIFIED" || !donation.gatewayTrxId) {
      return NextResponse.json(
        { error: "Verified donation receipt not found" },
        { status: 404 }
      );
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      request.nextUrl.origin;

    const dateLabelEn = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(donation.createdAt);

    const pdfBuffer = buildDonationReceiptPdf({
      receiptNo: donation.receiptNo,
      gatewayTrxId: donation.gatewayTrxId,
      donorName: donation.donorName,
      donorPhone: donation.donorPhone,
      fundType: donation.fundType,
      channel: donation.channel,
      amountBdt: donation.amountBdt,
      smsReceiptSent: donation.smsReceiptSent,
      verificationHash: donation.verificationHash,
      verifyUrl: `${baseUrl}/donation/verify/${donation.verificationHash}`,
      dateLabelEn,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="receipt-${donation.receiptNo}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Donation receipt PDF error:", error);
    return NextResponse.json(
      { error: "Unable to generate donation receipt PDF" },
      { status: 503 }
    );
  }
}
