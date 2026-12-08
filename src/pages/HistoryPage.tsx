import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import { Search, Download, Eye, ChevronDown, ChevronUp, Printer } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { toPng } from 'html-to-image';
import api from '../api/axiosConfig';

interface BillRecord {
  _id: string;
  month: string;
  year: number;
  floorData: any[];
  processedBy: string;
  createdAt: string;
}

export default function HistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const [records, setRecords] = useState<BillRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<BillRecord | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const [downloadPending, setDownloadPending] = useState(false);

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        const res = await api.get('/api/bills');
        setRecords(res.data);
        setLoading(false);
      } catch (err) {
        console.error('Fetch Error:', err);
        toast.error('Failed to fetch records');
        setLoading(false);
      }
    };
    fetchRecords();
  }, []);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Rent_Bill_${selectedRecord?.month}_${selectedRecord?.year}`,
  });
  
  const handleDownload = (record: BillRecord, floor: any) => {
    setSelectedRecord({
      ...record,
      floorData: [floor],
    });
  
    setDownloadPending(true);
  };
  
useEffect(() => {
  if (!downloadPending || !selectedRecord) return;

  let cancelled = false;

  const generatePng = async () => {
    try {
      // Wait until React has rendered the selected floor's invoice.
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });

      const invoiceElement = printRef.current;

      if (!invoiceElement) {
        throw new Error('Invoice element not found');
      }

      const dataUrl = await toPng(invoiceElement, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });

      if (cancelled) return;

      const floor = selectedRecord.floorData[0];

      const safeFloorName = floor.floor.replace(/[^a-z0-9]/gi, '_');

      const link = document.createElement('a');

      link.download = `KolaholRents_${safeFloorName}_${selectedRecord.month}_${selectedRecord.year}.png`;
      link.href = dataUrl;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success('Bill downloaded successfully!');
    } catch (error) {
      console.error('PNG Download Error:', error);
      toast.error('Failed to download bill. Please try again.');
    } finally {
      if (!cancelled) {
        setDownloadPending(false);
      }
    }
  };

  generatePng();

  return () => {
    cancelled = true;
  };
}, [downloadPending, selectedRecord]);

    const calculateMonthlyBills = (record: BillRecord) => {
    return record.floorData.reduce((total, floor) => {
      return (
        total +
        (Number(floor.desco) || 0) +
        (Number(floor.titas) || 0) +
        (Number(floor.wasa) || 0) +
        (Number(floor.utility) || 0)
      );
    }, 0);
  };
  const filteredRecords = records.filter(r => 
    r.month.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.year.toString().includes(searchTerm)
  );

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <h1 className="text-3xl font-bold text-gray-900">Billing History</h1>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search month or year..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Bill (Excl. Rent)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Processed By</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Created</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRecords.map((record) => (
                <React.Fragment key={record._id}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      {record.month} {record.year}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-700">
                      {calculateMonthlyBills(record).toLocaleString('en-BD', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })} BDT
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {record.processedBy}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {format(new Date(record.createdAt), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => setExpandedId(expandedId === record._id ? null : record._id)}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                      >
                        {expandedId === record._id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                    </td>
                  </tr>
                  <AnimatePresence>
                    {expandedId === record._id && (
                      <tr>
                        <td colSpan={5} className="px-6 py-4 bg-gray-50">
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-4"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {record.floorData.map((floor: any) => (
                                <div key={floor.floor} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                                  <div className="flex justify-between items-start mb-2">
                                    <h4 className="font-bold text-gray-900">{floor.floor}</h4>
                                  
                                    <div className="flex items-center gap-3">
                                      {/* Download PNG */}
                                      <button
                                        onClick={() => handleDownload(record, floor)}
                                        disabled={downloadPending}
                                        title="Download bill as PNG"
                                        className="text-gray-400 hover:text-green-600 disabled:opacity-50 transition-colors"
                                      >
                                        <Download className="w-4 h-4" />
                                      </button>
                                  
                                      {/* Print Bill */}
                                      <button
                                        onClick={() => {
                                          setSelectedRecord({ ...record, floorData: [floor] });
                                          setTimeout(() => handlePrint(), 100);
                                        }}
                                        title="Print bill"
                                        className="text-gray-400 hover:text-blue-600 transition-colors"
                                      >
                                        <Printer className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                  <div className="space-y-1 text-sm text-gray-600">
                                    <div className="flex justify-between"><span>Rent:</span> <span>{floor.rent}</span></div>
                                    <div className="flex justify-between"><span>DESCO:</span> <span>{floor.desco.toFixed(2)}</span></div>
                                    <div className="flex justify-between"><span>TITAS:</span> <span>{floor.titas.toFixed(2)}</span></div>
                                    <div className="flex justify-between"><span>WASA:</span> <span>{floor.wasa.toFixed(2)}</span></div>
                                    <div className="flex justify-between"><span>Utility:</span> <span>{floor.utility.toFixed(2)}</span></div>
                                    <div className="flex justify-between font-bold text-blue-600 pt-2 border-t border-gray-100 mt-2">
                                      <span>Total:</span> <span>{floor.total.toFixed(2)} BDT</span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Component */}
            <div style={{
                position: 'fixed',
                left: '-10000px',
                top: 0,
                width: '700px',
                backgroundColor: '#ffffff',
                zIndex: -1,
              }}
            >
        <div ref={printRef} className="p-8 max-w-2xl mx-auto">
          {selectedRecord && selectedRecord.floorData[0] && (
            <div className="border-2 border-gray-200 p-8 rounded-lg">
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-gray-900">Kolahol Rent Details</h1>
                <p className="text-gray-500">Monthly Bill Invoice</p>
                <div className="mt-4 inline-block px-4 py-1 bg-blue-50 text-blue-700 rounded-full font-bold">
                  {selectedRecord.month} {selectedRecord.year}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <h3 className="text-xs font-bold text-gray-400 uppercase mb-1">Tenant Details</h3>
                  <p className="text-lg font-bold text-gray-900">{selectedRecord.floorData[0].name}</p>
                  <p className="text-gray-600">{selectedRecord.floorData[0].floor}</p>
                </div>
                <div className="text-right">
                  <h3 className="text-xs font-bold text-gray-400 uppercase mb-1">Invoice Date</h3>
                  <p className="text-gray-900">{format(new Date(selectedRecord.createdAt), 'MMM dd, yyyy')}</p>
                </div>
              </div>

              <table className="w-full mb-8">
                <thead>
                  <tr className="border-b-2 border-gray-100">
                    <th className="text-left py-3 text-gray-600">Description</th>
                    <th className="text-right py-3 text-gray-600">Amount (BDT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  <tr>
                    <td className="py-3">Monthly Rent</td>
                    <td className="text-right py-3">{selectedRecord.floorData[0].rent}</td>
                  </tr>
                  <tr>
                    <td className="py-3">DESCO (Electricity)</td>
                    <td className="text-right py-3">{selectedRecord.floorData[0].desco.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-3">WASA (Water)</td>
                    <td className="text-right py-3">{selectedRecord.floorData[0].wasa.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-3">TITAS (Gas)</td>
                    <td className="text-right py-3">{selectedRecord.floorData[0].titas}</td>
                  </tr>
                  <tr>
                    <td className="py-3">Utility Fee</td>
                    <td className="text-right py-3">{selectedRecord.floorData[0].utility.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-3">Additional (Maid/Sweeper)</td>
                    <td className="text-right py-3">
                      {(selectedRecord.floorData[0].additional.maid + selectedRecord.floorData[0].additional.sweeper).toFixed(2)}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-900">
                    <td className="py-4 font-bold text-xl">Total Amount</td>
                    <td className="py-4 font-bold text-xl text-right text-blue-600">
                      {selectedRecord.floorData[0].total.toFixed(2)} BDT
                    </td>
                  </tr>
                </tfoot>
              </table>

              <div className="mt-12 pt-8 border-t border-gray-100 text-center text-sm text-gray-400">
                {/* <p>Processed by: {selectedRecord.processedBy}</p> */}
                <p>Processed by: Haque</p>
                <p className="mt-1">Thank you!</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
