export type Role = 'ADMIN' | 'CUSTOMER';
export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED';

export const ERAS = ['80s', '90s', '2000s'] as const;
export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export const CONDITIONS = ['Mint with Tags', 'Excellent Vintage', 'Good Authentic', 'Collector Grail'] as const;
export const ORDER_STATUSES: OrderStatus[] = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export interface User {
  id: string; name: string; email: string; role: Role;
  phone: string | null; studentId: string | null; createdAt: string;
}

export interface Category {
  id: string; name: string; slug: string; description: string; highlightEra: string; itemCount: number;
}

export interface Product {
  id: string; categoryId: string; category: string; categorySlug: string;
  name: string; team: string; era: string; year: number; size: string; condition: string;
  price: number; originalPrice: number | null; stock: number; description: string; image: string;
  certificateCode: string; featured: boolean; isGrail: boolean; playerTribute: string | null;
}

export interface CartLine {
  productId: string; name: string; team: string; image: string; size: string;
  price: number; stock: number; quantity: number; lineTotal: number;
}

export interface OrderItem {
  productId: string | null; productName: string; team: string; image: string; size: string;
  unitPrice: number; quantity: number; totalPrice: number;
}

export interface Order {
  id: string; orderNumber: string; customerId: string | null; customerName: string; customerEmail: string;
  customerPhone: string; street: string; city: string; country: string; postalCode: string;
  shippingMethod: string; couponCode: string | null;
  subtotal: number; shippingFee: number; discount: number; total: number;
  status: OrderStatus; paymentStatus: PaymentStatus; paymentMethod: string;
  transactionId: string | null; failureReason: string | null; createdAt: string; items: OrderItem[];
}
