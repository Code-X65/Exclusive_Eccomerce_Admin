import React, { useState, useEffect, useRef } from 'react';
import { ShoppingBag, Search, Filter, Eye, Package, Truck, CheckCircle, Clock, User, Calendar, DollarSign, AlertCircle, RefreshCw } from 'lucide-react';
import { Download, FileText, PenTool } from 'lucide-react';
import { collection, query, orderBy, getDocs, doc, updateDoc, onSnapshot } from 'firebase/firestore';

// Import your Firebase config - adjust path as needed
import { db } from '../Firebase/Firebase';
import { SignatureModal } from '../Components/Pdf_Signature';
import { useSearchParams } from 'react-router-dom';


const AdminOrdersPage = () => {
  const [showSignatureModal, setShowSignatureModal] = useState(false);
const [selectedOrderForPDF, setSelectedOrderForPDF] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightOrderId = searchParams.get('highlight');
  const [highlightedOrder, setHighlightedOrder] = useState(null);


const generateOrderPDF = (order) => {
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
        @page { 
          margin: 15mm; 
          size: A4;
        }
        * { 
          margin: 0; 
          padding: 0; 
          box-sizing: border-box; 
        }
        body { 
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
          font-size: 12px;
          line-height: 1.4; 
          color: #333;
          max-height: 100vh;
          overflow: hidden;
          position: relative;
        }
        body::before {
          content: 'OFFICIAL ORDER DOCUMENT';
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-45deg);
          font-size: 48px;
          font-weight: bold;
          color: rgba(102, 126, 234, 0.08);
          z-index: -1;
          white-space: nowrap;
          letter-spacing: 8px;
          text-transform: uppercase;
          font-family: 'Arial Black', Arial, sans-serif;
        }
        body::after {
          content: 'DELIVERY CONFIRMATION';
          position: fixed;
          top: 30%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-45deg);
          font-size: 32px;
          font-weight: bold;
          color: rgba(102, 126, 234, 0.06);
          z-index: -1;
          white-space: nowrap;
          letter-spacing: 4px;
          text-transform: uppercase;
          font-family: 'Arial Black', Arial, sans-serif;
        }
        .header { 
          text-align: center; 
          margin-bottom: 15px; 
          padding: 15px 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 8px;
        }
        .header h1 { 
          font-size: 24px; 
          font-weight: bold; 
          margin-bottom: 5px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .header p { 
          font-size: 11px; 
          opacity: 0.9;
        }
        .main-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          margin-bottom: 15px;
        }
        .info-card {
          background: #f8f9fa;
          padding: 10px;
          border-radius: 6px;
          border-left: 4px solid #667eea;
        }
        .info-card h3 {
          font-size: 14px;
          font-weight: bold;
          color: #667eea;
          margin-bottom: 8px;
          display: flex;
          align-items: center;
        }
        .info-card p {
          font-size: 11px;
          margin-bottom: 3px;
          line-height: 1.3;
        }
        .status-badge { 
          display: inline-block;
          padding: 4px 12px; 
          border-radius: 20px; 
          font-size: 10px; 
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .processing { background: #fff3cd; color: #856404; }
        .shipped { background: #d1ecf1; color: #0c5460; }
        .delivered { background: #d4edda; color: #155724; }
        .items-section {
          margin: 15px 0;
        }
        .items-table { 
          width: 100%; 
          border-collapse: collapse; 
          font-size: 10px;
          background: white;
          border-radius: 6px;
          overflow: hidden;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .items-table th { 
          background: #667eea; 
          color: white; 
          padding: 8px 6px; 
          text-align: left;
          font-weight: bold;
          font-size: 10px;
        }
        .items-table td { 
          padding: 6px; 
          border-bottom: 1px solid #eee;
          vertical-align: top;
        }
        .items-table tr:last-child td {
          border-bottom: none;
        }
        .total-section { 
          background: #f8f9fa;
          padding: 10px;
          border-radius: 6px;
          margin: 10px 0;
          text-align: right;
          border: 2px solid #667eea;
        }
        .total-section .total-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 3px;
          font-size: 11px;
        }
        .total-section .final-total {
          font-size: 14px;
          font-weight: bold;
          color: #667eea;
          border-top: 2px solid #667eea;
          padding-top: 5px;
          margin-top: 5px;
        }
        .signature-section { 
          margin-top: 20px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          page-break-inside: avoid;
        }
        .signature-box { 
          border: 2px solid #667eea;
          border-radius: 8px;
          padding: 12px;
          background: linear-gradient(135deg, #f8f9ff 0%, #ffffff 100%);
        }
        .signature-box h4 { 
          font-size: 12px;
          font-weight: bold;
          color: #667eea;
          margin-bottom: 6px;
          text-align: center;
        }
        .signature-box p {
          font-size: 9px;
          margin-bottom: 8px;
          text-align: center;
          color: #666;
        }
        .signature-line { 
          border-bottom: 2px solid #333; 
          height: 25px; 
          margin: 8px 0 6px 0;
          position: relative;
        }
        .signature-details {
          font-size: 9px;
          text-align: center;
          color: #555;
        }
        .signature-details strong {
          color: #333;
        }
        .footer {
          margin-top: 15px;
          text-align: center;
          font-size: 8px;
          color: #888;
          border-top: 1px solid #ddd;
          padding-top: 8px;
        }
        @media print {
          body { 
            font-size: 11px;
          }
          .signature-section { 
            page-break-inside: avoid; 
            margin-top: 15px;
          }
          .no-print { 
            display: none; 
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🚚 DELIVERY CONFIRMATION</h1>
        <p>Order #${order.id.slice(-8)} | Generated: ${formatDate(order.createdAt)}</p>
      </div>

      <div class="main-content">
        <div class="info-card">
          <h3>📋 Order Details</h3>
          <p><strong>Status:</strong> <span class="status-badge ${order.status}">${order.status}</span></p>
          <p><strong>Items:</strong> ${(order.items || []).length} item${(order.items || []).length !== 1 ? 's' : ''}</p>
          <p><strong>Payment:</strong> ${order.paymentMethod || 'Not specified'}</p>
        </div>

        <div class="info-card">
          <h3>👤 Customer Information</h3>
          <p><strong>Name:</strong> ${customerDisplayName}</p>
          <p><strong>Phone:</strong> ${order.shippingInfo?.phone || 'Not provided'}</p>
          <p><strong>Email:</strong> ${order.userEmail || 'Not provided'}</p>
        </div>
      </div>

      <div class="info-card" style="margin-bottom: 15px;">
        <h3>📍 Delivery Address</h3>
        <p><strong>${customerDisplayName}</strong></p>
        <p>${order.shippingInfo?.address || 'No address provided'}</p>
        <p>${order.shippingInfo?.city || ''}, ${order.shippingInfo?.state || ''} ${order.shippingInfo?.zipCode || ''}</p>
      </div>

      <div class="items-section">
        <h3 style="font-size: 14px; color: #667eea; margin-bottom: 8px;">📦 Order Items</h3>
        <table class="items-table">
          <thead>
            <tr>
              <th style="width: 40%;">Product</th>
              <th style="width: 20%;">Details</th>
              <th style="width: 10%;">Qty</th>
              <th style="width: 15%;">Price</th>
              <th style="width: 15%;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${(order.items || []).map(item => `
              <tr>
                <td><strong>${item.name || 'Unknown Product'}</strong></td>
                <td>
                  ${item.selectedSize ? `Size: ${item.selectedSize}` : ''}
                  ${item.selectedColor ? `${item.selectedSize ? '<br>' : ''}Color: ${item.selectedColor}` : ''}
                </td>
                <td style="text-align: center;"><strong>${item.quantity || 1}</strong></td>
                <td>₦${(item.price || 0).toLocaleString()}</td>
                <td><strong>₦${((item.price || 0) * (item.quantity || 1)).toLocaleString()}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="total-section">
        <div class="total-row">
          <span>Subtotal:</span>
          <span>₦${(order.orderSummary?.subtotal || 0).toLocaleString()}</span>
        </div>
        <div class="total-row">
          <span>Shipping:</span>
          <span>₦${(order.orderSummary?.shipping || 0).toLocaleString()}</span>
        </div>
        <div class="total-row">
          <span>Tax:</span>
          <span>₦${(order.orderSummary?.tax || 0).toLocaleString()}</span>
        </div>
        <div class="total-row final-total">
          <span>TOTAL AMOUNT:</span>
          <span>₦${orderTotal.toLocaleString()}</span>
        </div>
      </div>

      <div class="signature-section">
        <div class="signature-box">
          <h4>✅ CUSTOMER CONFIRMATION</h4>
          <p>I confirm receipt of this order in good condition</p>
          <div class="signature-line"></div>
          <div class="signature-details">
            <p><strong>Name:</strong> ${customerDisplayName}</p>
            <p><strong>Date:</strong> ________________</p>
            <p><strong>Signature</strong></p>
          </div>
        </div>
        
        <div class="signature-box">
          <h4>🚴 DISPATCH CONFIRMATION</h4>
          <p>I confirm successful delivery to the customer</p>
          <div class="signature-line"></div>
          <div class="signature-details">
            <p><strong>Rider Name:</strong> ________________</p>
            <p><strong>Date:</strong> ________________</p>
            <p><strong>Signature</strong></p>
          </div>
        </div>
      </div>

      <div class="footer">
        <p>🔒 This document serves as official confirmation of order delivery and acceptance</p>
        <p>Generated: ${new Date().toLocaleDateString('en-NG')} at ${new Date().toLocaleTimeString('en-NG')}</p>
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

const handleDownloadPDF = (order) => {
  generateOrderPDF(order);
};
const handleSignatureSave = (signatureData) => {
  if (selectedOrderForPDF) {
    generateOrderPDF(
      selectedOrderForPDF,
      signatureData.customerSignature,
      signatureData.customerName,
      signatureData.riderSignature,
      signatureData.riderName
    );
  }
  setSelectedOrderForPDF(null);
};
  const statusOptions = [
    { value: 'all', label: 'All Orders' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' }
  ];

  // Fetch all orders from Firestore
  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const ordersQuery = query(
          collection(db, 'orders'),
          orderBy('createdAt', 'desc')
        );
        
        const ordersSnapshot = await getDocs(ordersQuery);
        const ordersData = ordersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
          updatedAt: doc.data().updatedAt?.toDate() || new Date()
        }));
        
        setOrders(ordersData);
        setError('');
      } catch (err) {
        console.error('Error fetching orders:', err);
        setError('Failed to load orders. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  // Real-time updates (optional)
  useEffect(() => {
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(ordersQuery, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      }));
      setOrders(ordersData);
    }, (error) => {
      console.error('Error listening to orders:', error);
      setError('Failed to sync orders. Please refresh the page.');
    });

    return () => unsubscribe();
  }, []);

  // Filter orders based on search and status
  const filteredOrders = orders.filter(order => {
    const customerName = `${order.shippingInfo?.firstName || ''} ${order.shippingInfo?.lastName || ''}`.trim();
    const customerEmail = order.userEmail || '';
    
    const matchesSearch = order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (order.shippingInfo?.phone || '').includes(searchTerm);
    
    const matchesStatus = filterStatus === 'all' || order.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const StatusBadge = ({ status }) => {
    const statusConfig = {
      processing: { 
        class: 'bg-yellow-100 text-yellow-800', 
        icon: Clock,
        label: 'Processing' 
      },
      shipped: { 
        class: 'bg-blue-100 text-blue-800', 
        icon: Truck,
        label: 'Shipped' 
      },
      delivered: { 
        class: 'bg-green-100 text-green-800', 
        icon: CheckCircle,
        label: 'Delivered' 
      },
      cancelled: { 
        class: 'bg-red-100 text-red-800', 
        icon: AlertCircle,
        label: 'Cancelled' 
      }
    };

    const config = statusConfig[status] || {
      class: 'bg-gray-100 text-gray-800',
      icon: Clock,
      label: 'Unknown'
    };
    
    const Icon = config.icon;

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${config.class}`}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    );
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    if (updating === orderId) return;
    
    setUpdating(orderId);
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, {
        status: newStatus,
        updatedAt: new Date()
      });

      // Update local state immediately for better UX
      setOrders(prev => prev.map(order => 
        order.id === orderId ? { ...order, status: newStatus, updatedAt: new Date() } : order
      ));

      // Update selected order if it's the one being updated
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder(prev => ({ ...prev, status: newStatus, updatedAt: new Date() }));
      }
    } catch (err) {
      console.error('Error updating order status:', err);
      setError(`Failed to update order ${orderId}. Please try again.`);
    } finally {
      setUpdating(null);
    }
  };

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

  const calculateOrderTotal = (order) => {
    return order.orderSummary?.total || 
           (order.items || []).reduce((total, item) => total + (item.price * item.quantity), 0);
  };

const OrderModal = ({ isOpen, onClose, order }) => {
  if (!isOpen || !order) return null;

  const customerName = `${order.shippingInfo?.firstName || ''} ${order.shippingInfo?.lastName || ''}`.trim() || 'Unknown Customer';
  const customerEmail = order.userEmail || 'No email provided';

  return (
    <div className="fixed inset-0 bg-black/[0.5] bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="p-6 border-b border-gray-100 sticky top-0 bg-white rounded-t-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Order Details</h2>
              <p className="text-gray-600">Order ID: {order.id}</p>
            </div>
            <div className="flex items-center gap-2">
              {/* Download PDF Button */}
              <button
                onClick={() => handleDownloadPDF(order)}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <span className="text-gray-400 hover:text-gray-600 text-xl">×</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Order Status and Date */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <StatusBadge status={order.status} />
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {formatDate(order.createdAt)}
              </div>
              <div className="flex items-center gap-1">
                <DollarSign className="w-4 h-4" />
                ₦{calculateOrderTotal(order).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Customer Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <User className="w-4 h-4" />
              Customer Information
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2 text-sm">
                <p><strong>Name:</strong> {customerName}</p>
                <p><strong>Email:</strong> {customerEmail}</p>
                <p><strong>Phone:</strong> {order.shippingInfo?.phone || 'Not provided'}</p>
              </div>
              <div className="space-y-2 text-sm">
                <p><strong>User ID:</strong> {order.userId || 'N/A'}</p>
                <p><strong>Payment Method:</strong> {order.paymentMethod || 'Not specified'}</p>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold mb-3">Shipping Address</h3>
            <div className="text-sm text-gray-600">
              <p>{customerName}</p>
              <p>{order.shippingInfo?.address || 'No address provided'}</p>
              <p>{order.shippingInfo?.city || ''}, {order.shippingInfo?.state || ''}</p>
              <p>{order.shippingInfo?.zipCode || ''}</p>
            </div>
          </div>

          {/* Order Items */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              Order Items ({(order.items || []).length} item{(order.items || []).length !== 1 ? 's' : ''})
            </h3>
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(order.items || []).map((item, index) => (
                      <tr key={`${item.productId || index}-${index}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.image || '/api/placeholder/40/40'}
                              alt={item.name || 'Product'}
                              className="w-10 h-10 object-cover rounded-lg bg-gray-100"
                            />
                            <span className="text-sm font-medium">{item.name || 'Unknown Product'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {item.selectedSize && <div>Size: {item.selectedSize}</div>}
                          {item.selectedColor && <div>Color: {item.selectedColor}</div>}
                        </td>
                        <td className="px-4 py-3 text-sm">{item.quantity || 1}</td>
                        <td className="px-4 py-3 text-sm">₦{(item.price || 0).toLocaleString()}</td>
                        <td className="px-4 py-3 text-sm font-medium">₦{((item.price || 0) * (item.quantity || 1)).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            
            {/* Order Summary */}
            <div className="mt-4 bg-gray-50 p-4 rounded-lg">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₦{(order.orderSummary?.subtotal || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping:</span>
                  <span>₦{(order.orderSummary?.shipping || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax:</span>
                  <span>₦{(order.orderSummary?.tax || 0).toLocaleString()}</span>
                </div>
                <div className="border-t pt-2 flex justify-between font-bold">
                  <span>Total:</span>
                  <span>₦{calculateOrderTotal(order).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* NEW: Delivery Confirmation Section */}
          <div className="border-t pt-6">
            <h3 className="font-semibold mb-4 text-lg">Delivery Confirmation</h3>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Customer Signature Section */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3 text-blue-900">Customer Confirmation</h4>
                <p className="text-sm text-blue-800 mb-4">
                  I confirm that I have received the above order in good condition:
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-blue-900 mb-1">Customer Name:</label>
                    <div className="border-b-2 border-blue-300 pb-1 text-blue-900 font-medium">
                      {customerName}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-blue-900 mb-1">Date:</label>
                    <div className="border-b-2 border-blue-300 h-8"></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-blue-900 mb-1">Customer Signature:</label>
                    <div className="border-2 border-dashed border-blue-300 h-16 bg-white rounded flex items-center justify-center text-blue-500 text-sm">
                      Signature will be captured on PDF
                    </div>
                  </div>
                </div>
              </div>

              {/* Dispatch Rider Signature Section */}
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3 text-green-900">Dispatch Rider Confirmation</h4>
                <p className="text-sm text-green-800 mb-4">
                  I confirm that I have delivered this order to the customer:
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-green-900 mb-1">Rider Name:</label>
                    <div className="border-b-2 border-green-300 h-8"></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-green-900 mb-1">Date:</label>
                    <div className="border-b-2 border-green-300 h-8"></div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-green-900 mb-1">Rider Signature:</label>
                    <div className="border-2 border-dashed border-green-300 h-16 bg-white rounded flex items-center justify-center text-green-500 text-sm">
                      Signature will be captured on PDF
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Status Update */}
          <div>
            <h3 className="font-semibold mb-3">Update Order Status</h3>
            <div className="flex gap-2 flex-wrap">
              {statusOptions.slice(1).map(status => (
                <button
                  key={status.value}
                  onClick={() => updateOrderStatus(order.id, status.value)}
                  disabled={updating === order.id}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                    order.status === status.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50'
                  }`}
                >
                  {updating === order.id && <RefreshCw className="w-3 h-3 animate-spin" />}
                  {status.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

  const handleViewOrder = (order) => {
    setSelectedOrder(order);
    setShowOrderModal(true);
  };

  const refreshOrders = async () => {
    setLoading(true);
    try {
      const ordersQuery = query(
        collection(db, 'orders'),
        orderBy('createdAt', 'desc')
      );
      
      const ordersSnapshot = await getDocs(ordersQuery);
      const ordersData = ordersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      }));
      
      setOrders(ordersData);
      setError('');
    } catch (err) {
      console.error('Error refreshing orders:', err);
      setError('Failed to refresh orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };
     useEffect(() => {
    if (highlightOrderId && orders.length > 0) {
      const orderToHighlight = orders.find(order => order.id === highlightOrderId);
      if (orderToHighlight) {
        setHighlightedOrder(highlightOrderId);
        handleViewOrder(orderToHighlight);
        
        // Scroll to the order in the table
        setTimeout(() => {
          const orderRow = document.getElementById(`order-${highlightOrderId}`);
          if (orderRow) {
            orderRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 300);
        
        // Clear highlight after 3 seconds
        setTimeout(() => {
          setHighlightedOrder(null);
          setSearchParams({});
        }, 7000);
      }
    }
  }, [highlightOrderId, orders]);



  // Loading state
  if (loading && orders.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="w-12 h-12 animate-pulse text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Loading orders...</p>
        </div>
      </div>
    );
  }



  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Orders Management</h1>
              <p className="text-gray-600">Manage all customer orders and track fulfillment</p>
            </div>
            <button
              onClick={refreshOrders}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-red-500 mr-3 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-red-600">{error}</p>
                  <button 
                    onClick={() => setError('')}
                    className="mt-2 text-red-700 underline hover:no-underline text-sm"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Search and Filter Bar */}
          <div className="bg-white rounded-lg border shadow-sm p-4 flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by order ID, customer name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {statusOptions.map(status => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-sm text-gray-500 flex items-center">
              {filteredOrders.length} of {orders.length} orders
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Items</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
              {filteredOrders.map((order) => {
                const customerName = `${order.shippingInfo?.firstName || ''} ${order.shippingInfo?.lastName || ''}`.trim() || 'Unknown';
                const customerEmail = order.userEmail || 'No email';
                const isHighlighted = highlightedOrder === order.id;
                
                return (
                  <tr 
                    key={order.id}
                    id={`order-${order.id}`}
                    className={`hover:bg-gray-50 transition-all duration-300 ${
                      isHighlighted 
                        ? 'bg-blue-100 ring-2 ring-blue-500 ring-inset' 
                        : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      <div className="flex items-center gap-2">
                        {order.id.slice(-8)}...
                        {isHighlighted && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-500 text-white animate-pulse">
                            New
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{customerName}</div>
                        <div className="text-sm text-gray-500 truncate max-w-[200px]">{customerEmail}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {(order.items || []).length} item{(order.items || []).length !== 1 ? 's' : ''}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      ₦{calculateOrderTotal(order).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleViewOrder(order)}
                          className="bg-blue-50 text-blue-600 px-3 py-2 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          View
                        </button>
                        <button
                          onClick={() => handleDownloadPDF(order)}
                          className="bg-green-50 text-green-600 px-3 py-2 rounded-lg hover:bg-green-100 transition-colors flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            </table>
          </div>
        </div>

        {/* Empty State */}
        {filteredOrders.length === 0 && !loading && (
          <div className="text-center py-12">
            <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
            <p className="text-gray-600">
              {searchTerm || filterStatus !== 'all' 
                ? 'Try adjusting your search or filter criteria'
                : 'Orders will appear here when customers make purchases'
              }
            </p>
            {(searchTerm || filterStatus !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('all');
                }}
                className="mt-4 text-blue-600 hover:text-blue-800 underline"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Order Detail Modal */}
        <OrderModal
          isOpen={showOrderModal}
          onClose={() => setShowOrderModal(false)}
          order={selectedOrder}
        />

        <SignatureModal
  isOpen={showSignatureModal}
  onClose={() => setShowSignatureModal(false)}
  onSave={handleSignatureSave}
  order={selectedOrderForPDF}
/>
      </div>
    </div>
  );
};

export default AdminOrdersPage;