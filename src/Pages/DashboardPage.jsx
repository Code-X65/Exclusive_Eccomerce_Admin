// Add these imports at the top
import React, { useState, useEffect } from 'react';
import { ShoppingBag, Package, TrendingUp, Clock, RefreshCw } from 'lucide-react';
import { collection, query, orderBy, getDocs, limit, onSnapshot } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { AlertTriangle } from 'lucide-react';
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
const [lowStockProducts, setLowStockProducts] = useState([]);
const [salesData, setSalesData] = useState([]);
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
const products = productsSnapshot.docs.map(doc => ({
  id: doc.id,
  ...doc.data()
}));
// Check for low stock products (threshold: 10 units)
const lowStock = products.filter(product => 
  (product.stock || 0) <= 10 && (product.stock || 0) > 0
);
setLowStockProducts(lowStock);

// Generate sales chart data (last 7 days)
const last7Days = Array.from({ length: 7 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (6 - i));
  return date.toISOString().split('T')[0];
});

const salesByDay = last7Days.map(date => {
  const dayOrders = orders.filter(order => {
    const orderDate = order.createdAt.toISOString().split('T')[0];
    return orderDate === date && order.status !== 'cancelled';
  });
  
  const revenue = dayOrders.reduce((sum, order) => {
    const orderTotal = order.orderSummary?.total || 
      (order.items || []).reduce((itemSum, item) => 
        itemSum + ((item.price || 0) * (item.quantity || 1)), 0
      );
    return sum + orderTotal;
  }, 0);

  return {
    date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    revenue: revenue,
    orders: dayOrders.length
  };
});

setSalesData(salesByDay);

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
  
  const LowStockAlert = () => {
  if (lowStockProducts.length === 0) return null;

  return (
    <div className="bg-white rounded-lg border border-orange-200 shadow-sm p-6 mb-8">
      <div className="flex items-start gap-3 mb-4">
        <AlertTriangle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Low Stock Alert</h3>
          <p className="text-sm text-gray-600">
            {lowStockProducts.length} product{lowStockProducts.length !== 1 ? 's' : ''} running low on inventory
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {lowStockProducts.slice(0, 5).map((product) => (
          <div key={product.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
            <div className="flex items-center gap-3">
              {product.imageUrl && (
                <img 
                  src={product.imageUrl} 
                  alt={product.name}
                  className="w-10 h-10 rounded object-cover"
                />
              )}
              <div>
                <p className="font-medium text-gray-900">{product.name}</p>
                <p className="text-sm text-gray-600">SKU: {product.id.slice(-8)}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-orange-600">{product.stock || 0}</p>
              <p className="text-xs text-gray-600">units left</p>
            </div>
          </div>
        ))}
        {lowStockProducts.length > 5 && (
          <button 
            onClick={() => window.location.href = '/products'}
            className="w-full text-sm text-orange-600 hover:text-orange-800 font-medium mt-2"
          >
            View all {lowStockProducts.length} low stock products →
          </button>
        )}
      </div>
    </div>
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

          {/* Low Stock Alert */}
            <LowStockAlert />


            {/* Sales Analytics */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
  {/* Revenue Chart */}
  <div className="bg-white rounded-lg border shadow-sm p-6">
    <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue (Last 7 Days)</h2>
    {salesData.length > 0 ? (
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={salesData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip 
            formatter={(value) => `₦${value.toLocaleString()}`}
            contentStyle={{ backgroundColor: 'white', border: '1px solid #ccc' }}
          />
          <Line 
            type="monotone" 
            dataKey="revenue" 
            stroke="#10b981" 
            strokeWidth={2}
            dot={{ fill: '#10b981', r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    ) : (
      <div className="h-[250px] flex items-center justify-center text-gray-500">
        No sales data available
      </div>
    )}
  </div>

  {/* Orders Chart */}
  <div className="bg-white rounded-lg border shadow-sm p-6">
    <h2 className="text-lg font-semibold text-gray-900 mb-4">Orders (Last 7 Days)</h2>
    {salesData.length > 0 ? (
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={salesData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip 
            contentStyle={{ backgroundColor: 'white', border: '1px solid #ccc' }}
          />
          <Bar dataKey="orders" fill="#3b82f6" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    ) : (
      <div className="h-[250px] flex items-center justify-center text-gray-500">
        No orders data available
      </div>
    )}
  </div>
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