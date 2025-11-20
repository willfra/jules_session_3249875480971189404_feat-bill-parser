import PDFParser from 'pdf2json';

// Helper types
export interface BillItem {
  description: string;
  unit: string;
  quantity: number;
  priceWithTax: number;
  totalValue: number;
  priceWithoutTax?: number; // New field
}

export interface BillData {
  monthYear: string;
  dueDate: string;
  totalAmount: number;
  consumerUnit: string;
  items: BillItem[];
  totalConsumedKwh: number;
  totalCompensatedKwh: number;
  flags: string[];
  valuesWithTax: number;
  valuesWithoutTax: number;
}

export function extractDataFromText(text: string): BillData {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const fullText = lines.join('\n');
  
  // 1. Metadata
  const monthYearMatch = fullText.match(/(\d{2}\/\d{4})/);
  
  let dueDate = 'N/A';
  const explicitDueDate = fullText.match(/VENCIMENTO[\s\S]{0,50}(\d{2}\/\d{2}\/\d{4})/i);
  if (explicitDueDate) {
      dueDate = explicitDueDate[1];
  } else {
      const allDates = fullText.matchAll(/(\d{2}\/\d{2}\/\d{4})/g);
      for (const m of allDates) {
          dueDate = m[1];
      }
  }

  const totalAmountMatch = fullText.match(/TOTAL\s+A\s+PAGAR[\s\S]{0,50}R\$\s*([\d.,]+)/i) || fullText.match(/R\$\s*([\d.,]+)/);
  
  let consumerUnit = 'N/A';
  const cuIndex = lines.findIndex(l => l.includes('UNIDADE CONSUMIDORA'));
  if (cuIndex !== -1) {
      const sameLineMatch = lines[cuIndex].match(/(\d{8,})/);
      if (sameLineMatch) consumerUnit = sameLineMatch[1];
      else if (cuIndex + 1 < lines.length) {
          const nextLineMatch = lines[cuIndex + 1].match(/(\d{8,})/);
          if (nextLineMatch) consumerUnit = nextLineMatch[1];
      }
  }

  // 2. Items
  const items: BillItem[] = [];
  let parsingItems = false;
  
  for (const line of lines) {
     const cleanLine = line.replace(/\s+/g, ' ');
     
     if (cleanLine.includes('Itens de fatura') || cleanLine.includes('ENERGIA ELET CONSUMO')) {
         parsingItems = true;
         if (cleanLine.includes('Itens de fatura')) continue;
     }
     
     if (parsingItems) {
         if (cleanLine.startsWith('TOTAL')) {
             parsingItems = false;
             break;
         }
         
         // Regex for item with optional trailing columns
         // Structure: Desc | Unit | Qty | PriceWithTax | Value | ... | PriceWithoutTax (Last)
         const anchorMatch = cleanLine.match(/^(.*)\s+(kWh|UN)\s+(.*)$/i);
         if (anchorMatch) {
             const description = anchorMatch[1].trim();
             const unit = anchorMatch[2];
             const remainder = anchorMatch[3].trim();
             const parts = remainder.split(/\s+/);
             
             if (parts.length >= 3) {
                 const parseBrNum = (s: string) => parseFloat(s.replace(/\./g, '').replace(',', '.'));
                 
                 const quantity = parseBrNum(parts[0]);
                 const priceWithTax = parseBrNum(parts[1]);
                 const totalValue = parseBrNum(parts[2]);
                 
                 let priceWithoutTax = 0;
                 // If there are more columns (e.g., PIS, ICMS, Tarifa Unit), assume last one is Tarifa Unit
                 // Example parts: [Qty, PriceWithTax, Value, PIS, ICMS, PriceWithoutTax]
                 // Length would be 6.
                 if (parts.length >= 6) {
                     priceWithoutTax = parseBrNum(parts[parts.length - 1]);
                 }
                 
                 items.push({ 
                     description, 
                     unit, 
                     quantity, 
                     priceWithTax, 
                     totalValue,
                     priceWithoutTax: priceWithoutTax > 0 ? priceWithoutTax : undefined
                 });
             }
         }
     }
  }

  // 3. Aggregates
  let totalConsumedKwh = 0;
  let totalCompensatedKwh = 0;
  const flags: string[] = [];

  items.forEach(item => {
    if (item.description.includes('ENERGIA ELET CONSUMO')) {
        if (item.quantity > 0) totalConsumedKwh += item.quantity;
    }
    if (item.description.includes('INJ.') || item.quantity < 0) {
       totalCompensatedKwh += Math.abs(item.quantity);
    }
    if (item.description.match(/BANDEIRA|B\.VERMELHA|B\.AMARELA/i)) {
      if (!flags.includes(item.description)) flags.push(item.description);
    }
  });

  const totalAmount = totalAmountMatch ? parseFloat(totalAmountMatch[1].replace(/\./g, '').replace(',', '.')) : 0.0;

  return {
    monthYear: monthYearMatch ? monthYearMatch[1] : 'N/A',
    dueDate,
    totalAmount,
    consumerUnit,
    items,
    totalConsumedKwh,
    totalCompensatedKwh,
    flags,
    valuesWithTax: totalAmount,
    valuesWithoutTax: 0
  };
}

export async function parseBillText(buffer: Buffer): Promise<BillData> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null, 1);
    
    pdfParser.on("pdfParser_dataError", (errData: any) => reject(errData.parserError));
    
    pdfParser.on("pdfParser_dataReady", (pdfData: any) => {
      const rawText = pdfParser.getRawTextContent();
      resolve(extractDataFromText(rawText));
    });

    pdfParser.parseBuffer(buffer);
  });
}
