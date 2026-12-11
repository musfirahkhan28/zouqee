export type UserRole = 'customer' | 'admin' | 'manager' | 'storekeeper' | 'superadmin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type ProductCategory = 'women' | 'men';

export interface Product {
  id: number;
  name: string;
  category: ProductCategory;
  subcategory: string;
  price: number;
  discountPercent: number;
  isNewArrival: boolean;
  description: string;
  imageUrl: string;
  sizes: string[];
  inStock: boolean;
  createdAt: string;
}

export interface CartItem {
  id: number;
  userId: number;
  productId: number;
  size: string;
  quantity: number;
  product?: Product;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'Credit / Debit Card'
  | 'JazzCash / EasyPaisa';

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  size: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: number;
  userId: number;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  deliveryLocation: string;
  paymentMethod: PaymentMethod;
  phone: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
}

export interface Warehouse {
  id: number;
  name: string;
  location: string;
}

export interface Supplier {
  id: number;
  name: string;
  phone: string;
}

export interface InventoryItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  reorderLevel: number;
  physicalCount: number;
  warehouseId: number;
  supplierId: number;
}

export type StockMovementType = 'IN' | 'OUT' | 'TRANSFER';

export interface StockMovement {
  id: number;
  itemId: number;
  itemName: string;
  movementType: StockMovementType;
  quantity: number;
  warehouseId: number;
  warehouseName: string;
  referenceNote: string;
  performedBy: string;
  createdAt: string;
}
