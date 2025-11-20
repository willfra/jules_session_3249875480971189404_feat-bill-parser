import { extractDataFromText } from './src/lib/parser';

// Updated Mock with more columns to simulate "Tarifa unit."
// Structure: Item | Unit | Qty | PriceWithTax | Value | PIS | ICMS | PriceWithoutTax
const mockPdfText = `
Nome: MAURICIO MARCONSSIN DOS SANTOS
UNIDADE CONSUMIDORA
55665136

REF: MÊS / ANO   VENCIMENTO   TOTAL A PAGAR
10/2025          10/11/2025   R$162,94

Itens de fatura                    Unid.  Quant.  Preço unit (R$)  Valor (R$)  PIS  ICMS  Tarifa Unit
ENERGIA ELET CONSUMO               kWh    428     0,375117         160,55      12,03 30,50 0,275750
ENERGIA ELET USO SISTEMA           kWh    428     0,498785         213,48      15,99 40,56 0,366670
ENERGIA INJ. OUC MPT TE 04/2025    kWh    -318    0,275723         -87,68      0,00  0,00  0,275750
TOTAL                                                              162,94
`;

console.log("Starting test...");
const result = extractDataFromText(mockPdfText);

console.log("Result Items:", JSON.stringify(result.items, null, 2));

let passed = true;
if (result.items[0].priceWithoutTax !== 0.275750) { 
    console.error("Fail: PriceWithoutTax for Item 1. Got:", result.items[0].priceWithoutTax); 
    passed = false; 
}
if (result.items[1].priceWithoutTax !== 0.366670) { 
    console.error("Fail: PriceWithoutTax for Item 2. Got:", result.items[1].priceWithoutTax); 
    passed = false; 
}

if (passed) console.log("Test Passed!");
else console.log("Test Failed.");
