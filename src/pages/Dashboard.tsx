import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calculator, Save, Download, Plus, Minus, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axiosConfig';
import { motion } from 'motion/react';

interface Tenant {
  _id: string;
  floor: string;
  name: string;
  people: number;
  rent: number;
}

export default function Dashboard() {
  const { user, loading: authLoading, getToken } = useAuth();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [month, setMonth] = useState(new Date().toLocaleString('default', { month: 'long' }));
  const [year, setYear] = useState(new Date().getFullYear());
  
  // DESCO Inputs
  const [descoBills, setDescoBills] = useState<Record<string, number>>({
    '1st Floor': 0,
    '2nd Floor': 0,
    '3rd Floor': 0,
    '4th Floor': 0,
    '5th Floor': 0,
  });
  const [fifthFloorMeter, setFifthFloorMeter] = useState({
    totalKwh: 0,
    previousReading: 0,
    currentReading: 0,
  });

  // Additional Bills
  const [additionalBills, setAdditionalBills] = useState<Record<string, { maid: number; sweeper: number }>>({
    '1st Floor': { maid: 0, sweeper: 0 },
    '2nd Floor': { maid: 150, sweeper: 0 },
    '3rd Floor': { maid: 0, sweeper: 0 },
    '4th Floor': { maid: 0, sweeper: 0 },
    '5th Floor': { maid: 150, sweeper: 100 },
  });

  const [wasaTotal, setWasaTotal] = useState(0);

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await api.get('/api/tenants');

        // Ensure tenants is always an array
        if (Array.isArray(res.data)) {
          setTenants(res.data);
        } else if (Array.isArray(res.data.tenants)) {
          setTenants(res.data.tenants);
        } else {
          console.error('Unexpected tenants response:', res.data);
          setTenants([]);
        }
      } catch (err) {
        console.error('Fetch Error:', err);
        toast.error('Failed to fetch tenants');
      }
    };
    fetchTenants();
  }, []);

  const calculateBills = () => {
    // 5th Floor DESCO
    const costPerUnit = fifthFloorMeter.totalKwh > 0 ? descoBills['5th Floor'] / fifthFloorMeter.totalKwh : 0;
    const actualUnitsUsed = fifthFloorMeter.currentReading - fifthFloorMeter.previousReading;
    const actual5thFloorBill = actualUnitsUsed * costPerUnit;

    // Utility
    const utilityTotal = descoBills['5th Floor'] - actual5thFloorBill;
    const utilityPerFloor = utilityTotal / 5;

    // WASA
    //const totalPeople = tenants.reduce((acc, t) => acc + t.people, 0);
    const totalPeople = Array.isArray(tenants) ? 
    tenants.reduce((acc, t) => acc + t.people, 0) : 0;
    const perHeadWasa = totalPeople > 0 ? wasaTotal / totalPeople : 0;

    const floorData = tenants.map(tenant => {
      const floorDesco = tenant.floor === '5th Floor' ? actual5thFloorBill : descoBills[tenant.floor];
      const floorWasa = perHeadWasa * tenant.people;
      const floorTitas = 1080;
      const floorAdditional = (additionalBills[tenant.floor]?.maid || 0) + (additionalBills[tenant.floor]?.sweeper || 0);
      
      return {
        floor: tenant.floor,
        name: tenant.name,
        rent: tenant.rent,
        desco: floorDesco,
        titas: floorTitas,
        wasa: floorWasa,
        additional: additionalBills[tenant.floor] || { maid: 0, sweeper: 0 },
        utility: utilityPerFloor,
        total: tenant.rent + floorDesco + floorTitas + floorWasa + floorAdditional + utilityPerFloor
      };
    });

    return {
      month,
      year,
      floorData,
      fifthFloorMeter: { ...fifthFloorMeter, billAmount: descoBills['5th Floor'] },
      processedBy: user?.email,
      createdAt: new Date().toISOString()
    };
  };
 
