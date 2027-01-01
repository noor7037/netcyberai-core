// pdfkit's own browser build (one file, no Node modules): the same class as 'pdfkit'.
declare module 'pdfkit/js/pdfkit.standalone.js' {
  import PDFDocument from 'pdfkit';
  export default PDFDocument;
}
