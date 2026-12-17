import { format } from 'date-fns';
import { Transaction, ExpenseSplit, Settlement } from '@/types';

import { formatKES } from '@/lib/currency';
// CSV Export Functions
export function exportTransactionsToCSV(transactions: Transaction[], fileName: string = 'transactions.csv') {
  const headers = ['Date', 'Type', 'Category', 'Description', 'Amount (KES)', 'Payment Method', 'Shared'];
  
  const rows = transactions.map(t => [
    format(new Date(t.date), 'yyyy-MM-dd'),
    t.type,
    t.category,
    t.description,
    t.amount.toFixed(2),
    t.paymentMethod,
    t.isShared ? 'Yes' : 'No'
  ]);

  downloadCSV(headers, rows, fileName);
}

export function exportExpenseSplitsToCSV(splits: ExpenseSplit[], fileName: string = 'expense-splits.csv') {
  const headers = ['Transaction ID', 'Total Amount (KES)', 'Split Method', 'Participant', 'Amount Owed', 'Amount Paid', 'Status', 'Date'];
  
  const rows: string[][] = [];
  splits.forEach(split => {
    split.participants.forEach(p => {
      rows.push([
        split.transaction_id,
        split.total_amount.toFixed(2),
        split.split_method,
        p.participant_name,
        p.amount_owed.toFixed(2),
        p.amount_paid.toFixed(2),
        p.is_settled ? 'Settled' : 'Outstanding',
        format(new Date(split.created_at), 'yyyy-MM-dd')
      ]);
    });
  });

  downloadCSV(headers, rows, fileName);
}

export function exportSettlementsToCSV(settlements: Settlement[], fileName: string = 'settlements.csv') {
  const headers = ['Date', 'Payer', 'Payee', 'Amount (KES)', 'Payment Method', 'Notes'];
  
  const rows = settlements.map(s => [
    format(new Date(s.settlement_date), 'yyyy-MM-dd'),
    s.payer_name,
    s.payee_name,
    s.amount.toFixed(2),
    s.payment_method || 'N/A',
    s.notes || ''
  ]);

  downloadCSV(headers, rows, fileName);
}

function downloadCSV(headers: string[], rows: string[][], fileName: string) {
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// PDF Export Functions
async function createPdfDocument() {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  return { doc: new jsPDF(), autoTable };
}

export async function exportTransactionsToPDF(transactions: Transaction[], fileName: string = 'transactions.pdf') {
  const { doc, autoTable } = await createPdfDocument();
  
  // Title
  doc.setFontSize(18);
  doc.text('Transaction Report', 14, 20);
  
  // Date range
  doc.setFontSize(10);
  doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy HH:mm')}`, 14, 28);
  
  // Summary statistics
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const netBalance = totalIncome - totalExpenses;
  
  doc.text(`Total Income: ${formatKES(totalIncome)}`, 14, 36);
  doc.text(`Total Expenses: ${formatKES(totalExpenses)}`, 14, 42);
  doc.text(`Net Balance: ${formatKES(netBalance)}`, 14, 48);

  // Table
  const tableData = transactions.map(t => [
    format(new Date(t.date), 'MMM d, yyyy'),
    t.type,
    t.category,
    t.description,
    formatKES(t.amount),
    t.paymentMethod,
    t.isShared ? 'Shared' : 'Personal'
  ]);

  autoTable(doc, {
    head: [['Date', 'Type', 'Category', 'Description', 'Amount', 'Payment', 'Status']],
    body: tableData,
    startY: 55,
    theme: 'grid',
    headStyles: { fillColor: [59, 130, 246] },
    styles: { fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 18 },
      2: { cellWidth: 25 },
      3: { cellWidth: 45 },
      4: { cellWidth: 25 },
      5: { cellWidth: 22 },
      6: { cellWidth: 20 }
    }
  });

  doc.save(fileName);
}