const handleSave = async () => {
  if (!user) {
    toast.error('Please login to save records');
    return;
  }

  try {
    const token = await getToken();

    if (!token) {
      toast.error('Authentication token is missing. Please log in again.');
      return;
    }

    const data = calculateBills();

    const response = await api.post('/api/bills', data, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.data?._id) {
      console.error('Unexpected save response:', response.data);
      toast.error('The server did not confirm that the record was saved.');
      return;
    }

    toast.success('Monthly record saved successfully');

    // Refresh the page's bill history after saving.
  } catch (err) {
  console.error('Save Error:', err);

  if (err instanceof Error) {
    console.error('Error message:', err.message);
  }

    toast.error('Failed to save record');
  }
};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Calculation Dashboard</h1>
          <p className="text-gray-500 mt-1">Generate and store monthly rent records.</p>
        </div>
        <div className="flex gap-3">
          <select 
            value={month} 
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          >
            {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <input 
            type="number" 
            value={year} 
            onChange={(e) => setYear(parseInt(e.target.value))}
            className="w-24 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Inputs Column */}
        <div className="lg:col-span-1 space-y-6">
          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <Calculator className="w-5 h-5 mr-2 text-blue-600" />
              DESCO Bills (BDT)
            </h3>
            <div className="space-y-4">
              {Object.keys(descoBills).map(floor => (
                <div key={floor}>
                  <label className="block text-xs font-medium text-gray-500 uppercase">{floor}</label>
                  <input
                    type="number"
                    value={descoBills[floor]}
                    onChange={(e) => setDescoBills({ ...descoBills, [floor]: parseFloat(e.target.value) || 0 })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <Calculator className="w-5 h-5 mr-2 text-blue-600" />
              5th Floor Meter
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase">Total KWH (from bill)</label>
                <input
                  type="number"
                  value={fifthFloorMeter.totalKwh}
                  onChange={(e) => setFifthFloorMeter({ ...fifthFloorMeter, totalKwh: parseFloat(e.target.value) || 0 })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase">Prev Reading</label>
                  <input
                    type="number"
                    value={fifthFloorMeter.previousReading}
                    onChange={(e) => setFifthFloorMeter({ ...fifthFloorMeter, previousReading: parseFloat(e.target.value) || 0 })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase">Curr Reading</label>
                  <input
                    type="number"
                    value={fifthFloorMeter.currentReading}
                    onChange={(e) => setFifthFloorMeter({ ...fifthFloorMeter, currentReading: parseFloat(e.target.value) || 0 })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <Calculator className="w-5 h-5 mr-2 text-blue-600" />
              WASA Total Bill
            </h3>
            <input
              type="number"
              value={wasaTotal}
              onChange={(e) => setWasaTotal(parseFloat(e.target.value) || 0)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              placeholder="Enter total WASA bill"
            />
          </section>
          {/* <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <Calculator className="w-5 h-5 mr-2 text-blue-600" />
              TITAS Bill Per Floor
            </h3>
            <input
              type="number"
              value={1080}
              onChange={(e) => setWasaTotal(parseFloat(e.target.value) || 0)}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              placeholder="1080 x 5 = 5400 BDT"
            />
          </section> */}
        </div>

        {/* Results Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-900">Calculated Breakdown</h3>
              <button
                onClick={handleSave}
                disabled={!user}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 transition-colors"
              >
                <Save className="w-4 h-4 mr-2" />
                Save Record
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Floor</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rent</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DESCO</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TITAS</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">WASA</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Utility</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {calculateBills().floorData.map((floor) => (
                    <tr key={floor.floor}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{floor.floor}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{floor.rent}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{floor.desco.toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{floor.titas.toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{floor.wasa.toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{floor.utility.toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600">{floor.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Additional Bills Section */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Additional Fees (Maid/Sweeper)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.keys(additionalBills).map(floor => (
                <div key={floor} className="p-4 border border-gray-100 rounded-lg bg-gray-50">
                  <span className="text-sm font-bold text-gray-700 block mb-2">{floor}</span>
                  <div className="flex gap-4">
                    <div>
                      <label className="text-[10px] text-gray-500 uppercase">Maid</label>
                      <input
                        type="number"
                        value={additionalBills[floor].maid}
                        onChange={(e) => setAdditionalBills({
                          ...additionalBills,
                          [floor]: { ...additionalBills[floor], maid: parseFloat(e.target.value) || 0 }
                        })}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-gray-500 uppercase">Sweeper</label>
                      <input
                        type="number"
                        value={additionalBills[floor].sweeper}
                        onChange={(e) => setAdditionalBills({
                          ...additionalBills,
                          [floor]: { ...additionalBills[floor], sweeper: parseFloat(e.target.value) || 0 }
                        })}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
