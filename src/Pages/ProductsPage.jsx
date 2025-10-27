import React, { useState, useEffect } from 'react';
import { Package, Plus, Edit3, Trash2, Search, Filter, Loader2 } from 'lucide-react';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../Firebase/Firebase'; // Adjust path as needed
import { useNavigate } from 'react-router-dom';

const ProductPage = ({ onAddProduct, refreshTrigger }) => {
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

const [products, setProducts] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState('');

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'smartphones', label: 'Smartphones' },
    { value: 'smartwatches', label: 'Smartwatches' },
    { value: 'tablets', label: 'Tablets' },
    {
      value: 'games',
      label: 'Games'
    },
    {
      values: 'sounds',
      label: 'Sounds'
    },
    {
      value: 'laptops',
      label: 'Laptops'
    },
    {
      value: 'home_appliances',
      label: 'Home Appliances'
    }
  ];

  // Filter products based on search and category
 // REPLACE the existing filteredProducts logic:
const filteredProducts = products.filter(product => {
  const searchableText = `${product.name || ''} ${product.description || ''} ${product.brand || ''}`.toLowerCase();
  const matchesSearch = searchableText.includes(searchTerm.toLowerCase());
  const matchesCategory = filterCategory === 'all' || product.category === filterCategory;
  return matchesSearch && matchesCategory;
});

  const StatusBadge = ({ status, stock }) => {
  if (stock === 0) {
    return (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
        Out of Stock
      </span>
    );
  }
  
  const statusClasses = {
    active: 'bg-green-100 text-green-800',
    inactive: 'bg-gray-100 text-gray-800'
  };

  // Handle undefined/null status
  if (!status) {
    return (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        Inactive
      </span>
    );
  }

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusClasses[status]}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

  const StockIndicator = ({ stock }) => {
    let colorClass = 'text-green-600';
    if (stock === 0) colorClass = 'text-red-600';
    else if (stock < 10) colorClass = 'text-orange-600';

    return (
      <span className={`font-medium ${colorClass}`}>
        {stock}
      </span>
    );
  };

  const ProductModal = ({ isOpen, onClose, product = null }) => {
    const [formData, setFormData] = useState({
      name: product?.name || '',
      category: product?.category || 'smartphones',
      price: product?.price || '',
      stock: product?.stockQuantity || '',
      description: product?.description || '',
      status: product?.status || 'active'
    });

   const handleSubmit = async () => {
  // Basic validation
  if (!formData.name.trim() || !formData.price || !formData.stock) {
    alert('Please fill in all required fields');
    return;
  }

  try {
    if (product) {
      // Update existing product in Firestore
      const productRef = doc(db, 'products', product.id);
      const updateData = {
        ...formData,
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock),
        updatedAt: new Date()
      };
      
      await updateDoc(productRef, updateData);
      
      // Update local state
      setProducts(prev => prev.map(p => 
        p.id === product.id 
          ? { ...p, ...updateData }
          : p
      ));
      
      alert('Product updated successfully!');
    } else {
      // For adding new products, you'd use the existing add product page
      alert('Use the Add Product page to create new products');
    }
    
    onClose();
    setFormData({ name: '', category: 'smartphones', price: '', stock: '', description: '', status: 'active' });
  } catch (err) {
    console.error('Error updating product:', err);
    alert('Failed to update product');
  }
};

    if (!isOpen) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
          <h2 className="text-lg font-semibold mb-4">
            {product ? 'Edit Product' : 'Add New Product'}
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter product name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="smartphones">Smartphones</option>
                <option value="accessory">Accessory</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({...formData, price: e.target.value})}
                  className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stock
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={(e) => setFormData({...formData, stock: e.target.value})}
                  className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows={3}
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter product description"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          <div className="flex gap-3 pt-4">
  <button
    type="button"
    onClick={onClose}
    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
  >
    Cancel
  </button>
  <button
    type="button"
    onClick={handleSubmit}
    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
  >
    {product ? 'Update Product' : 'Add Product'}
  </button>
</div>
          </div>
        </div>
      </div>
    );
  };

