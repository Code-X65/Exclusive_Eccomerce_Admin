
// Add these imports at the top of your file
import { Download, FileText, PenTool } from 'lucide-react';
import { useRef, useState, useEffect } from 'react';

// Add this signature capture component before the AdminOrdersPage component
export const SignatureCanvas = ({ onSignatureChange, label, clearTrigger }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setIsEmpty(false);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    onSignatureChange(canvas.toDataURL());
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsEmpty(true);
    onSignatureChange('');
  };

  useEffect(() => {
    if (clearTrigger) {
      clearCanvas();
    }
  }, [clearTrigger]);

  return (
    <div className="border rounded-lg p-4">
      <label className="block text-sm font-medium mb-2">{label}</label>
      <canvas
        ref={canvasRef}
        width={300}
        height={150}
        className="border border-gray-300 rounded cursor-crosshair w-full"
        style={{ maxWidth: '300px', height: '150px' }}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
      />
      <button
        type="button"
        onClick={clearCanvas}
        className="mt-2 text-sm text-red-600 hover:text-red-800"
      >
        Clear Signature
      </button>
    </div>
  );
};

// Add this PDF generation function
export const generateOrderPDF = (order, customerSignature, customerName, riderSignature, riderName) => {
  const customerDisplayName = `${order.shippingInfo?.firstName || ''} ${order.shippingInfo?.lastName || ''}`.trim() || 'Unknown Customer';
  const orderTotal = order.orderSummary?.total || 
                    (order.items || []).reduce((total, item) => total + (item.price * item.quantity), 0);
  
  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Create PDF content as HTML
  const pdfContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
        .order-info { margin-bottom: 30px; }
        .customer-info, .shipping-info { margin-bottom: 20px; }
        .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        .items-table th { background-color: #f2f2f2; }
        .total-section { margin: 20px 0; text-align: right; }
        .signature-section { margin-top: 40px; display: flex; justify-content: space-between; }
        .signature-box { width: 45%; text-align: center; }
        .signature-img { max-width: 200px; height: 100px; border: 1px solid #ddd; margin: 10px 0; }
        .status-badge { padding: 5px 10px; border-radius: 15px; font-size: 12px; font-weight: bold; }
        .processing { background-color: #fff3cd; color: #856404; }
        .shipped { background-color: #d1ecf1; color: #0c5460; }
        .delivered { background-color: #d4edda; color: #155724; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>ORDER DELIVERY CONFIRMATION</h1>
        <p>Order ID: ${order.id}</p>
        <p>Date: ${formatDate(order.createdAt)}</p>
      </div>

      <div class="order-info">
        <h2>Order Status</h2>
        <span class="status-badge ${order.status}">${order.status.toUpperCase()}</span>
      </div>

      <div class="customer-info">
        <h3>Customer Information</h3>
        <p><strong>Name:</strong> ${customerDisplayName}</p>
        <p><strong>Email:</strong> ${order.userEmail || 'Not provided'}</p>
        <p><strong>Phone:</strong> ${order.shippingInfo?.phone || 'Not provided'}</p>
      </div>

      <div class="shipping-info">
        <h3>Shipping Address</h3>
        <p>${customerDisplayName}</p>
        <p>${order.shippingInfo?.address || 'No address provided'}</p>
        <p>${order.shippingInfo?.city || ''}, ${order.shippingInfo?.state || ''} ${order.shippingInfo?.zipCode || ''}</p>
      </div>

      <h3>Order Items</h3>
      <table class="items-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Details</th>
            <th>Quantity</th>
            <th>Price</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${(order.items || []).map(item => `
            <tr>
              <td>${item.name || 'Unknown Product'}</td>
              <td>
                ${item.selectedSize ? `Size: ${item.selectedSize}<br>` : ''}
                ${item.selectedColor ? `Color: ${item.selectedColor}` : ''}
              </td>
              <td>${item.quantity || 1}</td>
              <td>₦${(item.price || 0).toLocaleString()}</td>
              <td>₦${((item.price || 0) * (item.quantity || 1)).toLocaleString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="total-section">
        <p><strong>Subtotal: ₦${(order.orderSummary?.subtotal || 0).toLocaleString()}</strong></p>
        <p><strong>Shipping: ₦${(order.orderSummary?.shipping || 0).toLocaleString()}</strong></p>
        <p><strong>Tax: ₦${(order.orderSummary?.tax || 0).toLocaleString()}</strong></p>
        <h3><strong>Total: ₦${orderTotal.toLocaleString()}</strong></h3>
      </div>

      <div class="signature-section">
        <div class="signature-box">
          <h4>Customer Signature</h4>
          ${customerSignature ? `<img src="${customerSignature}" class="signature-img" alt="Customer Signature" />` : '<div class="signature-img" style="border: 1px dashed #ddd; display: flex; align-items: center; justify-content: center; color: #999;">No signature provided</div>'}
          <p><strong>Name:</strong> ${customerName || customerDisplayName}</p>
          <p>Date: ${new Date().toLocaleDateString('en-NG')}</p>
        </div>
        
        <div class="signature-box">
          <h4>Dispatch Rider Signature</h4>
          ${riderSignature ? `<img src="${riderSignature}" class="signature-img" alt="Rider Signature" />` : '<div class="signature-img" style="border: 1px dashed #ddd; display: flex; align-items: center; justify-content: center; color: #999;">No signature provided</div>'}
          <p><strong>Name:</strong> ${riderName || 'Not provided'}</p>
          <p>Date: ${new Date().toLocaleDateString('en-NG')}</p>
        </div>
      </div>

      <div style="margin-top: 40px; text-align: center; font-size: 12px; color: #666;">
        <p>This document serves as confirmation of order delivery and acceptance.</p>
        <p>Generated on ${new Date().toLocaleDateString('en-NG')} at ${new Date().toLocaleTimeString('en-NG')}</p>
      </div>
    </body>
    </html>
  `;

  // Create and download PDF
  const printWindow = window.open('', '_blank');
  printWindow.document.write(pdfContent);
  printWindow.document.close();
  
  // Wait for content to load then print
  printWindow.onload = function() {
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };
};

// Add this signature modal component before the OrderModal component
export const SignatureModal = ({ isOpen, onClose, onSave, order }) => {
  const [customerSignature, setCustomerSignature] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [riderSignature, setRiderSignature] = useState('');
  const [riderName, setRiderName] = useState('');
  const [clearTrigger, setClearTrigger] = useState(0);

  useEffect(() => {
    if (isOpen && order) {
      const defaultCustomerName = `${order.shippingInfo?.firstName || ''} ${order.shippingInfo?.lastName || ''}`.trim();
      setCustomerName(defaultCustomerName);
    }
  }, [isOpen, order]);

  const handleSave = () => {
    onSave({
      customerSignature,
      customerName,
      riderSignature,
      riderName
    });
    onClose();
  };

  const handleClearAll = () => {
    setCustomerSignature('');
    setCustomerName('');
    setRiderSignature('');
    setRiderName('');
    setClearTrigger(prev => prev + 1);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 sticky top-0 bg-white rounded-t-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Delivery Signatures</h2>
              <p className="text-gray-600">Capture customer and dispatch rider signatures</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <span className="text-gray-400 hover:text-gray-600 text-xl">×</span>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Customer Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Customer Information</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter customer full name"
              />
            </div>
            <SignatureCanvas
              onSignatureChange={setCustomerSignature}
              label="Customer Signature"
              clearTrigger={clearTrigger}
            />
          </div>

          {/* Dispatch Rider Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Dispatch Rider Information</h3>
            <div>
              <label className="block text-sm font-medium mb-1">Dispatch Rider Name</label>
              <input
                type="text"
                value={riderName}
                onChange={(e) => setRiderName(e.target.value)}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter dispatch rider full name"
              />
            </div>
            <SignatureCanvas
              onSignatureChange={setRiderSignature}
              label="Dispatch Rider Signature"
              clearTrigger={clearTrigger}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <button
              onClick={handleClearAll}
              className="px-4 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
            >
              Clear All
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!customerName.trim() || !riderName.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              Generate PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};