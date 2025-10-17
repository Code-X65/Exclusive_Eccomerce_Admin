import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';

// Custom Alert Component
const CustomAlert = ({ type = 'success', message, onClose, duration = 5000 }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        handleClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [duration]);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      if (onClose) onClose();
    }, 300);
  };

  if (!isVisible) return null;

  const alertStyles = {
    success: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-green-800',
      icon: <CheckCircle className="w-5 h-5 text-green-500" />,
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-800',
      icon: <XCircle className="w-5 h-5 text-red-500" />,
    },
    warning: {
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      text: 'text-yellow-800',
      icon: <AlertCircle className="w-5 h-5 text-yellow-500" />,
    },
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-800',
      icon: <Info className="w-5 h-5 text-blue-500" />,
    },
  };

  const style = alertStyles[type] || alertStyles.info;

  return (
    <div
      className={`fixed top-4 right-4 z-50 max-w-md w-full transition-all duration-300 ${
        isExiting ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'
      }`}
    >
      <div
        className={`${style.bg} ${style.border} border rounded-lg shadow-lg p-4 flex items-start space-x-3`}
      >
        <div className="flex-shrink-0">{style.icon}</div>
        <div className={`flex-1 ${style.text} text-sm font-medium`}>
          {message}
        </div>
        <button
          onClick={handleClose}
          className={`flex-shrink-0 ${style.text} hover:opacity-70 transition-opacity`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// Alert Manager Hook
export const useAlert = () => {
  const [alerts, setAlerts] = useState([]);

  const showAlert = (type, message, duration = 5000) => {
    const id = Date.now();
    setAlerts((prev) => [...prev, { id, type, message, duration }]);
  };

  const removeAlert = (id) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  };

  const AlertContainer = () => (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {alerts.map((alert) => (
        <CustomAlert
          key={alert.id}
          type={alert.type}
          message={alert.message}
          duration={alert.duration}
          onClose={() => removeAlert(alert.id)}
        />
      ))}
    </div>
  );

  return {
    showSuccess: (message, duration) => showAlert('success', message, duration),
    showError: (message, duration) => showAlert('error', message, duration),
    showWarning: (message, duration) => showAlert('warning', message, duration),
    showInfo: (message, duration) => showAlert('info', message, duration),
    AlertContainer,
  };
};

// Demo Component
export default function AlertDemo() {
  const { showSuccess, showError, showWarning, showInfo, AlertContainer } = useAlert();

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Custom Alert System</h1>
        
        <div className="bg-white rounded-lg shadow-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">Try Different Alert Types</h2>
          
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => showSuccess('Product added successfully!')}
              className="px-4 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition"
            >
              Show Success Alert
            </button>
            
            <button
              onClick={() => showError('Failed to add product. Please try again.')}
              className="px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
            >
              Show Error Alert
            </button>
            
            <button
              onClick={() => showWarning('Please upload at least 1 image before submitting.')}
              className="px-4 py-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition"
            >
              Show Warning Alert
            </button>
            
            <button
              onClick={() => showInfo('Product information has been saved as draft.')}
              className="px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
            >
              Show Info Alert
            </button>
          </div>

          <div className="mt-8 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-700 mb-2">Usage Example:</h3>
            <pre className="text-sm text-gray-600 overflow-x-auto">
{`// 1. Import the hook
import { useAlert } from './CustomAlert';

// 2. Use in your component
const { showSuccess, showError, AlertContainer } = useAlert();

// 3. Add AlertContainer to your JSX
return (
  <>
    <AlertContainer />
    {/* Your component content */}
  </>
);

// 4. Show alerts
showSuccess('Product added successfully!');
showError('Failed to upload images');
showWarning('Stock is running low');
showInfo('Draft saved automatically');`}
            </pre>
          </div>
        </div>
      </div>

      <AlertContainer />
    </div>
  );
}