// Add these imports at the top
import React, { useState, useEffect } from 'react';
import { ShoppingBag, Package, TrendingUp, Clock, RefreshCw } from 'lucide-react';
import { collection, query, orderBy, getDocs, limit, onSnapshot } from 'firebase/firestore';

// Import your Firebase config - adjust path as needed
import { db } from '../Firebase/Firebase';

// Replace the existing DashboardPage component with this:
const DashboardPage = () => {
  const [dashboardData, setDashboardData] = useState({
    totalSales: 0,
    totalProducts: 0,
    pendingOrders: 0,
    totalOrders: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // Fetch all orders
        const ordersQuery = query(
          collection(db, 'orders'),
          orderBy('createdAt', 'desc')
        );
        
        const ordersSnapshot = await getDocs(ordersQuery);
        const orders = ordersSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        }));

        // Fetch products count
        const productsSnapshot = await getDocs(collection(db, 'products'));
        const productsCount = productsSnapshot.size;

        // Calculate dashboard stats
        const totalOrders = orders.length;
        const pendingOrders = orders.filter(order => 
          order.status === 'processing' || order.status === 'pending'
        ).length;
        
        const totalSales = orders
          .filter(order => order.status !== 'cancelled')
          .reduce((sum, order) => {
            const orderTotal = order.orderSummary?.total || 
              (order.items || []).reduce((itemSum, item) => 
                itemSum + ((item.price || 0) * (item.quantity || 1)), 0
              );
            return sum + orderTotal;
          }, 0);

        // Get recent orders (last 5)
        const recentOrdersData = orders.slice(0, 5).map(order => {
          const customerName = `${order.shippingInfo?.firstName || ''} ${order.shippingInfo?.lastName || ''}`.trim() || 'Unknown Customer';
          const firstItem = (order.items || [])[0];
          const itemCount = (order.items || []).length;
          const productName = firstItem ? 
            (itemCount > 1 ? `${firstItem.name} (+${itemCount - 1} more)` : firstItem.name) : 
            'No items';
          const orderTotal = order.orderSummary?.total || 
            (order.items || []).reduce((sum, item) => 
              sum + ((item.price || 0) * (item.quantity || 1)), 0
            );

          return {
            id: order.id,
            customer: customerName,
            product: productName,
            amount: orderTotal,
            status: order.status || 'processing'
          };
        });

        setDashboardData({
          totalSales,
          totalProducts: productsCount,
          pendingOrders,
          totalOrders
        });

        setRecentOrders(recentOrdersData);
        setError('');
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Real-time updates for recent orders (optional)
  useEffect(() => {
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(ordersQuery, (snapshot) => {
      const orders = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      }));

      const recentOrdersData = orders.map(order => {
        const customerName = `${order.shippingInfo?.firstName || ''} ${order.shippingInfo?.lastName || ''}`.trim() || 'Unknown Customer';
        const firstItem = (order.items || [])[0];
        const itemCount = (order.items || []).length;
        const productName = firstItem ? 
          (itemCount > 1 ? `${firstItem.name} (+${itemCount - 1} more)` : firstItem.name) : 
          'No items';
        const orderTotal = order.orderSummary?.total || 
          (order.items || []).reduce((sum, item) => 
            sum + ((item.price || 0) * (item.quantity || 1)), 0
          );

        return {
          id: order.id,
          customer: customerName,
          product: productName,
          amount: orderTotal,
          status: order.status || 'processing'
        };
      });

      setRecentOrders(recentOrdersData);
    }, (error) => {
      console.error('Error listening to recent orders:', error);
    });

    return () => unsubscribe();
  }, []);

  const refreshDashboard = async () => {
    setLoading(true);
    try {
      // Fetch all orders
      const ordersQuery = query(
        collection(db, 'orders'),
        orderBy('createdAt', 'desc')
      );
      
      const ordersSnapshot = await getDocs(ordersQuery);
      const orders = ordersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      }));

      // Fetch products count
      const productsSnapshot = await getDocs(collection(db, 'products'));
      const productsCount = productsSnapshot.size;

      // Calculate dashboard stats
      const totalOrders = orders.length;
      const pendingOrders = orders.filter(order => 
        order.status === 'processing' || order.status === 'pending'
      ).length;
      
      const totalSales = orders
        .filter(order => order.status !== 'cancelled')
        .reduce((sum, order) => {
          const orderTotal = order.orderSummary?.total || 
            (order.items || []).reduce((itemSum, item) => 
              itemSum + ((item.price || 0) * (item.quantity || 1)), 0
            );
          return sum + orderTotal;
        }, 0);

      setDashboardData({
        totalSales,
        totalProducts: productsCount,
        pendingOrders,
        totalOrders
      });

      setError('');
    } catch (err) {
      console.error('Error refreshing dashboard:', err);
      setError('Failed to refresh dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, title, value, color = 'blue' }) => {
    const colorClasses = {
      blue: 'bg-blue-50 text-blue-600 border-blue-200',
      green: 'bg-green-50 text-green-600 border-green-200',
      orange: 'bg-orange-50 text-orange-600 border-orange-200',
      purple: 'bg-purple-50 text-purple-600 border-purple-200'
    };

    return (
      <div className="bg-white rounded-lg border shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{loading ? '...' : value}</p>
          </div>
          <div className={`p-3 rounded-full ${colorClasses[color]}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </div>
    );
  };

  const StatusBadge = ({ status }) => {
    const statusClasses = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-yellow-100 text-yellow-800',
      shipped: 'bg-blue-100 text-blue-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusClasses[status] || 'bg-gray-100 text-gray-800'}`}>
        {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
              <p className="text-gray-600">Welcome back! Here's what's happening with your phone gadget store.</p>
            </div>
            <button
              onClick={refreshDashboard}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-600">{error}</p>
              <button 
                onClick={() => setError('')}
                className="mt-2 text-red-700 underline hover:no-underline text-sm"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={TrendingUp}
            title="Total Sales"
            value={`₦${dashboardData.totalSales.toLocaleString()}`}
            color="green"
          />
          <StatCard
            icon={Package}
            title="Total Products"
            value={dashboardData.totalProducts}
            color="blue"
          />
          <StatCard
            icon={Clock}
            title="Pending Orders"
            value={dashboardData.pendingOrders}
            color="orange"
          />
          <StatCard
            icon={ShoppingBag}
            title="Total Orders"
            value={dashboardData.totalOrders}
            color="purple"
          />
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-lg border shadow-sm">
          <div className="p-6 border-b">
            <h2 className="text-lg font-semibold text-gray-900">Recent Orders</h2>
            <p className="text-sm text-gray-600">Latest customer orders from your store</p>
          </div>
          
          {loading && recentOrders.length === 0 ? (
            <div className="p-6 text-center">
              <Package className="w-8 h-8 animate-pulse text-blue-500 mx-auto mb-2" />
              <p className="text-gray-600">Loading recent orders...</p>
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="p-6 text-center">
              <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No orders yet</h3>
              <p className="text-gray-600">Recent orders will appear here when customers make purchases.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {recentOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {order.id.slice(-8)}...
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {order.customer}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 max-w-[200px] truncate">
                          {order.product}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          ₦{order.amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-3 border-t bg-gray-50">
                <button 
                  onClick={() => window.location.href = '/orders'}
                  className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                >
                  View all orders →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;