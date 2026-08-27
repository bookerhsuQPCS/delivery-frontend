// 店家資料型別
export interface Store {
  id: number;
  name: string;
  category: string;
  rating: number;
  deliveryFee: number;
  minOrderAmount: number;
  deliveryTime?: string;
  imageUrl?: string;
  isActive?: boolean;
}

// 規格細項 (如: 半糖、珍珠)
export interface OptionItem {
  id: number;
  name: string;
  extraPrice: number;
}

// 規格群組 (如: 甜度、加料)
export interface OptionGroup {
  id: number;
  name: string;
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  items: OptionItem[];
}

// 餐點/商品型別
export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  optionGroups?: OptionGroup[];
}

// 菜單分類 (如: 主餐、飲料)
export interface MenuCategory {
  id: number;
  name: string;
  sortOrder: number;
  products: Product[];
}

// 店家詳情 (含完整菜單分類與商品)
export interface StoreDetailResponse extends Store {
  categories: MenuCategory[];
}

// 建立訂單的請求格式
export interface CreateOrderItemOptionRequest {
  optionId: number;
}

export interface CreateOrderItemRequest {
  productId: number;
  quantity: number;
  selectedOptionItemIds?: number[];
}

export interface CreateOrderRequest {
  userId: number;
  storeId: number;
  deliveryAddress: string;
  contactPhone: string;
  note?: string;
  items: CreateOrderItemRequest[];
}