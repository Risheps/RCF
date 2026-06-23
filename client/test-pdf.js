import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

try {
  const doc = new jsPDF();
  autoTable(doc, {
    head: [['A', 'B']],
    body: [['1', '2']]
  });
  console.log("Success with named import");
} catch (e) {
  console.log("Failed with named import:", e.message);
}
