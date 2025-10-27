import { useState, useRef, useEffect } from 'react';
import {
  Upload, X, Plus, Minus, Save, Eye, Star,
  Smartphone, Camera, Battery, Cpu, HardDrive, Monitor,
  AlertCircle, Loader2
} from 'lucide-react';
import { updateDoc, doc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '../Firebase/Firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// --- Utility Functions ---
const getDefaultSpecifications = (category) => {
  const specTemplates = {
     smartphones: {
      display: { size: '', resolution: '' },
      processor: { brand: '', model: '' },
      memory: { ram: '', storage: '' },
      camera: { rear: '', front: '' },
      battery: { capacity: '' },
      security: { faceRecognition: false, fingerprint: false, voiceRecognition: false }, // ADD THIS LINE
      os: { name: '', version: '' }
    },
    tablets: {
  display: { size: '', resolution: '' },
  processor: { brand: '', model: '' },
  memory: { ram: '', storage: '' },
  battery: { capacity: '' },
  security: { faceRecognition: false, fingerprint: false, voiceRecognition: false, none: false },
  os: { name: '', version: '' }
},
   laptop: {
  display: { size: '', resolution: '' },
  processor: { brand: '', model: '', core: '' },
  memory: { ram: '', storage: '' },
  battery: { capacity: '' },
  features: { touchScreen: false, keyboardBacklight: false, waterResistance: false },
  graphics: { brand: '', model: '' },
  os: { name: '', version: '' }
},
   smartwatches: {
  display: { size: '', type: '' },
  battery: { capacity: '', batteryLife: '' },
  charging: { wireless: false, wired: false },
  waterResistance: false,
  sensors: { heartRate: false, gps: false },
  os: { name: '', version: '' }
},
    games: {
      platform: { console: '', type: '' },
      genre: { primary: '' },
      rating: { esrb: '' }
    },
    sounds: {
      connectivity: { type: '' },
      battery: { capacity: '' },
      features: { primary: '' }
    },
    home_appliances: {
      power: { wattage: '', voltage: '' },
      capacity: { value: '' },
      features: { primary: '' }
    }
  };
  return specTemplates[category] || specTemplates.smartphones;
};



const formatPriceWithCommas = (value) => {
  if (!value) return '';
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

const removePriceCommas = (value) => value.replace(/,/g, '');

// --- Main Component ---
export default function AddProductPage({ onProductAdded }) {
  const location = useLocation();
  const navigate = useNavigate();
  const editProduct = location.state?.editProduct;
  const isEditing = !!editProduct;

  const [productData, setProductData] = useState({
    name: editProduct?.name || '',
    brand: editProduct?.brand || '',
    model: editProduct?.model || '',
    price: editProduct?.price || '',
    originalPrice: editProduct?.originalPrice || '',
    category: editProduct?.category || 'smartphones',
    subcategory: editProduct?.subcategory || '',
    description: editProduct?.description || '',
    shortDescription: editProduct?.shortDescription || '',
    inStock: editProduct?.inStock !== undefined ? editProduct.inStock : true,
    stockQuantity: editProduct?.stockQuantity || '',
    sku: editProduct?.sku || '',
    colors: editProduct?.colors || [],
    storageOptions: editProduct?.storageOptions || [{ capacity: '', price: '' }],
    specifications: editProduct?.specifications || getDefaultSpecifications(editProduct?.category || 'smartphones'),
    features: editProduct?.features || [''],
    warranty: editProduct?.warranty || '',
    boxContents: editProduct?.boxContents || [''],
    metaTags: editProduct?.metaTags || { title: '', description: '', keywords: '' }
  });

  const [images, setImages] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [imageError, setImageError] = useState('');
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (editProduct?.images) {
      const existingImages = editProduct.images.map((img, index) => ({
        id: Date.now() + index,
        preview: img.data || img.url,
        name: img.name || `image-${index + 1}`,
        isExisting: true,
        data: img.data || img.url
      }));
      setImages(existingImages);
    }
  }, [editProduct]);

  // --- Handlers ---
  const handleInputChange = (field, value, nested = null, index = null) => {
    setProductData(prev => {
      if (nested && index !== null) {
        return {
          ...prev,
          [field]: prev[field].map((item, i) =>
            i === index ? { ...item, [nested]: value } : item
          )
        };
      } else if (nested) {
        return {
          ...prev,
          [field]: {
            ...prev[field],
            [nested]: value
          }
        };
      } else {
        return {
          ...prev,
          [field]: value
        };
      }
    });
  };

  const handleSpecChange = (category, field, value) => {
    setProductData(prev => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [category]: {
          ...prev.specifications[category],
          [field]: value
        }
      }
    }));
  };

  const addArrayItem = (field, defaultValue = '') => {
    setProductData(prev => ({
      ...prev,
      [field]: [...prev[field], typeof defaultValue === 'object' ? { ...defaultValue } : defaultValue]
    }));
  };

  const removeArrayItem = (field, index) => {
    setProductData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  const updateArrayItem = (field, index, value, subField = null) => {
    setProductData(prev => ({
      ...prev,
      [field]: prev[field].map((item, i) =>
        i === index
          ? subField ? { ...item, [subField]: value } : value
          : item
      )
    }));
  };

  const convertImagesToBase64 = async (imageFiles) => {
    const base64Images = [];
    for (let i = 0; i < imageFiles.length; i++) {
      const image = imageFiles[i];
      const base64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(image.file);
      });
      base64Images.push({
        data: base64,
        name: image.name,
        isPrimary: i === 0,
        size: image.file.size
      });
      setUploadProgress(((i + 1) / imageFiles.length) * 50);
    }
    return base64Images;
  };

  const handleImageUpload = (files) => {
    setImageError('');
    const fileArray = Array.from(files);
    const currentImageCount = images.length;
    const totalAfterUpload = currentImageCount + fileArray.length;
    if (totalAfterUpload > 5) {
      setImageError(`Cannot upload ${fileArray.length} images. Maximum 5 images allowed. You currently have ${currentImageCount} images.`);
      return;
    }
    const newImages = fileArray.map(file => ({
      id: Date.now() + Math.random(),
      file,
      preview: URL.createObjectURL(file),
      name: file.name
    }));
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (id) => {
    setImages(prev => {
      const newImages = prev.filter(img => img.id !== id);
      if (newImages.length <= 5) setImageError('');
      return newImages;
    });
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageUpload(e.dataTransfer.files);
    }
  };

  // --- Form Submission ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length < 1) {
      setImageError('Please upload at least 1 images');
      return;
    }
    if (images.length > 5) {
      setImageError('Please remove some images. Maximum 5 images allowed');
      return;
    }
    setIsUploading(true);
    setUploadError('');
    setUploadProgress(0);
    try {
      const newImages = images.filter(img => !img.isExisting);
      const existingImages = images.filter(img => img.isExisting);
      let processedImages = [];
      if (newImages.length > 0) {
        const base64Images = await convertImagesToBase64(newImages);
        processedImages = [...processedImages, ...base64Images];
      }
      if (existingImages.length > 0) {
        const existingImagesData = existingImages.map((img, index) => ({
          data: img.data,
          name: img.name,
          isPrimary: processedImages.length === 0 && index === 0,
          size: img.size || 0
        }));
        processedImages = [...existingImagesData, ...processedImages];
      }
      setUploadProgress(70);
      const productDataForFirestore = {
        ...productData,
        images: processedImages,
        price: parseFloat(productData.price) || 0,
        originalPrice: parseFloat(productData.originalPrice) || 0,
        stockQuantity: parseInt(productData.stockQuantity) || 0,
        updatedAt: serverTimestamp(),
        slug: productData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      };
      if (!isEditing) {
        productDataForFirestore.createdAt = serverTimestamp();
        productDataForFirestore.isActive = true;
      }
      setUploadProgress(90);
      if (isEditing) {
        const productRef = doc(db, 'products', editProduct.id);
        await updateDoc(productRef, productDataForFirestore);
        toast.success('Product updated successfully!');
      } else {
        const docRef = await addDoc(collection(db, 'products'), productDataForFirestore);
        toast.success(`Product added successfully! Document ID: ${docRef.id}`);
      }
      setUploadProgress(100);
      if (onProductAdded) onProductAdded();
      navigate('/products');
    } catch (error) {
      setUploadError(`Failed to ${isEditing ? 'update' : 'add'} product: ${error.message}`);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleCategoryChange = (newCategory) => {
    setProductData(prev => ({
      ...prev,
      category: newCategory,
      subcategory: '',
      specifications: getDefaultSpecifications(newCategory)
    }));
  };

  // --- Category Hierarchy ---
const categoryHierarchy = {
  smartphones: {
    label: 'SmartPhones',
    subcategories: {
      iphone_17: "iPhone 17 series",
      iphone_16: "iPhone 16 series",
      iphone_15: "iPhone 15 series",
      iphone_14: "iPhone 14 series",
      iphone_13: "iPhone 13 series",
      iphone_12: "iPhone 12 series",
      iphone_11: "iPhone 11 series",
      samsung: "Samsung",
      tecno: "Tecno",
      itel: "Itel",
      infinix: "Infinix",
      redmi: "Redmi",
      oppo: "Oppo"
    }
  },
  smartwatches: {
    label: 'Smartwatches',
    subcategories: {
      iwatch: "iWatch",
      android: "Android"
    }
  },
  tablets: {
    label: 'Tablets',
    subcategories: {
      ipad: "iPad",
      android: "Android"
    }
  },
  games: {
    label: 'Games',
    subcategories: {
      playstation: "Play Station",
      xbox: "Xbox",
      nintendo_switch: "Nintendo Switch",
      Game_disc: "Game Disc",
      gaming_headsets: "Gaming Headsets"
    }
  },
  sounds: {
    label: 'Sounds',
    subcategories: {
      boombox: "Boombox",
      earbuds: "Earbuds",
      headphones: "Headphones",
      portable_speakers: "Portable Speakers",
      bluetooth_speakers: "Bluetooth Speakers",
      microphones: "Microphones"
    }
  },
  laptops: {
    label: 'Laptops',
    subcategories: {
      macbook: "Mac Book",
      windows: "Windows"
    }
  },
  home_appliances: {
    label: 'Home Appliances',
    subcategories: {
      kitchen: "Kitchen Appliances",
      home: "Home Appliances",
      power: "Power Appliances",
      entertainment: "Entertainment Appliances"
    }
  }
};

  // --- Render ---
  if (previewMode) {
    return <ProductPreview productData={productData} images={images} onBack={() => setPreviewMode(false)} />;
  }

  return (
   <div className="max-w-6xl mx-auto p-6 bg-gray-50 min-h-screen">
  <ToastContainer 
    position="top-right"
    autoClose={3000}
    hideProgressBar={false}
    closeOnClick
    pauseOnHover
    theme="light"
  />
      <div className="bg-white rounded-lg shadow-lg p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 pb-4 border-b">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              {isEditing ? 'Edit Product' : 'Add New Phone Product'}
            </h1>
            <p className="text-gray-600">
              {isEditing ? 'Update your product details' : 'Fill in the details to add a new phone gadget to your store'}
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={() => setPreviewMode(true)}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition flex items-center space-x-2"
            >
              <Eye size={16} />
              <span>Preview</span>
            </button>
            <button
              type="submit"
              form="product-form"
              disabled={isUploading}
              className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>{isEditing ? 'Update Product' : 'Save Product'}</span>
                </>
              )}
            </button>
          </div>
        </div>
        {/* Upload Progress */}
        {isUploading && (
          <div className="mb-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-700">Uploading Product...</span>
                <span className="text-sm text-blue-600">{Math.round(uploadProgress)}%</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
        {/* Upload Error */}
        {uploadError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 flex items-center">
            <AlertCircle size={16} className="mr-2 flex-shrink-0" />
            {uploadError}
          </div>
        )}
        <form id="product-form" onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4 text-gray-800">Basic Information</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={productData.name}
                      onChange={e => handleInputChange('name', e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="iPhone 15 Pro Max"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Brand *</label>
                      <input
                        type="text"
                        required
                        value={productData.brand}
                        onChange={e => handleInputChange('brand', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Apple"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
                      <input
                        type="text"
                        value={productData.model}
                        onChange={e => handleInputChange('model', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="A3108"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                    <select
                      required
                      value={productData.category}
                      onChange={e => handleCategoryChange(e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {Object.entries(categoryHierarchy).map(([key, category]) => (
                        <option key={key} value={key}>{category.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Subcategory *</label>
                    <select
                      required
                      value={productData.subcategory}
                      onChange={e => handleInputChange('subcategory', e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select subcategory</option>
                      {categoryHierarchy[productData.category]?.subcategories &&
                        Object.entries(categoryHierarchy[productData.category].subcategories).map(([key, label]) => (
                          <option key={key} value={key}>{label}</option>
                        ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Price(₦) *</label>
                      <input
                        type="text"
                        required
                        value={formatPriceWithCommas(productData.price)}
                        onChange={e => {
                          const rawValue = removePriceCommas(e.target.value);
                          if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
                            handleInputChange('price', rawValue);
                          }
                        }}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="999.00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Original Price (₦)</label>
                      <input
                        type="text"
                        value={formatPriceWithCommas(productData.originalPrice)}
                        onChange={e => {
                          const rawValue = removePriceCommas(e.target.value);
                          if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
                            handleInputChange('originalPrice', rawValue);
                          }
                        }}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="1,199.00"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
                      <input
                        type="text"
                        value={productData.sku}
                        onChange={e => handleInputChange('sku', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="PHONE-001"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity</label>
                      <input
                        type="number"
                        value={productData.stockQuantity}
                        onChange={e => handleInputChange('stockQuantity', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="50"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="inStock"
                      checked={productData.inStock}
                      onChange={e => handleInputChange('inStock', e.target.checked)}
                      className="w-4 h-4 text-blue-600"
                    />
                    <label htmlFor="inStock" className="text-sm text-gray-700">In Stock</label>
                  </div>
                </div>
              </div>
              {/* Colors ############## */}
            
<div>
  <h4 className="font-medium text-gray-800 mb-3">Available Colors</h4>
  <p className="text-sm text-gray-600 mb-3">Select available colors for this product</p>
  <div className="flex flex-wrap gap-3">
    {[
      { name: 'Black', hex: '#000000' },
      { name: 'White', hex: '#FFFFFF' },
      { name: 'Blue', hex: '#3B82F6' },
      { name: 'Red', hex: '#EF4444' },
      { name: 'Green', hex: '#10B981' },
      { name: 'Purple', hex: '#8B5CF6' },
      { name: 'Gold', hex: '#F59E0B' },
      { name: 'Silver', hex: '#9CA3AF' },
      { name: 'Pink', hex: '#EC4899' },
      { name: 'Gray', hex: '#6B7280' }
    ].map((color, index) => {
      const isSelected = productData.colors.some(c => c.hex === color.hex);
      return (
        <button
          key={index}
          type="button"
          onClick={() => {
            if (isSelected) {
              // Remove color
              setProductData(prev => ({
                ...prev,
                colors: prev.colors.filter(c => c.hex !== color.hex)
              }));
            } else {
              // Add color
              setProductData(prev => ({
                ...prev,
                colors: [...prev.colors, { name: color.name, hex: color.hex }]
              }));
            }
          }}
          className={`relative w-12 h-12 rounded-full border-4 transition-all ${
            isSelected ? 'border-blue-500 scale-110' : 'border-gray-300 hover:border-gray-400'
          }`}
          style={{ backgroundColor: color.hex }}
          title={color.name}
        >
          {isSelected && (
            <div className="absolute inset-0 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white drop-shadow-lg"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
          )}
        </button>
      );
    })}
  </div>
  {productData.colors.length > 0 && (
    <div className="mt-3 text-sm text-gray-600">
      Selected: {productData.colors.map(c => c.name).join(', ')}
    </div>
  )}
</div>

            </div>
            {/* Image Upload */}

            <div>
              <h3 className="text-lg font-semibold mb-4 text-gray-800">Product Images</h3>
              <p className="text-sm text-gray-600 mb-4">Upload 1-5 images (required)</p>
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-600">
                  Images: {images.length}/5
                </span>
                {images.length < 1 && (
                  <span className="text-sm text-red-500 flex items-center">
                    <AlertCircle size={14} className="mr-1" />
                    Need {1 - images.length} more
                  </span>
                )}
              </div>
              {imageError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex items-center">
                  <AlertCircle size={16} className="mr-2 flex-shrink-0" />
                  {imageError}
                </div>
              )}
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'} ${images.length >= 5 ? 'opacity-50 pointer-events-none' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <Upload size={48} className="mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600 mb-4">
                  {images.length >= 5 ? (
                    'Maximum images reached'
                  ) : (
                    <>
                      Drag and drop images here, or
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-blue-500 hover:text-blue-600 ml-1"
                        disabled={images.length >= 5}
                      >
                        browse files
                      </button>
                    </>
                  )}
                </p>
                <p className="text-sm text-gray-500">
                  PNG, JPG, WEBP up to 5MB each
                  {images.length < 5 && ` (${5 - images.length} more allowed)`}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={e => handleImageUpload(e.target.files)}
                  className="hidden"
                  disabled={images.length >= 5}
                />
              </div>
              {images.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-4">
                  {images.map((image) => (
                    <div key={image.id} className="relative group">
                      <img
                        src={image.preview}
                        alt={image.name}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(image.id)}
                        className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {/* Smartphone-Specific Fields */}
              <div>

{productData.category === 'smartphones' && (
  <div className="space-y-6 border-t pt-6">
    <h3 className="text-lg font-semibold text-gray-800">Smartphone Specifications</h3>
    
    {/* Storage (RAM and ROM) */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Storage</h4>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">RAM</label>
          <select
            value={productData.specifications?.memory?.ram || ''}
            onChange={e => handleSpecChange('memory', 'ram', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select RAM</option>
            <option value="2GB">2GB</option>
            <option value="3GB">3GB</option>
            <option value="4GB">4GB</option>
            <option value="6GB">6GB</option>
            <option value="8GB">8GB</option>
            <option value="12GB">12GB</option>
            <option value="16GB">16GB</option>
            <option value="18GB">18GB</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ROM (Storage)</label>
          <select
            value={productData.specifications?.memory?.storage || ''}
            onChange={e => handleSpecChange('memory', 'storage', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Storage</option>
            <option value="32GB">32GB</option>
            <option value="64GB">64GB</option>
            <option value="128GB">128GB</option>
            <option value="256GB">256GB</option>
            <option value="512GB">512GB</option>
            <option value="1TB">1TB</option>
          </select>
        </div>
      </div>
    </div>

    {/* Battery Capacity */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Battery Capacity</h4>
      <div className="grid grid-cols-2 gap-4">
        <select
          value={productData.specifications?.battery?.capacity || ''}
          onChange={e => handleSpecChange('battery', 'capacity', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Select Battery Capacity</option>
          <option value="3000mAh">3000mAh</option>
          <option value="4000mAh">4000mAh</option>
          <option value="4500mAh">4500mAh</option>
          <option value="5000mAh">5000mAh</option>
          <option value="5500mAh">5500mAh</option>
          <option value="6000mAh">6000mAh</option>
          <option value="6500mAh">6500mAh</option>
          <option value="7000mAh">7000mAh</option>
        </select>
      </div>
    </div>

    {/* Security Features */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Security Features</h4>
      <div className="space-y-3">
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="faceRecognition"
            checked={productData.specifications?.security?.faceRecognition || false}
            onChange={e => handleSpecChange('security', 'faceRecognition', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="faceRecognition" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Face Recognition
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="fingerprint"
            checked={productData.specifications?.security?.fingerprint || false}
            onChange={e => handleSpecChange('security', 'fingerprint', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="fingerprint" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Fingerprint Scanner
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="voiceRecognition"
            checked={productData.specifications?.security?.voiceRecognition || false}
            onChange={e => handleSpecChange('security', 'voiceRecognition', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="voiceRecognition" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Voice Recognition
          </label>
        </div>
      </div>
    </div>
  </div>
)}
              </div>
              {/* Smartwatch-Specific Fields */}
<div>
{productData.category === 'smartwatches' && (
  <div className="space-y-6 border-t pt-6">
    <h3 className="text-lg font-semibold text-gray-800">Smartwatch Specifications</h3>
    
    {/* Battery Capacity */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Battery Capacity</h4>
      <div className="grid grid-cols-2 gap-4">
        <select
          value={productData.specifications?.battery?.capacity || ''}
          onChange={e => handleSpecChange('battery', 'capacity', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Select Battery Capacity</option>
          <option value="200mAh">200mAh</option>
          <option value="250mAh">250mAh</option>
          <option value="300mAh">300mAh</option>
          <option value="350mAh">350mAh</option>
          <option value="400mAh">400mAh</option>
          <option value="450mAh">450mAh</option>
          <option value="500mAh">500mAh</option>
        </select>
      </div>
    </div>

    {/* Charging Methods */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Charging Methods</h4>
      <div className="space-y-3">
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="wireless"
            checked={productData.specifications?.charging?.wireless || false}
            onChange={e => handleSpecChange('charging', 'wireless', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="wireless" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Wireless Charging
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="wired"
            checked={productData.specifications?.charging?.wired || false}
            onChange={e => handleSpecChange('charging', 'wired', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="wired" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Wired Charging
          </label>
        </div>
      </div>
    </div>

    {/* Water Resistance */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Water Resistance</h4>
      <div className="space-y-3">
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="radio"
            id="waterResistanceYes"
            name="waterResistance"
            checked={productData.specifications?.waterResistance === true}
            onChange={() => handleSpecChange('waterResistance', '', true)}
            className="w-5 h-5 text-blue-600 focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="waterResistanceYes" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Yes
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="radio"
            id="waterResistanceNo"
            name="waterResistance"
            checked={productData.specifications?.waterResistance === false}
            onChange={() => handleSpecChange('waterResistance', '', false)}
            className="w-5 h-5 text-blue-600 focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="waterResistanceNo" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            No
          </label>
        </div>
      </div>
    </div>
  </div>
)}
</div>

{/* Tablet-Specific Fields */}
<div>
{productData.category === 'tablets' && (
  <div className="space-y-6 border-t pt-6">
    <h3 className="text-lg font-semibold text-gray-800">Tablet Specifications</h3>
    
    {/* Storage (RAM and ROM) */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Storage</h4>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">RAM</label>
          <select
            value={productData.specifications?.memory?.ram || ''}
            onChange={e => handleSpecChange('memory', 'ram', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select RAM</option>
            <option value="2GB">2GB</option>
            <option value="3GB">3GB</option>
            <option value="4GB">4GB</option>
            <option value="6GB">6GB</option>
            <option value="8GB">8GB</option>
            <option value="12GB">12GB</option>
            <option value="16GB">16GB</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ROM (Storage)</label>
          <select
            value={productData.specifications?.memory?.storage || ''}
            onChange={e => handleSpecChange('memory', 'storage', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Storage</option>
            <option value="32GB">32GB</option>
            <option value="64GB">64GB</option>
            <option value="128GB">128GB</option>
            <option value="256GB">256GB</option>
            <option value="512GB">512GB</option>
            <option value="1TB">1TB</option>
          </select>
        </div>
      </div>
    </div>

    {/* Battery Capacity */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Battery Capacity</h4>
      <div className="grid grid-cols-2 gap-4">
        <select
          value={productData.specifications?.battery?.capacity || ''}
          onChange={e => handleSpecChange('battery', 'capacity', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Select Battery Capacity</option>
          <option value="5000mAh">5000mAh</option>
          <option value="6000mAh">6000mAh</option>
          <option value="7000mAh">7000mAh</option>
          <option value="8000mAh">8000mAh</option>
          <option value="9000mAh">9000mAh</option>
          <option value="10000mAh">10000mAh</option>
          <option value="11000mAh">11000mAh</option>
        </select>
      </div>
    </div>

    {/* Security Features */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Security Features</h4>
      <div className="space-y-3">
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="tabletFaceRecognition"
            checked={productData.specifications?.security?.faceRecognition || false}
            onChange={e => handleSpecChange('security', 'faceRecognition', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="tabletFaceRecognition" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Face Recognition
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="tabletFingerprint"
            checked={productData.specifications?.security?.fingerprint || false}
            onChange={e => handleSpecChange('security', 'fingerprint', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="tabletFingerprint" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Fingerprint Scanner
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="tabletVoiceRecognition"
            checked={productData.specifications?.security?.voiceRecognition || false}
            onChange={e => handleSpecChange('security', 'voiceRecognition', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="tabletVoiceRecognition" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Voice Recognition
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="tabletNoSecurity"
            checked={productData.specifications?.security?.none || false}
            onChange={e => handleSpecChange('security', 'none', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="tabletNoSecurity" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            None
          </label>
        </div>
      </div>
    </div>
  </div>
)}
</div>

{/* Laptop-Specific Fields */}
<div>
{productData.category === 'laptop' && (
  <div className="space-y-6 border-t pt-6">
    <h3 className="text-lg font-semibold text-gray-800">Laptop Specifications</h3>
    
    {/* Storage (RAM and ROM) */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Storage</h4>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">RAM</label>
          <select
            value={productData.specifications?.memory?.ram || ''}
            onChange={e => handleSpecChange('memory', 'ram', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select RAM</option>
            <option value="4GB">4GB</option>
            <option value="8GB">8GB</option>
            <option value="16GB">16GB</option>
            <option value="32GB">32GB</option>
            <option value="64GB">64GB</option>
            <option value="128GB">128GB</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Storage (ROM)</label>
          <select
            value={productData.specifications?.memory?.storage || ''}
            onChange={e => handleSpecChange('memory', 'storage', e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Storage</option>
            <option value="128GB SSD">128GB SSD</option>
            <option value="256GB SSD">256GB SSD</option>
            <option value="512GB SSD">512GB SSD</option>
            <option value="1TB SSD">1TB SSD</option>
            <option value="2TB SSD">2TB SSD</option>
            <option value="4TB SSD">4TB SSD</option>
          </select>
        </div>
      </div>
    </div>

    {/* Battery Capacity */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Battery Capacity</h4>
      <div className="grid grid-cols-2 gap-4">
        <select
          value={productData.specifications?.battery?.capacity || ''}
          onChange={e => handleSpecChange('battery', 'capacity', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Select Battery Capacity</option>
          <option value="40Wh">40Wh</option>
          <option value="50Wh">50Wh</option>
          <option value="60Wh">60Wh</option>
          <option value="70Wh">70Wh</option>
          <option value="80Wh">80Wh</option>
          <option value="90Wh">90Wh</option>
          <option value="100Wh">100Wh</option>
        </select>
      </div>
    </div>

    {/* Core (Processor) */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Processor Core</h4>
      <div className="grid grid-cols-2 gap-4">
        <select
          value={productData.specifications?.processor?.core || ''}
          onChange={e => handleSpecChange('processor', 'core', e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Select Core</option>
          <option value="Intel Core i3">Intel Core i3</option>
          <option value="Intel Core i5">Intel Core i5</option>
          <option value="Intel Core i7">Intel Core i7</option>
          <option value="Intel Core i9">Intel Core i9</option>
          <option value="AMD Ryzen 3">AMD Ryzen 3</option>
          <option value="AMD Ryzen 5">AMD Ryzen 5</option>
          <option value="AMD Ryzen 7">AMD Ryzen 7</option>
          <option value="AMD Ryzen 9">AMD Ryzen 9</option>
          <option value="Apple M1">Apple M1</option>
          <option value="Apple M2">Apple M2</option>
          <option value="Apple M3">Apple M3</option>
        </select>
      </div>
    </div>

    {/* Features */}
    <div>
      <h4 className="font-medium text-gray-800 mb-3">Features</h4>
      <div className="space-y-3">
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="touchScreen"
            checked={productData.specifications?.features?.touchScreen || false}
            onChange={e => handleSpecChange('features', 'touchScreen', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="touchScreen" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Touch Screen
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="keyboardBacklight"
            checked={productData.specifications?.features?.keyboardBacklight || false}
            onChange={e => handleSpecChange('features', 'keyboardBacklight', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="keyboardBacklight" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Keyboard Backlight
          </label>
        </div>
        <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
          <input
            type="checkbox"
            id="laptopWaterResistance"
            checked={productData.specifications?.features?.waterResistance || false}
            onChange={e => handleSpecChange('features', 'waterResistance', e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
          />
          <label htmlFor="laptopWaterResistance" className="text-sm font-medium text-gray-700 cursor-pointer flex-1">
            Water Resistance
          </label>
        </div>
      </div>
    </div>
  </div>
)}
</div>
            </div>
            
            
          </div>
       
          {/* Descriptions */}
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Short Description</label>
              <textarea
                value={productData.shortDescription}
                onChange={e => handleInputChange('shortDescription', e.target.value)}
                rows={3}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Brief product description for listings..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Detailed Description</label>
              <textarea
                value={productData.description}
                onChange={e => handleInputChange('description', e.target.value)}
                rows={3}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Detailed product description with features and benefits..."
              />
            </div>
          </div>
          {/* Additional Information */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Features */}
            <div>
              <h4 className="font-medium text-gray-800 mb-3">Key Features</h4>
              {productData.features.map((feature, index) => (
                <div key={index} className="flex items-center space-x-2 mb-2">
                  <input
                    type="text"
                    value={feature}
                    onChange={e => updateArrayItem('features', index, e.target.value)}
                    className="flex-1 p-2 border rounded"
                    placeholder="Face ID recognition"
                  />
                  <button
                    type="button"
                    onClick={() => removeArrayItem('features', index)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Minus size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('features', '')}
                className="flex items-center space-x-1 text-blue-500 hover:text-blue-600"
              >
                <Plus size={16} />
                <span>Add Feature</span>
              </button>
            </div>
            {/* Box Contents */}
            <div>
              <h4 className="font-medium text-gray-800 mb-3">What's in the Box</h4>
              {productData.boxContents.map((item, index) => (
                <div key={index} className="flex items-center space-x-2 mb-2">
                  <input
                    type="text"
                    value={item}
                    onChange={e => updateArrayItem('boxContents', index, e.target.value)}
                    className="flex-1 p-2 border rounded"
                    placeholder="iPhone 15 Pro Max"
                  />
                  <button
                    type="button"
                    onClick={() => removeArrayItem('boxContents', index)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Minus size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('boxContents', '')}
                className="flex items-center space-x-1 text-blue-500 hover:text-blue-600"
              >
                <Plus size={16} />
                <span>Add Item</span>
              </button>
            </div>
          </div>
          {/* Warranty */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Warranty Information</label>
            <div className="space-y-2">
              {['No warranty', '1 year', '2 years', '3 years'].map(option => (
                <div className="flex items-center" key={option}>
                  <input
                    type="checkbox"
                    id={`warranty-${option.replace(/\s/g, '-').toLowerCase()}`}
                    checked={productData.warranty === option}
                    onChange={e => handleInputChange('warranty', e.target.checked ? option : '')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor={`warranty-${option.replace(/\s/g, '-').toLowerCase()}`} className="ml-2 text-sm text-gray-700">{option}</label>
                </div>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- Product Preview Component ---
function ProductPreview({ productData, images, onBack }) {
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="max-w-6xl mx-auto p-4 bg-white">
      <div className="mb-4">
        <button
          onClick={onBack}
          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition"
        >
          ← Back to Edit
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Product Images */}
        <div className="space-y-4">
          <div className="bg-gray-50 p-8 rounded-lg flex justify-center items-center h-80">
            {images.length > 0 ? (
              <img
                src={images[activeImage]?.preview || images[0]?.preview}
                alt={productData.name}
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <div className="text-gray-400 text-center">
                <Smartphone size={64} className="mx-auto mb-2" />
                <p>No images uploaded</p>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex space-x-4 justify-center">
              {images.map((img, index) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(index)}
                  className={`p-2 border rounded-lg ${activeImage === index ? 'border-blue-500' : 'border-gray-200'}`}
                >
                  <img
                    src={img.preview}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-16 h-16 object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">{productData.name || 'Product Name'}</h1>
          
          {/* Brand & Model */}
          <div className="flex items-center space-x-4 text-sm text-gray-600">
            {productData.brand && (
              <span>Brand: <span className="font-medium text-gray-800">{productData.brand}</span></span>
            )}
            {productData.model && (
              <span>Model: <span className="font-medium text-gray-800">{productData.model}</span></span>
            )}
          </div>

          {/* Rating & Stock */}
          <div className="flex items-center space-x-2">
            <div className="flex text-yellow-400">
              {[1, 2, 3, 4, 5].map(i => (
                <Star key={i} size={16} fill="currentColor" />
              ))}
            </div>
            <span className="text-gray-500 text-sm">(0 Reviews)</span>
            <span className={`text-sm font-medium ${productData.inStock ? 'text-green-500' : 'text-red-500'}`}>
              {productData.inStock ? 'In Stock' : 'Out of Stock'}
            </span>
            {productData.stockQuantity && (
              <span className="text-sm text-gray-500">({productData.stockQuantity} available)</span>
            )}
          </div>

          {/* Price */}
          <div className="flex items-center space-x-2">
            <span className="text-2xl font-semibold text-red-500">
              ₦{formatPriceWithCommas(productData.price) || '0.00'}
            </span>
            {productData.originalPrice && productData.originalPrice > productData.price && (
              <>
                <span className="text-gray-400 line-through">
                  ₦{formatPriceWithCommas(productData.originalPrice)}
                </span>
                <span className="text-green-600 text-sm font-medium">
                  Save {Math.round(((productData.originalPrice - productData.price) / productData.originalPrice) * 100)}%
                </span>
              </>
            )}
          </div>

          {/* SKU */}
          {productData.sku && (
            <div className="text-sm text-gray-600">
              SKU: <span className="font-medium">{productData.sku}</span>
            </div>
          )}

          {/* Description */}
          <p className="text-gray-600 text-sm">
            {productData.shortDescription || productData.description || 'No description available'}
          </p>

          {/* Colors */}
          {productData.colors.length > 0 && (
            <div>
              <span className="block text-sm font-medium text-gray-700 mb-2">Available Colors:</span>
              <div className="flex flex-wrap gap-2">
                {productData.colors.map((color, index) => (
                  <button
                    key={index}
                    className="flex items-center space-x-2 px-3 py-2 border-2 border-gray-300 rounded-lg hover:border-blue-500 transition"
                    title={color.name}
                  >
                    <div
                      className="w-5 h-5 rounded-full border border-gray-300"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span className="text-sm">{color.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Storage Options */}
          {productData.storageOptions.length > 0 && productData.storageOptions[0].capacity && (
            <div>
              <span className="block text-sm font-medium text-gray-700 mb-2">Storage Options:</span>
              <div className="flex flex-wrap gap-2">
                {productData.storageOptions.map((option, index) => (
                  option.capacity && (
                    <button
                      key={index}
                      className="px-4 py-2 border-2 border-gray-300 rounded-lg text-sm hover:border-blue-500 transition"
                    >
                      {option.capacity}
                      {option.price && <span className="text-gray-500 ml-1">(₦{formatPriceWithCommas(option.price)})</span>}
                    </button>
                  )
                ))}
              </div>
            </div>
          )}

          {/* Quantity and Actions */}
          <div className="flex space-x-4 pt-4 border-t">
            <div className="flex border border-gray-300 rounded-md w-32">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-8 flex items-center justify-center text-gray-600 hover:bg-gray-100"
              >
                -
              </button>
              <div className="flex-1 text-center py-2">{quantity}</div>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-8 flex items-center justify-center text-gray-600 hover:bg-gray-100"
              >
                +
              </button>
            </div>
            <button className="flex-1 px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition">
              Add to Cart
            </button>
            <button className="px-6 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition">
              Buy Now
            </button>
          </div>

          {/* Warranty */}
          {productData.warranty && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <span className="text-green-600 font-medium">✓</span>
                <span className="text-sm text-green-700">Warranty: {productData.warranty}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Specifications Section */}
      <div className="mt-8 border-t pt-8">
        <h3 className="text-xl font-semibold mb-6">Product Specifications</h3>
        
        {/* Smartphone Specifications */}
        {productData.category === 'smartphones' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Memory */}
            {(productData.specifications.memory?.ram || productData.specifications.memory?.storage) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <HardDrive size={18} className="mr-2" />
                  Memory & Storage
                </h4>
                <div className="space-y-2 text-sm">
                  {productData.specifications.memory?.ram && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">RAM:</span>
                      <span className="font-medium">{productData.specifications.memory.ram}</span>
                    </div>
                  )}
                  {productData.specifications.memory?.storage && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Storage:</span>
                      <span className="font-medium">{productData.specifications.memory.storage}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Battery */}
            {productData.specifications.battery?.capacity && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <Battery size={18} className="mr-2" />
                  Battery
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Capacity:</span>
                    <span className="font-medium">{productData.specifications.battery.capacity}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Security */}
            {productData.specifications.security && Object.values(productData.specifications.security).some(val => val) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Security Features</h4>
                <div className="space-y-2 text-sm">
                  {productData.specifications.security.faceRecognition && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Face Recognition</span>
                    </div>
                  )}
                  {productData.specifications.security.fingerprint && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Fingerprint Scanner</span>
                    </div>
                  )}
                  {productData.specifications.security.voiceRecognition && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Voice Recognition</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Smartwatch Specifications */}
        {productData.category === 'smartwatches' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Battery */}
            {productData.specifications.battery?.capacity && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <Battery size={18} className="mr-2" />
                  Battery
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Capacity:</span>
                    <span className="font-medium">{productData.specifications.battery.capacity}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Charging Methods */}
            {productData.specifications.charging && (productData.specifications.charging.wireless || productData.specifications.charging.wired) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Charging Methods</h4>
                <div className="space-y-2 text-sm">
                  {productData.specifications.charging.wireless && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Wireless Charging</span>
                    </div>
                  )}
                  {productData.specifications.charging.wired && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Wired Charging</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Water Resistance */}
            {productData.specifications.waterResistance !== undefined && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Water Resistance</h4>
                <div className="text-sm">
                  <div className="flex items-center space-x-2">
                    <span className={productData.specifications.waterResistance ? "text-green-600" : "text-red-600"}>
                      {productData.specifications.waterResistance ? "✓" : "✗"}
                    </span>
                    <span>{productData.specifications.waterResistance ? "Yes" : "No"}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tablet Specifications */}
        {productData.category === 'tablets' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Memory */}
            {(productData.specifications.memory?.ram || productData.specifications.memory?.storage) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <HardDrive size={18} className="mr-2" />
                  Memory & Storage
                </h4>
                <div className="space-y-2 text-sm">
                  {productData.specifications.memory?.ram && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">RAM:</span>
                      <span className="font-medium">{productData.specifications.memory.ram}</span>
                    </div>
                  )}
                  {productData.specifications.memory?.storage && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Storage:</span>
                      <span className="font-medium">{productData.specifications.memory.storage}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Battery */}
            {productData.specifications.battery?.capacity && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <Battery size={18} className="mr-2" />
                  Battery
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Capacity:</span>
                    <span className="font-medium">{productData.specifications.battery.capacity}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Security */}
            {productData.specifications.security && Object.values(productData.specifications.security).some(val => val) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Security Features</h4>
                <div className="space-y-2 text-sm">
                  {productData.specifications.security.faceRecognition && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Face Recognition</span>
                    </div>
                  )}
                  {productData.specifications.security.fingerprint && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Fingerprint Scanner</span>
                    </div>
                  )}
                  {productData.specifications.security.voiceRecognition && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Voice Recognition</span>
                    </div>
                  )}
                  {productData.specifications.security.none && (
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-600">-</span>
                      <span>None</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Laptop Specifications */}
        {productData.category === 'laptop' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Processor */}
            {productData.specifications.processor?.core && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <Cpu size={18} className="mr-2" />
                  Processor
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Core:</span>
                    <span className="font-medium">{productData.specifications.processor.core}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Memory */}
            {(productData.specifications.memory?.ram || productData.specifications.memory?.storage) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <HardDrive size={18} className="mr-2" />
                  Memory & Storage
                </h4>
                <div className="space-y-2 text-sm">
                  {productData.specifications.memory?.ram && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">RAM:</span>
                      <span className="font-medium">{productData.specifications.memory.ram}</span>
                    </div>
                  )}
                  {productData.specifications.memory?.storage && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Storage:</span>
                      <span className="font-medium">{productData.specifications.memory.storage}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Battery */}
            {productData.specifications.battery?.capacity && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3 flex items-center">
                  <Battery size={18} className="mr-2" />
                  Battery
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Capacity:</span>
                    <span className="font-medium">{productData.specifications.battery.capacity}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Features */}
            {productData.specifications.features && Object.values(productData.specifications.features).some(val => val) && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">Features</h4>
                <div className="space-y-2 text-sm">
                  {productData.specifications.features.touchScreen && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Touch Screen</span>
                    </div>
                  )}
                  {productData.specifications.features.keyboardBacklight && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Keyboard Backlight</span>
                    </div>
                  )}
                  {productData.specifications.features.waterResistance && (
                    <div className="flex items-center space-x-2">
                      <span className="text-green-600">✓</span>
                      <span>Water Resistance</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Key Features */}
      {productData.features.length > 0 && productData.features[0] && (
        <div className="mt-8 border-t pt-8">
          <h3 className="text-xl font-semibold mb-4">Key Features</h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {productData.features.map((feature, index) => (
              feature && (
                <li key={index} className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span className="text-gray-700">{feature}</span>
                </li>
              )
            ))}
          </ul>
        </div>
      )}

      {/* Description */}
      {productData.description && (
        <div className="mt-8 border-t pt-8">
          <h3 className="text-xl font-semibold mb-4">Product Description</h3>
          <p className="text-gray-700 leading-relaxed">{productData.description}</p>
        </div>
      )}

      {/* What's in the Box */}
      {productData.boxContents.length > 0 && productData.boxContents[0] && (
        <div className="mt-8 border-t pt-8">
          <h3 className="text-xl font-semibold mb-4">What's in the Box</h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {productData.boxContents.map((item, index) => (
              item && (
                <li key={index} className="flex items-center space-x-2">
                  <span className="text-green-600">✓</span>
                  <span className="text-gray-700">{item}</span>
                </li>
              )
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