export async function exportExpenseSplitsToPDF(splits: ExpenseSplit[], fileName: string = 'expense-splits.pdf') {
  const { doc, autoTable } = await createPdfDocument();
  
  // Title
  doc.setFontSize(18);
  doc.text('Expense Splits Report', 14, 20);
  
  // Date
  doc.setFontSize(10);
  doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy HH:mm')}`, 14, 28);
  
  // Calculate totals
  const totalAmount = splits.reduce((sum, s) => sum + s.total_amount, 0);
  const totalOwed = splits.reduce((sum, split) => {
    return sum + split.participants.reduce((pSum, p) => pSum + (p.amount_owed - p.amount_paid), 0);
  }, 0);
  
  doc.text(`Total Split Amount: ${formatKES(totalAmount)}`, 14, 36);
  doc.text(`Total Outstanding: ${formatKES(totalOwed)}`, 14, 42);

  // Table
  const tableData: string[][] = [];
  splits.forEach(split => {
    split.participants.forEach((p, index) => {
      tableData.push([
        index === 0 ? format(new Date(split.created_at), 'MMM d, yyyy') : '',
        index === 0 ? formatKES(split.total_amount) : '',
        index === 0 ? split.split_method : '',
        p.participant_name,
        formatKES(p.amount_owed),
        formatKES(p.amount_paid),
        p.is_settled ? 'Settled' : 'Outstanding'
      ]);
    });
  });

  autoTable(doc, {
    head: [['Date', 'Total', 'Method', 'Participant', 'Owed', 'Paid', 'Status']],
    body: tableData,
    startY: 50,
    theme: 'grid',
    headStyles: { fillColor: [59, 130, 246] },
    styles: { fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 25 },
      2: { cellWidth: 22 },
      3: { cellWidth: 35 },
      4: { cellWidth: 25 },
      5: { cellWidth: 25 },
      6: { cellWidth: 30 }
    }
  });

  doc.save(fileName);
}

export async function exportSettlementsToPDF(settlements: Settlement[], fileName: string = 'settlements.pdf') {
  const { doc, autoTable } = await createPdfDocument();
  
  // Title
  doc.setFontSize(18);
  doc.text('Payment History Report', 14, 20);
  
  // Date
  doc.setFontSize(10);
  doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy HH:mm')}`, 14, 28);
  
  // Total settled
  const totalSettled = settlements.reduce((sum, s) => sum + s.amount, 0);
  doc.text(`Total Payments Received: ${formatKES(totalSettled)}`, 14, 36);

  // Table
  const tableData = settlements.map(s => [
    format(new Date(s.settlement_date), 'MMM d, yyyy'),
    s.payer_name,
    s.payee_name,
    formatKES(s.amount),
    s.payment_method || 'N/A',
    s.notes || ''
  ]);

  autoTable(doc, {
    head: [['Date', 'From', 'To', 'Amount', 'Method', 'Notes']],
    body: tableData,
    startY: 44,
    theme: 'grid',
    headStyles: { fillColor: [59, 130, 246] },
    styles: { fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 30 },
      2: { cellWidth: 30 },
      3: { cellWidth: 28 },
      4: { cellWidth: 25 },
      5: { cellWidth: 'auto' }
    }
  });

  doc.save(fileName);
}

// Export summary report with all data
export async function exportFullReportToPDF(
  transactions: Transaction[],
  splits: ExpenseSplit[],
  settlements: Settlement[],
  fileName: string = 'financial-report.pdf'
) {
  const { doc, autoTable } = await createPdfDocument();
  
  // Title page
  doc.setFontSize(22);
  doc.text('Complete Financial Report', 14, 30);
  doc.setFontSize(12);
  doc.text(`Generated: ${format(new Date(), 'MMM d, yyyy HH:mm')}`, 14, 40);
  
  // Summary
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const totalOwed = splits.reduce((sum, split) => {
    return sum + split.participants.reduce((pSum, p) => pSum + (p.amount_owed - p.amount_paid), 0);
  }, 0);
  const totalSettled = settlements.reduce((sum, s) => sum + s.amount, 0);
  
  doc.setFontSize(14);
  doc.text('Financial Summary', 14, 55);
  doc.setFontSize(11);
  doc.text(`Total Income: ${formatKES(totalIncome)}`, 20, 65);
  doc.text(`Total Expenses: ${formatKES(totalExpenses)}`, 20, 72);
  doc.text(`Net Balance: ${formatKES((totalIncome - totalExpenses))}`, 20, 79);
  doc.text(`Outstanding Balances: ${formatKES(totalOwed)}`, 20, 86);
  doc.text(`Total Settlements: ${formatKES(totalSettled)}`, 20, 93);
  
  // Recent Transactions
  doc.addPage();
  doc.setFontSize(16);
  doc.text('Recent Transactions', 14, 20);
  
  const recentTransactions = transactions.slice(0, 20).map(t => [
    format(new Date(t.date), 'MMM d'),
    t.type,
    t.category,
    t.description.length > 30 ? t.description.substring(0, 27) + '...' : t.description,
    t.amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  ]);

  autoTable(doc, {
    head: [['Date', 'Type', 'Category', 'Description', 'Amount (KES)']],
    body: recentTransactions,
    startY: 28,
    theme: 'striped',
    headStyles: { fillColor: [59, 130, 246] },
    styles: { fontSize: 9 }
  });

  doc.save(fileName);
}
