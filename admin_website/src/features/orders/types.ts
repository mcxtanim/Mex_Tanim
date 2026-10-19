export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Packing"
  | "Shipped"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled";

export interface OrderItem {
  productId: string;
  title: string;
  quantity: number;
  unitPrice: number; // in BDT
  price?: number;
  imageUrl?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  productName?: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    address?: string;
    street: string;
    city: string;
    district: string;
    division?: string;
    upazila?: string;
    postalCode: string;
  };
  items: OrderItem[];
  totalAmount: number; // in BDT
  deliveryCharge?: number;
  shippingCost?: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: "Paid" | "Unpaid" | string;
  createdAt: string;
  transactionId?: string;
  paymentChannel?: string;
  senderNumber?: string;
  advancePaid?: number;
  dueAmount?: number;
  verificationStatus?: "Pending" | "Verified" | "Rejected" | string;
}
