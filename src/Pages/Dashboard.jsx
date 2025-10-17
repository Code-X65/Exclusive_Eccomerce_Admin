import React, { useState, useEffect } from 'react';
import { ShoppingBag, Package, TrendingUp, Clock, Home, Plus, Settings, LogOut, Menu, X, } from 'lucide-react';
import ProductsPage from './ProductsPage';
import OrdersPage from './AdminOrdersPage';
import AddProductPage from './AddProductPage';
import SettingsPages from './SettingsPages';
import DashboardPage from './DashboardPage';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Bell, BellRing } from 'lucide-react';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, doc, where, serverTimestamp, getDocs } from 'firebase/firestore';
import { db } from '../Firebase/Firebase';

// ===== COMPONENTS =====

// Reusable Stat Card Component
const StatCard = ({ icon: Icon, title, value, color = 'blue' }) => {
  const colorVariants = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    green: 'bg-green-50 text-green-600 border-green-200',
    orange: 'bg-orange-50 text-orange-600 border-orange-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200'
  };

  return (
    <div className="bg-white rounded-lg border shadow-sm p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-full ${colorVariants[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

// Status Badge Component
const StatusBadge = ({ status }) => {
  const statusVariants = {
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    processing: 'bg-blue-100 text-blue-800 border-blue-200',
    shipped: 'bg-purple-100 text-purple-800 border-purple-200',
    delivered: 'bg-green-100 text-green-800 border-green-200'
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusVariants[status]}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

// Navigation Item Component
const NavItem = ({ item, isActive, onClick }) => {
  const Icon = item.icon;
  
  return (
    <button
      onClick={() => onClick(item.id)}
      className={`w-full flex items-center px-4 py-3 text-left rounded-lg transition-all duration-200 ${
        isActive
          ? 'bg-blue-600 text-white shadow-lg'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      <Icon className="w-5 h-5 mr-3" />
      <span className="font-medium">{item.name}</span>
    </button>
  );
};

// Sidebar Component
const Sidebar = ({ activeTab, onTabChange, onClose, notifications, onMarkAsRead, onClearNotifications }) => {
  const navItems = [
    { id: 'dashboard', name: 'Dashboard', icon: Home },
    { id: 'products', name: 'Products', icon: Package },
    { id: 'orders', name: 'Orders', icon: ShoppingBag },
    { id: 'add-product', name: 'Add Product', icon: Plus },
    { id: 'settings', name: 'Settings', icon: Settings },
  ];

  const handleItemClick = (itemId) => {
    onTabChange(itemId);
    onClose?.();
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-6 py-6 border-b bg-gray-50">
        <div className="flex items-center">
          <Package className="w-8 h-8 text-blue-600 mr-3" />
          <div>
            <h1 className="text-xl font-bold text-gray-900">PhoneStore</h1>
            <p className="text-xs text-gray-500">Admin Dashboard</p>
          </div>
        </div>
        {/* Desktop Notification Bell */}
        <div className="hidden lg:block">
          <NotificationBell 
            notifications={notifications} 
            onMarkAsRead={onMarkAsRead}
            onClearAll={onClearNotifications}
          />
        </div>
      </div>
      
      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6">
        <div className="space-y-2">
          {navItems.map((item) => (
            <NavItem
              key={item.id}
              item={item}
              isActive={activeTab === item.id}
              onClick={handleItemClick}
            />
          ))}
        </div>
      </nav>
      
      {/* Logout Section */}
      <div className="p-4 border-t bg-gray-50">
        <button className="w-full flex items-center px-4 py-3 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors">
          <LogOut className="w-5 h-5 mr-3" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
};
const NotificationBell = ({ notifications, onMarkAsRead, onClearAll }) => {
  const [isOpen, setIsOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAsRead = async (notificationId) => {
    await onMarkAsRead(notificationId);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
      >
        {unreadCount > 0 ? (
          <BellRing className="w-6 h-6 text-orange-500" />
        ) : (
          <Bell className="w-6 h-6 text-gray-500" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-20">
            <div className="p-4 border-b">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={onClearAll}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Mark all read
                  </button>
                )}
              </div>
            </div>
            
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  No notifications yet
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 border-b hover:bg-gray-50 cursor-pointer ${
                      !notification.read ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => !notification.read && handleMarkAsRead(notification.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-1 rounded-full ${
                        !notification.read ? 'bg-blue-100' : 'bg-gray-100'
                      }`}>
                        <ShoppingBag className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {notification.title}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatNotificationTime(notification.createdAt?.toDate() || new Date())}
                        </p>
                      </div>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};


// Mobile Header Component
const MobileHeader = ({ onMenuToggle, notifications, onMarkAsRead, onClearNotifications }) => (
  <div className="flex items-center justify-between p-4 bg-white border-b lg:hidden">
    <div className="flex items-center">
      <Package className="w-8 h-8 text-blue-600 mr-2" />
      <h1 className="text-xl font-bold text-gray-900">PhoneStore</h1>
    </div>
    <div className="flex items-center gap-2">
      <NotificationBell 
        notifications={notifications} 
        onMarkAsRead={onMarkAsRead}
        onClearAll={onClearNotifications}
      />
      <button
        onClick={onMenuToggle}
        className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <Menu className="w-6 h-6" />
      </button>
    </div>
  </div>
);

// Stats Overview Component
const StatsOverview = ({ stats }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
    <StatCard
      icon={TrendingUp}
      title="Total Sales"
      value={`$${stats.totalSales.toLocaleString()}`}
      color="green"
    />
    <StatCard
      icon={Package}
      title="Total Products"
      value={stats.totalProducts}
      color="blue"
    />
    <StatCard
      icon={Clock}
      title="Pending Orders"
      value={stats.pendingOrders}
      color="orange"
    />
    <StatCard
      icon={ShoppingBag}
      title="Total Orders"
      value={stats.totalOrders}
      color="purple"
    />
  </div>
);

// Recent Orders Table Component
const RecentOrdersTable = ({ orders }) => (
  <div className="bg-white rounded-lg border shadow-sm">
    <div className="p-6 border-b">
      <h2 className="text-xl font-semibold text-gray-900 mb-1">Recent Orders</h2>
      <p className="text-sm text-gray-600">Latest customer orders from your store</p>
    </div>
    
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Order ID
            </th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Customer
            </th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Product
            </th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Amount
            </th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-sm font-semibold text-gray-900">{order.id}</span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-sm text-gray-900">{order.customer}</span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-sm text-gray-900">{order.product}</span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="text-sm font-semibold text-gray-900">${order.amount}</span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <StatusBadge status={order.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    
    <div className="px-6 py-4 border-t bg-gray-50">
      <button className="text-sm text-blue-600 hover:text-blue-800 font-semibold transition-colors">
        View all orders →
      </button>
    </div>
  </div>
);

// Main Dashboard Content Component
const DashboardContent = ({ stats, orders }) => (
  <div className="flex-1 overflow-auto bg-gray-50">
    <div className="p-6">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard Overview</h1>
        <p className="text-gray-600">Welcome back! Here's what's happening with your phone gadget store today.</p>
      </div>

      {/* Stats Section */}
      <StatsOverview stats={stats} />

      {/* Recent Orders Section */}
      <RecentOrdersTable orders={orders} />
    </div>
  </div>
);

// Main Content Router Component
const MainContent = ({ stats, orders }) => {
  const navigate = useNavigate();
  
  const handleProductAdded = () => {
    navigate('/products');
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-50">
      <Routes>
        <Route path="/" element={<DashboardPage stats={stats} orders={orders} />} />
        <Route path="/dashboard" element={<DashboardPage stats={stats} orders={orders} />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/orders" element={<OrdersPage />} />
       
        <Route 
          path="/add-product" 
          element={<AddProductPage onProductAdded={handleProductAdded} />} 
        />
        <Route path="/settings" element={<SettingsPages />} />
      </Routes>
    </div>
  );
};
 const formatNotificationTime = (date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };
// ===== MAIN COMPONENT =====

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab = location.pathname.slice(1) || 'dashboard';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // ADD these new state variables for notifications
  const [notifications, setNotifications] = useState([]);
  const [lastOrderCount, setLastOrderCount] = useState(0);
  
  // Mock Data (Replace with Firestore data)
  const dashboardStats = {
    totalSales: 24580,
    totalProducts: 45,
    pendingOrders: 8,
    totalOrders: 127
  };

  const recentOrdersData = [
    { id: 'ORD-001', customer: 'John Doe', product: 'iPhone 15 Pro', amount: 999, status: 'pending' },
    { id: 'ORD-002', customer: 'Jane Smith', product: 'Samsung Galaxy S24', amount: 899, status: 'processing' },
    { id: 'ORD-003', customer: 'Mike Johnson', product: 'Phone Case', amount: 25, status: 'shipped' },
    { id: 'ORD-004', customer: 'Sarah Wilson', product: 'Wireless Charger', amount: 45, status: 'delivered' },
    { id: 'ORD-005', customer: 'Tom Brown', product: 'iPhone 14', amount: 799, status: 'pending' }
  ];

  // ADD this helper function at the component level
 

  // ADD function to create notification in database
  const createNotification = async (title, message, type = 'order', relatedId = null) => {
    try {
      await addDoc(collection(db, 'notifications'), {
        title,
        message,
        type,
        relatedId,
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  };

  // ADD function to mark notification as read
  const markNotificationAsRead = async (notificationId) => {
    try {
      const notificationRef = doc(db, 'notifications', notificationId);
      await updateDoc(notificationRef, {
        read: true,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // ADD function to mark all notifications as read
  const markAllNotificationsAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter(n => !n.read);
      const updatePromises = unreadNotifications.map(notification => 
        updateDoc(doc(db, 'notifications', notification.id), {
          read: true,
          updatedAt: serverTimestamp()
        })
      );
      await Promise.all(updatePromises);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  // ADD effect to load existing notifications
  useEffect(() => {
    const notificationsQuery = query(
      collection(db, 'notifications'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(notificationsQuery, (snapshot) => {
      const notificationsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setNotifications(notificationsData);
    }, (error) => {
      console.error('Error listening to notifications:', error);
    });

    return () => unsubscribe();
  }, []);

  // REPLACE the existing order monitoring effect with this updated version
  useEffect(() => {
    const ordersQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(ordersQuery, (snapshot) => {
      const currentOrderCount = snapshot.docs.length;
      
      // Check if this is not the initial load and we have new orders
      if (lastOrderCount > 0 && currentOrderCount > lastOrderCount) {
        const newOrdersCount = currentOrderCount - lastOrderCount;
        
        // Get the latest orders
        const latestOrders = snapshot.docs.slice(0, newOrdersCount).map(doc => {
          const data = doc.data();
          const customerName = `${data.shippingInfo?.firstName || ''} ${data.shippingInfo?.lastName || ''}`.trim() || 'Unknown Customer';
          
          return {
            id: doc.id,
            customerName,
            total: data.orderSummary?.total || 0,
            createdAt: data.createdAt?.toDate() || new Date()
          };
        });

        // Create notifications in database for new orders
        latestOrders.forEach(order => {
          createNotification(
            'New Order Received',
            `${order.customerName} placed an order worth ₦${order.total.toLocaleString()}`,
            'new_order',
            order.id
          );
        });

        // Show browser notification if permission is granted
        if (newOrdersCount === 1) {
          showBrowserNotification(
            'New Order Received!',
            `${latestOrders[0].customerName} placed an order worth ₦${latestOrders[0].total.toLocaleString()}`
          );
        } else {
          showBrowserNotification(
            'New Orders Received!',
            `${newOrdersCount} new orders received`
          );
        }
      }
      
      setLastOrderCount(currentOrderCount);
    }, (error) => {
      console.error('Error listening to orders:', error);
    });

    return () => unsubscribe();
  }, [lastOrderCount]);

  // ADD this effect to request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // ADD this helper function
  const showBrowserNotification = (title, body) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.ico', // Add your app icon path
        badge: '/favicon.ico',
      });
    }
  };

  // Event Handlers (keep existing ones and add new notification handlers)
  const handleTabChange = (tabId) => {
    navigate(`/${tabId}`);
  };

  const handleSidebarToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleSidebarClose = () => {
    setSidebarOpen(false);
  };

  // ADD notification event handlers
  const handleMarkAsRead = async (notificationId) => {
    await markNotificationAsRead(notificationId);
  };

  const handleClearAllNotifications = async () => {
    await markAllNotificationsAsRead();
  };

  // Render Main Layout
  return (
    <div className="flex h-screen bg-gray-100">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0">
        <Sidebar 
          activeTab={activeTab} 
          onTabChange={handleTabChange}
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
          onClearNotifications={handleClearAllNotifications}
        />
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 flex z-50 lg:hidden">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" 
            onClick={handleSidebarClose} 
          />
          
          {/* Sidebar */}
          <div className="relative flex-1 flex flex-col max-w-xs w-full">
            <div className="absolute top-0 right-0 -mr-12 pt-4">
              <button
                onClick={handleSidebarClose}
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full bg-white bg-opacity-20 hover:bg-opacity-30 transition-colors"
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>
            <Sidebar 
              activeTab={activeTab} 
              onTabChange={handleTabChange}
              onClose={handleSidebarClose}
              notifications={notifications}
              onMarkAsRead={handleMarkAsRead}
              onClearNotifications={handleClearAllNotifications}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col flex-1 overflow-hidden">
        {/* Mobile Header */}
        <MobileHeader 
          onMenuToggle={handleSidebarToggle}
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
          onClearNotifications={handleClearAllNotifications}
        />
        
        {/* Main Content with Router */}
        <MainContent 
          activeTab={activeTab}
          stats={dashboardStats} 
          orders={recentOrdersData} 
        />
      </div>
    </div>
  );
};

export default Dashboard;