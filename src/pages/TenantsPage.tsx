import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Edit2, Save, X, Phone, Users, Calendar, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';
import { format, differenceInYears } from 'date-fns';
import api from '../api/axiosConfig';

interface Tenant {
  _id: string;
  floor: string;
  name: string;
  people: number;
  phone: string;
  rent: number;
  moveInDate: string;
  lastEditedBy?: string;
  lastEditedAt?: string;
}

export default function TenantsPage() {
  const { user, loading: authLoading, getToken } = useAuth();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Tenant>>({});
  const [loading, setLoading] = useState(true);

  const fetchTenants = async () => {
    try {
      const res = await api.get('/api/tenants');
      setTenants(res.data);
      setLoading(false);
    } catch (err) {
      console.error('Fetch Error:', err);
      toast.error('Failed to fetch tenants');
      setLoading(false);
    }
  };

  const seedTenants = async () => {
    if (!user) return;
    try {
      const token = await getToken();
      await axios.post('/api/tenants/seed', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Tenants seeded');
      fetchTenants();
    } catch (err) {
      console.error('Seed Error:', err);
      toast.error('Failed to seed tenants');
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleEdit = (tenant: Tenant) => {
    setEditingId(tenant._id);
    setEditForm(tenant);
  };

  const handleSave = async (id: string) => {
    if (!user) return;
    try {
      const token = await getToken();
      await axios.put(`/api/tenants/${id}`, {
        ...editForm,
        lastEditedBy: user.email,
        lastEditedAt: new Date().toISOString()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEditingId(null);
      toast.success('Tenant updated successfully');
      fetchTenants();
    } catch (err) {
      console.error('Update Error:', err);
      toast.error('Failed to update tenant');
    }
  };

  const isRentIncreaseDue = (moveInDate: string) => {
    return differenceInYears(new Date(), new Date(moveInDate)) >= 2;
  };

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Tenant Management</h1>
        {user && tenants.length === 0 && (
          <button
            onClick={seedTenants}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Seed Initial Data
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tenants.map((tenant) => (
          <motion.div
            key={tenant._id}
            layout
            className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{tenant.floor}</h2>
                  {isRentIncreaseDue(tenant.moveInDate) && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800 mt-1">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      Rent Increase Due
                    </span>
                  )}
                </div>
                {user && (
                  <button
                    onClick={() => editingId === tenant._id ? handleSave(tenant._id) : handleEdit(tenant)}
                    className={`p-2 rounded-full transition-colors ${
                      editingId === tenant._id ? 'bg-green-100 text-green-600 hover:bg-green-200' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                    }`}
                  >
                    {editingId === tenant._id ? <Save className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
                  </button>
                )}
              </div>

              {editingId === tenant._id ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase">Name</label>
                    <input
                      type="text"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase">People</label>
                      <input
                        type="number"
                        value={editForm.people || 0}
                        onChange={(e) => setEditForm({ ...editForm, people: parseInt(e.target.value) })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 uppercase">Rent (BDT)</label>
                      <input
                        type="number"
                        value={editForm.rent || 0}
                        onChange={(e) => setEditForm({ ...editForm, rent: parseInt(e.target.value) })}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 uppercase">Phone</label>
                    <input
                      type="text"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                  </div>
                  <button
                    onClick={() => setEditingId(null)}
                    className="w-full text-center text-sm text-gray-500 hover:text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center text-gray-700">
                    <span className="font-semibold text-lg">{tenant.name}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="w-4 h-4 mr-2" />
                    {tenant.people} People
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Phone className="w-4 h-4 mr-2" />
                    {tenant.phone}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-2" />
                    Moved in: {format(new Date(tenant.moveInDate), 'MMM dd, yyyy')}
                  </div>
                  <div className="pt-4 border-t border-gray-100 mt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-500 uppercase">Monthly Rent</span>
                      <span className="text-xl font-bold text-blue-600">
                        {tenant.rent > 0 ? `${tenant.rent} BDT` : 'N/A'}
                      </span>
                    </div>
                  </div>
                  {tenant.lastEditedBy && (
                    <div className="mt-4 text-[10px] text-gray-400 italic">
                      Last edited by {tenant.lastEditedBy} on {format(new Date(tenant.lastEditedAt!), 'MMM dd, HH:mm')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
