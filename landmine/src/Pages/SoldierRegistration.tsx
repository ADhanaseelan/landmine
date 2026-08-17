import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdPersonAdd, MdCheckCircle, MdLocationOn, MdDashboard } from 'react-icons/md';
import LiveTrackingModal from '../components/LiveTrackingModal';
import { soldiersApi } from '../services/api';

interface FormData {
  // Personal Information
  name: string;
  id: string;
  rank: string;
  email: string;
  phone: string;
  
  // Unit Information
  unit: string;
  deploymentZone: string;
  trainingLevel: string;
  
  // Sensor Information
  sensorId: string;
  deviceModel: string;
  serialNumber: string;
  calibrationDate: string;
  initialPressure: string;
  
  // Location
  latitude: string;
  longitude: string;
  
  // Health & Safety
  bloodType: string;
  medicalStatus: string;
  
  // Emergency Contact
  emergencyName: string;
  emergencyPhone: string;
}

const SoldierRegistration: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    name: '',
    id: '',
    rank: '',
    email: '',
    phone: '',
    unit: '',
    deploymentZone: '',
    trainingLevel: '',
    sensorId: '',
    deviceModel: '',
    serialNumber: '',
    calibrationDate: '',
    initialPressure: '',
    latitude: '',
    longitude: '',
    bloodType: '',
    medicalStatus: '',
    emergencyName: '',
    emergencyPhone: '',
  });

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage]     = useState('');
  const [submitting, setSubmitting]         = useState(false);
  const [isLiveTrackingOpen, setIsLiveTrackingOpen] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(''); // clear error when user edits
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setErrorMessage('');
      setSuccessMessage('');
      const res = await soldiersApi.create(formData as Record<string, string>);
      setSuccessMessage(res.message || 'Soldier registered successfully!');
      setTimeout(() => {
        handleReset();
        setSuccessMessage('');
      }, 5000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed — please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      name: '',
      id: '',
      rank: '',
      email: '',
      phone: '',
      unit: '',
      deploymentZone: '',
      trainingLevel: '',
      sensorId: '',
      deviceModel: '',
      serialNumber: '',
      calibrationDate: '',
      initialPressure: '',
      latitude: '',
      longitude: '',
      bloodType: '',
      medicalStatus: '',
      emergencyName: '',
      emergencyPhone: '',
    });
  };

  return (
    <div className="w-full h-full p-5 md:p-8 bg-gray-100">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 m-0 mb-2 flex items-center gap-2">
            <MdPersonAdd className="text-blue-600" />
            Soldier Registration
          </h1>
          <p className="text-gray-600 m-0">Complete registration for new soldiers in the landmine detection system</p>
        </div>
        <button
          onClick={() => setIsLiveTrackingOpen(true)}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 rounded-lg text-white font-bold flex items-center gap-2 transition-all shadow-md"
        >
          <MdLocationOn /> Live Map
        </button>
      </div>
      
      {successMessage && (
        <div className="mb-6 p-4 bg-green-100 border-l-4 border-green-500 rounded flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MdCheckCircle className="text-green-600 text-2xl flex-shrink-0" />
            <span className="text-green-800 font-semibold">{successMessage}</span>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded transition-colors"
          >
            <MdDashboard /> View in Dashboard
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded">
          <p className="text-red-700 font-semibold mb-1">⚠️ {errorMessage.split('\n')[0]}</p>
          {errorMessage.includes('\n') && (
            <ul className="mt-2 space-y-1">
              {errorMessage.split('\n').slice(1).join('').split(' • ').map((detail, i) => (
                <li key={i} className="text-red-600 text-sm flex items-start gap-2">
                  <span className="mt-0.5 flex-shrink-0">•</span>
                  <span>{detail.trim()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      
      <div className="bg-white p-6 md:p-8 rounded-lg shadow-md">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Personal Information Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
              Personal Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  name="name" 
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter soldier's full name"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Unique Soldier ID <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  name="id" 
                  value={formData.id}
                  onChange={handleChange}
                  placeholder="e.g., SOLD-001"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Rank <span className="text-red-500">*</span>
                </label>
                <select 
                  name="rank" 
                  value={formData.rank} 
                  onChange={handleChange} 
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select rank</option>
                  <option value="Private">Private</option>
                  <option value="Corporal">Corporal</option>
                  <option value="Sergeant">Sergeant</option>
                  <option value="Lieutenant">Lieutenant</option>
                  <option value="Captain">Captain</option>
                  <option value="Major">Major</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Training Level <span className="text-red-500">*</span>
                </label>
                <select 
                  name="trainingLevel" 
                  value={formData.trainingLevel} 
                  onChange={handleChange} 
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select training level</option>
                  <option value="Basic">Basic</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Expert">Expert</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input 
                  type="email" 
                  name="email" 
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="soldier@example.com"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input 
                  type="tel" 
                  name="phone" 
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+1-XXX-XXX-XXXX"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>
          </div>

          {/* Unit & Deployment Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
              Unit & Deployment Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Unit/Team <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  name="unit" 
                  value={formData.unit}
                  onChange={handleChange}
                  placeholder="e.g., Alpha Team"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Deployment Zone <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  name="deploymentZone" 
                  value={formData.deploymentZone}
                  onChange={handleChange}
                  placeholder="e.g., Zone-North-01"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>
          </div>

          {/* Sensor & Equipment Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
              Sensor & Equipment Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Sensor ID <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  name="sensorId" 
                  value={formData.sensorId}
                  onChange={handleChange}
                  placeholder="e.g., SENS-001"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Device Model <span className="text-red-500">*</span>
                </label>
                <select 
                  name="deviceModel" 
                  value={formData.deviceModel} 
                  onChange={handleChange} 
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select device model</option>
                  <option value="MDS-2000">MDS-2000</option>
                  <option value="MDS-3000">MDS-3000</option>
                  <option value="MDS-4000">MDS-4000</option>
                  <option value="LR-Pro">LR-Pro</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Equipment Serial Number <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  name="serialNumber" 
                  value={formData.serialNumber}
                  onChange={handleChange}
                  placeholder="e.g., SN-2026-0001"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Calibration Date <span className="text-red-500">*</span>
                </label>
                <input 
                  type="date" 
                  name="calibrationDate" 
                  value={formData.calibrationDate}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Initial Pressure Reading (kPa)
                </label>
                <input 
                  type="number" 
                  name="initialPressure" 
                  value={formData.initialPressure}
                  onChange={handleChange}
                  placeholder="e.g., 12.5"
                  step="0.1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>
          </div>

          {/* Location Information Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
              Location Coordinates
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Latitude <span className="text-red-500">*</span>
                </label>
                <input 
                  type="number" 
                  name="latitude" 
                  value={formData.latitude}
                  onChange={handleChange}
                  placeholder="e.g., 40.7128"
                  step="0.0001"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Longitude <span className="text-red-500">*</span>
                </label>
                <input 
                  type="number" 
                  name="longitude" 
                  value={formData.longitude}
                  onChange={handleChange}
                  placeholder="e.g., -74.0060"
                  step="0.0001"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>
          </div>

          {/* Health & Safety Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
              Health & Safety Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Blood Type <span className="text-red-500">*</span>
                </label>
                <select 
                  name="bloodType" 
                  value={formData.bloodType} 
                  onChange={handleChange} 
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select blood type</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Medical Status <span className="text-red-500">*</span>
                </label>
                <select 
                  name="medicalStatus" 
                  value={formData.medicalStatus} 
                  onChange={handleChange} 
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select status</option>
                  <option value="Fit">Fit for Duty</option>
                  <option value="Restricted">Restricted Duty</option>
                  <option value="Under Review">Under Review</option>
                </select>
              </div>
            </div>
          </div>

          {/* Emergency Contact Section */}
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
              Emergency Contact Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Emergency Contact Name <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  name="emergencyName" 
                  value={formData.emergencyName}
                  onChange={handleChange}
                  placeholder="Full name"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Emergency Contact Phone <span className="text-red-500">*</span>
                </label>
                <input 
                  type="tel" 
                  name="emergencyPhone" 
                  value={formData.emergencyPhone}
                  onChange={handleChange}
                  placeholder="+1-XXX-XXX-XXXX"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex gap-4 pt-6 border-t border-gray-200">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-md font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <MdPersonAdd className="text-lg" />
              {submitting ? 'Registering…' : 'Register Soldier'}
            </button>
            <button 
              type="button"
              onClick={handleReset}
              className="flex-1 bg-gradient-to-r from-gray-400 to-gray-500 text-white py-3 rounded-md font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
            >
              Reset Form
            </button>
          </div>
        </form>
      </div>

      {/* Live Tracking Modal */}
      <LiveTrackingModal isOpen={isLiveTrackingOpen} onClose={() => setIsLiveTrackingOpen(false)} />
    </div>
  );
};

export default SoldierRegistration;
