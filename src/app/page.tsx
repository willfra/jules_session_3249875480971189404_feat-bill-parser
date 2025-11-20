"use client";

import { useState } from 'react';
import { BillData } from '@/lib/parser';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [data, setData] = useState<BillData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    setData(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/parse-bill', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Falha ao processar a fatura.');
      }

      const result = await res.json();
      setData(result);
    } catch (err) {
      console.error(err);
      setError('Erro ao ler a fatura. Certifique-se de que é um PDF digital válido da COPEL.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 p-8 text-gray-800">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8 text-center text-blue-800">Leitor de Faturas de Energia</h1>

        {/* Upload Section */}
        <div className="bg-white p-8 rounded-lg shadow-md mb-8">
          <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-12 hover:border-blue-500 transition-colors">
            <input 
              type="file" 
              accept="application/pdf"
              onChange={handleFileChange}
              className="mb-4 text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            <p className="text-sm text-gray-500">Faça upload da fatura em PDF (Digital)</p>
            
            <button
              onClick={handleUpload}
              disabled={!file || loading}
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
            >
              {loading ? 'Processando...' : 'Ler Fatura'}
            </button>
          </div>
          {error && <p className="mt-4 text-red-500 text-center">{error}</p>}
        </div>

        {/* Results Section */}
        {data && (
          <div className="space-y-6">
            
            {/* Header Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card label="Mês/Ano" value={data.monthYear} />
              <Card label="Vencimento" value={data.dueDate} />
              <Card label="Total a Pagar" value={`R$ ${data.totalAmount.toFixed(2).replace('.', ',')}`} highlight />
              <Card label="Unidade Consumidora" value={data.consumerUnit} />
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
               <Card label="Consumo Total" value={`${data.totalConsumedKwh.toLocaleString('pt-BR')} kWh`} />
               <Card label="Energia Compensada" value={`${data.totalCompensatedKwh.toLocaleString('pt-BR')} kWh`} />
               <Card label="Bandeiras" value={data.flags.length > 0 ? 'Ativas' : 'Nenhuma'} sub={data.flags.join(', ')} />
            </div>

            {/* Items Table */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-700">Itens da Fatura</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-600">
                  <thead className="text-xs text-gray-700 uppercase bg-gray-100">
                    <tr>
                      <th className="px-6 py-3">Descrição</th>
                      <th className="px-6 py-3 text-right">Unid.</th>
                      <th className="px-6 py-3 text-right">Quant.</th>
                      <th className="px-6 py-3 text-right">Preço com Imposto (R$)</th>
                      <th className="px-6 py-3 text-right">Preço sem Imposto (R$)</th>
                      <th className="px-6 py-3 text-right">Valor (R$)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item, index) => (
                      <tr key={index} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-900">{item.description}</td>
                        <td className="px-6 py-4 text-right">{item.unit}</td>
                        <td className="px-6 py-4 text-right">{item.quantity.toLocaleString('pt-BR')}</td>
                        <td className="px-6 py-4 text-right">{item.priceWithTax.toLocaleString('pt-BR', { minimumFractionDigits: 6 })}</td>
                        <td className="px-6 py-4 text-right">
                          {item.priceWithoutTax 
                            ? item.priceWithoutTax.toLocaleString('pt-BR', { minimumFractionDigits: 6 }) 
                            : '-'}
                        </td>
                        <td className="px-6 py-4 text-right">{item.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </div>
    </main>
  );
}

function Card({ label, value, highlight = false, sub = '' }: { label: string, value: string, highlight?: boolean, sub?: string }) {
  return (
    <div className={`bg-white p-6 rounded-lg shadow-md ${highlight ? 'border-l-4 border-green-500' : ''}`}>
      <p className="text-sm text-gray-500 uppercase font-semibold">{label}</p>
      <p className={`text-2xl font-bold mt-2 ${highlight ? 'text-green-600' : 'text-gray-800'}`}>{value}</p>
      {sub && <p className="text-xs text-red-500 mt-1">{sub}</p>}
    </div>
  );
}