const handleDelete = async (productId) => {
  if (window.confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
    try {
      // Delete from Firestore
      await deleteDoc(doc(db, 'products', productId));
      
      // Update local state
      setProducts(prev => prev.filter(p => p.id !== productId));
      
      alert('Product deleted successfully!');
    } catch (err) {
      console.error('Error deleting product:', err);
      alert('Failed to delete product');
    }
  }
};

  const handleEdit = (product) => {
  // Navigate to AddProductPage with product data for editing
  navigate('/add-product', { state: { editProduct: product } });
};

  const handleModalClose = () => {
    setShowAddModal(false);
    setEditingProduct(null);
  };
  const handleRefresh = () => {2
  setRefreshKey(prev => prev + 1);
};

  // Fetch products from Firestore
// useEffect(() => {
//   const fetchProducts = async () => {
//     try {
//       setLoading(true);
//       const querySnapshot = await getDocs(collection(db, 'products'));
//       const productsData = [];
      
//       querySnapshot.forEach((doc) => {
//         productsData.push({
//           id: doc.id,
//           ...doc.data()
//         });
//       });
      
//       setProducts(productsData);
//     } catch (err) {
//       console.error('Error fetching products:', err);
//       setError('Failed to load products');
//     } finally {
//       setLoading(false);
//     }
//   };

//   fetchProducts();
// }, []);
useEffect(() => {
  const fetchProducts = async () => {
    // ... existing code
     try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'products'));
      const productsData = [];
      
      querySnapshot.forEach((doc) => {
        productsData.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setProducts(productsData);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  fetchProducts();
}, [refreshTrigger]); // Add refreshTrigger here

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Products</h1>
              <p className="text-gray-600">Manage your phone gadget inventory</p>
            </div>
          <button
  onClick={() => navigate('/add-product')}
  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
>
  <Plus className="w-4 h-4" />
  Add Product
</button>
          </div>

          {/* Search and Filter Bar */}
          <div className="bg-white rounded-lg border shadow-sm p-4 flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="border rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {categories.map(category => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
                {loading && (
  <div className="flex items-center justify-center py-12">
    <Loader2 className="w-8 h-8 animate-spin text-blue-600 mr-2" />
    <span className="text-gray-600">Loading products...</span>
  </div>
)}

{error && (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
    <p className="text-red-600">{error}</p>
    <button 
      onClick={() => window.location.reload()}
      className="mt-2 text-red-700 underline hover:no-underline"
    >
      Retry
    </button>
  </div>
)}


        {/* Products Grid */}
        {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <div key={product.id} className="bg-white rounded-lg border shadow-sm overflow-hidden">
              {/* Product Image */}
              <div className="h-48 bg-gray-100 flex items-center justify-center overflow-hidden">
  {product.images && product.images.length > 0 ? (
    <img 
      src={product.images[0].data || product.images[0].url} 
      alt={product.name}
      className="w-full h-full object-cover"
    />
  ) : (
    <Package className="w-16 h-16 text-gray-400" />
  )}
</div>
              
              {/* Product Details */}
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 text-lg">{product.name}</h3>
                  <StatusBadge status={product.status} stock={product.stock} />
                </div>
                
                <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                  {product.description}
                </p>
                
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl font-bold text-green-600">
  ₦{product.price ? product.price.toLocaleString() : '0'}
</span>
                  <div className="text-sm text-gray-600">
                    Stock: <StockIndicator stock={product.stockQuantity} />
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(product)}
                    className="flex-1 bg-blue-50 text-blue-600 py-2 px-3 rounded-md hover:bg-blue-100 transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="bg-red-50 text-red-600 py-2 px-3 rounded-md hover:bg-red-100 transition-colors flex items-center justify-center"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        )}


        {/* Empty State */}
        {filteredProducts.length === 0 && (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || filterCategory !== 'all' 
                ? 'Try adjusting your search or filter criteria'
                : 'Get started by adding your first product'
              }
            </p>
            {!searchTerm && filterCategory === 'all' && (
             <button
  onClick={() => navigate('/add-product')}
  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
>
  Add Your First Product
</button>
            )}
          </div>
        )}

        {/* Add/Edit Product Modal */}
        <ProductModal
          isOpen={showAddModal}
          onClose={handleModalClose}
          product={editingProduct}
        />
      </div>
    </div>
  );
};

export default ProductPage;