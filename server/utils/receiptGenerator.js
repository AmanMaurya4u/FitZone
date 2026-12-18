import PDFDocument from 'pdfkit';

export const streamPaymentReceiptPDF = (res, { payment, user, plan, membership }) => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="FitZone-Receipt-${payment.receiptNumber}.pdf"`
  );

  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 110).fill('#0A0A0A');
  doc
    .fillColor('#C6FF00')
    .fontSize(28)
    .font('Helvetica-Bold')
    .text('FITZONE', 50, 35);
  doc
    .fillColor('#FFFFFF')
    .fontSize(10)
    .font('Helvetica')
    .text('STRENGTH • CONDITIONING • PERFORMANCE', 50, 68);

  doc
    .fillColor('#FFFFFF')
    .fontSize(16)
    .font('Helvetica-Bold')
    .text('PAYMENT RECEIPT', 350, 40, { align: 'right', width: 195 });
  doc
    .fillColor('#C6FF00')
    .fontSize(10)
    .font('Helvetica')
    .text(`Receipt #: ${payment.receiptNumber}`, 350, 64, {
      align: 'right',
      width: 195,
    });

  // Body
  doc.fillColor('#111111');
  let y = 140;

  doc.fontSize(12).font('Helvetica-Bold').text('Billed To', 50, y);
  doc.fontSize(12).font('Helvetica-Bold').text('Transaction Details', 320, y);

  y += 20;
  doc.fontSize(10).font('Helvetica').fillColor('#333333');
  doc.text(`Name: ${user.fullName}`, 50, y);
  doc.text(`Email: ${user.email}`, 50, y + 16);
  doc.text(`Mobile: ${user.mobile}`, 50, y + 32);

  const paidDate = payment.paidAt
    ? new Date(payment.paidAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date(payment.createdAt).toLocaleDateString('en-IN');

  doc.text(`Payment ID: ${payment.razorpayPaymentId || 'N/A'}`, 320, y);
  doc.text(`Order ID: ${payment.razorpayOrderId}`, 320, y + 16);
  doc.text(`Date: ${paidDate}`, 320, y + 32);
  doc.text(`Status: ${payment.status.toUpperCase()}`, 320, y + 48);

  y += 85;
  doc
    .moveTo(50, y)
    .lineTo(545, y)
    .strokeColor('#E5E5E5')
    .lineWidth(1)
    .stroke();

  // Table Header
  y += 18;
  doc.rect(50, y, 495, 28).fill('#0A0A0A');
  doc
    .fillColor('#C6FF00')
    .fontSize(10)
    .font('Helvetica-Bold')
    .text('MEMBERSHIP PLAN', 62, y + 9)
    .text('DURATION', 280, y + 9)
    .text('AMOUNT (INR)', 430, y + 9, { width: 100, align: 'right' });

  // Table Row
  y += 28;
  doc.rect(50, y, 495, 36).fill('#F8F8F8');
  doc
    .fillColor('#111111')
    .fontSize(10)
    .font('Helvetica-Bold')
    .text(plan?.name || 'FitZone Membership', 62, y + 12)
    .font('Helvetica')
    .text(`${plan?.durationMonths || '-'} Month(s)`, 280, y + 12)
    .font('Helvetica-Bold')
    .text(`INR ${payment.amount.toLocaleString('en-IN')}.00`, 430, y + 12, {
      width: 100,
      align: 'right',
    });

  // Membership Validity
  if (membership) {
    y += 58;
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#111111').text('Membership Validity', 50, y);
    y += 18;
    doc.fontSize(10).font('Helvetica').fillColor('#333333');
    doc.text(
      `Start Date: ${new Date(membership.startDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })}`,
      50,
      y
    );
    doc.text(
      `Expiry Date: ${new Date(membership.expiryDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })}`,
      250,
      y
    );
  }

  // Total Box
  y += 55;
  doc.rect(330, y, 215, 42).fill('#0A0A0A');
  doc
    .fillColor('#FFFFFF')
    .fontSize(11)
    .font('Helvetica-Bold')
    .text('TOTAL PAID', 345, y + 14);
  doc
    .fillColor('#C6FF00')
    .fontSize(13)
    .font('Helvetica-Bold')
    .text(`INR ${payment.amount.toLocaleString('en-IN')}.00`, 425, y + 13, {
      width: 105,
      align: 'right',
    });

  // Footer
  doc
    .fillColor('#666666')
    .fontSize(9)
    .font('Helvetica')
    .text(
      'This is a computer-generated receipt from FitZone Fitness Club. Thank you for training with us!',
      50,
      740,
      { align: 'center', width: 495 }
    );

  doc.end();
};
