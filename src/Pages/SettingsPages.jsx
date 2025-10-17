import React, { useState } from 'react';
import { 
  Settings, User, Store, Bell, Shield, CreditCard, Truck, 
  Mail, Phone, Save, Eye, EyeOff, Check, AlertCircle, Upload, X
} from 'lucide-react';

const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Profile Settings State
  const [profileData, setProfileData] = useState({
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@gadgetstore.com',
    phone: '+1 (555) 123-4567',
    avatar: null,
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Store Settings State
  const [storeData, setStoreData] = useState({
    storeName: 'TechGadgets Pro',
    description: 'Premium phone and gadget retailer',
    address: '123 Tech Street, Silicon Valley, CA 94000',
    website: 'https://techgadgetspro.com',
    businessEmail: 'info@techgadgetspro.com',
    businessPhone: '+1 (555) 987-6543',
    taxRate: '8.25',
    currency: 'USD',
    timezone: 'America/Los_Angeles'
  });

  // Notification Settings State
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: {
      newOrders: true,
      lowStock: true,
      customerMessages: false,
      dailyReports: true,
      weeklyReports: false
    },
    pushNotifications: {
      orderUpdates: true,
      systemAlerts: true,
      promotions: false
    },
    smsNotifications: {
      criticalAlerts: true,
      orderConfirmations: false
    }
  });

  // Payment Settings State
  const [paymentSettings, setPaymentSettings] = useState({
    acceptCreditCards: true,
    acceptPaypal: true,
    acceptApplePay: false,
    acceptGooglePay: false,
    acceptBankTransfer: true,
    processingFee: '2.9',
    minimumOrder: '10.00'
  });

  // Shipping Settings State
  const [shippingSettings, setShippingSettings] = useState({
    freeShippingThreshold: '50.00',
    standardShippingRate: '5.99',
    expressShippingRate: '15.99',
    internationalShipping: false,
    handlingTime: '1-2',
    returnPeriod: '30'
  });

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'store', label: 'Store Settings', icon: Store },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'payment', label: 'Payment', icon: CreditCard },
    { id: 'shipping', label: 'Shipping', icon: Truck },
    { id: 'security', label: 'Security', icon: Shield }
  ];

  const handleSave = async (section) => {
    setIsSaving(true);
    
    // Simulate API call
    setTimeout(() => {
      console.log(`Saving ${section} settings:`, getSectionData(section));
      setIsSaving(false);
      setSaveSuccess(true);
      
      setTimeout(() => setSaveSuccess(false), 2000);
    }, 1000);
  };

  const getSectionData = (section) => {
    switch (section) {
      case 'profile': return profileData;
      case 'store': return storeData;
      case 'notifications': return notificationSettings;
      case 'payment': return paymentSettings;
      case 'shipping': return shippingSettings;
      default: return {};
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setProfileData({ ...profileData, avatar: imageUrl });
    }
  };

  const InputField = ({ label, type = 'text', value, onChange, placeholder, required = false, error }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
          error ? 'border-red-300' : 'border-gray-300'
        }`}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
          <AlertCircle className="w-4 h-4" />
          {error}
        </p>
      )}
    </div>
  );

  const ToggleSwitch = ({ checked, onChange, label, description }) => (
    <div className="flex items-center justify-between p-4 border rounded-lg bg-white hover:bg-gray-50 transition-colors">
      <div className="flex-1">
        <div className="font-medium text-gray-900">{label}</div>
        {description && <div className="text-sm text-gray-600 mt-1">{description}</div>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          checked ? 'bg-blue-600' : 'bg-gray-200'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  const SaveButton = ({ onClick, section }) => (
    <button
      onClick={() => onClick(section)}
      disabled={isSaving}
      className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
    >
      {isSaving ? (
        <>
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
          Saving...
        </>
      ) : saveSuccess ? (
        <>
          <Check className="w-4 h-4" />
          Saved!
        </>
      ) : (
        <>
          <Save className="w-4 h-4" />
          Save Changes
        </>
      )}
    </button>
  );

  const updateNotificationSetting = (category, setting, value) => {
    setNotificationSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [setting]: value
      }
    }));
  };

  const updatePaymentSetting = (setting, value) => {
    setPaymentSettings(prev => ({
      ...prev,
      [setting]: value
    }));
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Profile Information</h2>
              
              {/* Avatar Upload */}
              <div className="mb-8">
                <label className="block text-sm font-medium text-gray-700 mb-3">Profile Picture</label>
                <div className="flex items-center gap-6">
                  <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center overflow-hidden border-2 border-gray-200">
                    {profileData.avatar ? (
                      <img src={profileData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-10 h-10 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="avatar-upload"
                    />
                    <label
                      htmlFor="avatar-upload"
                      className="bg-white border border-gray-300 px-4 py-2 rounded-md hover:bg-gray-50 cursor-pointer flex items-center gap-2 transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      Change Photo
                    </label>
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG or GIF (max. 2MB)</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField
                  label="First Name"
                  value={profileData.firstName}
                  onChange={(e) => setProfileData({ ...profileData, firstName: e.target.value })}
                  required
                />
                <InputField
                  label="Last Name"
                  value={profileData.lastName}
                  onChange={(e) => setProfileData({ ...profileData, lastName: e.target.value })}
                  required
                />
                <InputField
                  label="Email Address"
                  type="email"
                  value={profileData.email}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  required
                />
                <InputField
                  label="Phone Number"
                  type="tel"
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                />
              </div>
            </div>

            {/* Password Change */}
            <div className="border-t pt-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField
                  label="Current Password"
                  type="password"
                  value={profileData.currentPassword}
                  onChange={(e) => setProfileData({ ...profileData, currentPassword: e.target.value })}
                />
                <div></div>
                <div className="relative">
                  <InputField
                    label="New Password"
                    type={showPassword ? 'text' : 'password'}
                    value={profileData.newPassword}
                    onChange={(e) => setProfileData({ ...profileData, newPassword: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-9 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <InputField
                  label="Confirm New Password"
                  type="password"
                  value={profileData.confirmPassword}
                  onChange={(e) => setProfileData({ ...profileData, confirmPassword: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end pt-6 border-t">
              <SaveButton onClick={handleSave} section="profile" />
            </div>
          </div>
        );

      case 'store':
        return (
          <div className="space-y-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Store Settings</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Store Name"
                value={storeData.storeName}
                onChange={(e) => setStoreData({ ...storeData, storeName: e.target.value })}
                required
              />
              <InputField
                label="Business Email"
                type="email"
                value={storeData.businessEmail}
                onChange={(e) => setStoreData({ ...storeData, businessEmail: e.target.value })}
                required
              />
              <InputField
                label="Business Phone"
                type="tel"
                value={storeData.businessPhone}
                onChange={(e) => setStoreData({ ...storeData, businessPhone: e.target.value })}
              />
              <InputField
                label="Website"
                type="url"
                value={storeData.website}
                onChange={(e) => setStoreData({ ...storeData, website: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Store Description</label>
              <textarea
                value={storeData.description}
                onChange={(e) => setStoreData({ ...storeData, description: e.target.value })}
                rows={3}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Describe your store..."
              />
            </div>

            <InputField
              label="Business Address"
              value={storeData.address}
              onChange={(e) => setStoreData({ ...storeData, address: e.target.value })}
              placeholder="Full business address"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <InputField
                label="Tax Rate (%)"
                type="number"
                step="0.01"
                value={storeData.taxRate}
                onChange={(e) => setStoreData({ ...storeData, taxRate: e.target.value })}
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                <select
                  value={storeData.currency}
                  onChange={(e) => setStoreData({ ...storeData, currency: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="USD">USD - US Dollar</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - British Pound</option>
                  <option value="CAD">CAD - Canadian Dollar</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
                <select
                  value={storeData.timezone}
                  onChange={(e) => setStoreData({ ...storeData, timezone: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-6 border-t">
              <SaveButton onClick={handleSave} section="store" />
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Notification Preferences</h2>
            
            {/* Email Notifications */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Email Notifications
              </h3>
              <div className="space-y-3">
                <ToggleSwitch
                  checked={notificationSettings.emailNotifications.newOrders}
                  onChange={(checked) => updateNotificationSetting('emailNotifications', 'newOrders', checked)}
                  label="New Orders"
                  description="Get notified when customers place new orders"
                />
                <ToggleSwitch
                  checked={notificationSettings.emailNotifications.lowStock}
                  onChange={(checked) => updateNotificationSetting('emailNotifications', 'lowStock', checked)}
                  label="Low Stock Alerts"
                  description="Alert when products are running low on inventory"
                />
                <ToggleSwitch
                  checked={notificationSettings.emailNotifications.customerMessages}
                  onChange={(checked) => updateNotificationSetting('emailNotifications', 'customerMessages', checked)}
                  label="Customer Messages"
                  description="Notifications for new customer inquiries and messages"
                />
                <ToggleSwitch
                  checked={notificationSettings.emailNotifications.dailyReports}
                  onChange={(checked) => updateNotificationSetting('emailNotifications', 'dailyReports', checked)}
                  label="Daily Sales Reports"
                  description="Receive daily sales and performance summaries"
                />
              </div>
            </div>

            {/* Push Notifications */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Push Notifications
              </h3>
              <div className="space-y-3">
                <ToggleSwitch
                  checked={notificationSettings.pushNotifications.orderUpdates}
                  onChange={(checked) => updateNotificationSetting('pushNotifications', 'orderUpdates', checked)}
                  label="Order Status Updates"
                  description="Real-time notifications for order status changes"
                />
                <ToggleSwitch
                  checked={notificationSettings.pushNotifications.systemAlerts}
                  onChange={(checked) => updateNotificationSetting('pushNotifications', 'systemAlerts', checked)}
                  label="System Alerts"
                  description="Important system notifications and maintenance alerts"
                />
                <ToggleSwitch
                  checked={notificationSettings.pushNotifications.promotions}
                  onChange={(checked) => updateNotificationSetting('pushNotifications', 'promotions', checked)}
                  label="Promotional Updates"
                  description="Updates about new features and promotional opportunities"
                />
              </div>
            </div>

            {/* SMS Notifications */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Phone className="w-5 h-5" />
                SMS Notifications
              </h3>
              <div className="space-y-3">
                <ToggleSwitch
                  checked={notificationSettings.smsNotifications.criticalAlerts}
                  onChange={(checked) => updateNotificationSetting('smsNotifications', 'criticalAlerts', checked)}
                  label="Critical Security Alerts"
                  description="Only for urgent security issues and system failures"
                />
              </div>
            </div>

            <div className="flex justify-end pt-6 border-t">
              <SaveButton onClick={handleSave} section="notifications" />
            </div>
          </div>
        );

      case 'payment':
        return (
          <div className="space-y-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Payment Settings</h2>
            
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Accepted Payment Methods</h3>
              <div className="space-y-3">
                <ToggleSwitch
                  checked={paymentSettings.acceptCreditCards}
                  onChange={(checked) => updatePaymentSetting('acceptCreditCards', checked)}
                  label="Credit & Debit Cards"
                  description="Accept Visa, MasterCard, American Express, and Discover"
                />
                <ToggleSwitch
                  checked={paymentSettings.acceptPaypal}
                  onChange={(checked) => updatePaymentSetting('acceptPaypal', checked)}
                  label="PayPal"
                  description="Allow customers to pay with PayPal accounts"
                />
                <ToggleSwitch
                  checked={paymentSettings.acceptApplePay}
                  onChange={(checked) => updatePaymentSetting('acceptApplePay', checked)}
                  label="Apple Pay"
                  description="Enable Apple Pay for iOS and Safari users"
                />
                <ToggleSwitch
                  checked={paymentSettings.acceptGooglePay}
                  onChange={(checked) => updatePaymentSetting('acceptGooglePay', checked)}
                  label="Google Pay"
                  description="Accept Google Pay payments"
                />
                <ToggleSwitch
                  checked={paymentSettings.acceptBankTransfer}
                  onChange={(checked) => updatePaymentSetting('acceptBankTransfer', checked)}
                  label="Bank Transfer"
                  description="Accept direct bank transfers for large orders"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Processing Fee (%)"
                type="number"
                step="0.1"
                value={paymentSettings.processingFee}
                onChange={(e) => updatePaymentSetting('processingFee', e.target.value)}
                placeholder="2.9"
              />
              <InputField
                label="Minimum Order Amount ($)"
                type="number"
                step="0.01"
                value={paymentSettings.minimumOrder}
                onChange={(e) => updatePaymentSetting('minimumOrder', e.target.value)}
                placeholder="10.00"
              />
            </div>

            <div className="flex justify-end pt-6 border-t">
              <SaveButton onClick={handleSave} section="payment" />
            </div>
          </div>
        );

      case 'shipping':
        return (
          <div className="space-y-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Shipping Settings</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InputField
                label="Free Shipping Threshold ($)"
                type="number"
                step="0.01"
                value={shippingSettings.freeShippingThreshold}
                onChange={(e) => setShippingSettings({ ...shippingSettings, freeShippingThreshold: e.target.value })}
                placeholder="50.00"
              />
              <InputField
                label="Standard Shipping Rate ($)"
                type="number"
                step="0.01"
                value={shippingSettings.standardShippingRate}
                onChange={(e) => setShippingSettings({ ...shippingSettings, standardShippingRate: e.target.value })}
                placeholder="5.99"
              />
              <InputField
                label="Express Shipping Rate ($)"
                type="number"
                step="0.01"
                value={shippingSettings.expressShippingRate}
                onChange={(e) => setShippingSettings({ ...shippingSettings, expressShippingRate: e.target.value })}
                placeholder="15.99"
              />
              <InputField
                label="Handling Time"
                value={shippingSettings.handlingTime}
                onChange={(e) => setShippingSettings({ ...shippingSettings, handlingTime: e.target.value })}
                placeholder="1-2 business days"
              />
              <InputField
                label="Return Period (days)"
                type="number"
                value={shippingSettings.returnPeriod}
                onChange={(e) => setShippingSettings({ ...shippingSettings, returnPeriod: e.target.value })}
                placeholder="30"
              />
            </div>

            <div className="pt-4">
              <ToggleSwitch
                checked={shippingSettings.internationalShipping}
                onChange={(checked) => setShippingSettings({ ...shippingSettings, internationalShipping: checked })}
                label="International Shipping"
                description="Enable shipping to international destinations (additional rates may apply)"
              />
            </div>

            <div className="flex justify-end pt-6 border-t">
              <SaveButton onClick={handleSave} section="shipping" />
            </div>
          </div>
        );

      case 'security':
        return (
          <div className="space-y-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Security Settings</h2>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-3">
                <Shield className="w-6 h-6 text-blue-600" />
                <h3 className="text-lg font-semibold text-blue-900">Two-Factor Authentication</h3>
              </div>
              <p className="text-blue-800 mb-4">
                Add an extra layer of security to your account by requiring a verification code in addition to your password.
              </p>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                Enable Two-Factor Authentication
              </button>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Login Activity</h3>
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                    <div>
                      <div className="font-medium text-gray-900">Current Session - Chrome on Windows</div>
                      <div className="text-sm text-gray-600">IP: 192.168.1.100 • Location: San Francisco, CA</div>
                    </div>
                    <div className="text-sm text-green-600 font-medium">Active Now</div>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                    <div>
                      <div className="font-medium text-gray-900">Mobile App - iOS</div>
                      <div className="text-sm text-gray-600">IP: 192.168.1.105 • Location: San Francisco, CA</div>
                    </div>
                    <div className="text-sm text-gray-500">2 hours ago</div>
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-gray-900">Safari on MacBook</div>
                      <div className="text-sm text-gray-600">IP: 192.168.1.102 • Location: San Francisco, CA</div>
                    </div>
                    <div className="text-sm text-gray-500">3 days ago</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-red-900 mb-2">Danger Zone</h3>
              <p className="text-red-800 mb-4">
                These actions cannot be undone. Please proceed with caution.
              </p>
              <button className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors">
                Sign Out All Other Devices
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <Settings className="w-8 h-8" />
            Settings
          </h1>
          <p className="text-gray-600">Manage your store preferences and account settings</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:w-72">
            <div className="bg-white rounded-lg border shadow-sm sticky top-6">
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold text-gray-900">Settings Menu</h2>
              </div>
              <nav className="p-3">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all ${
                        activeTab === tab.id
                          ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600 font-medium'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <Icon className="w-5 h-5 flex-shrink-0" />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            <div className="bg-white rounded-lg border shadow-sm p-8">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;