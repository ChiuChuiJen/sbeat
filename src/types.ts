export interface Store {
  id: string;
  name: string;
}

export interface Dish {
  id: string;
  storeId: string;
  name: string;
  price: number;
}

export interface Plan {
  id: string;
  name: string;
  storeId: string;
  deadline?: string;
  mealTime?: string;
}

export interface OrderItem {
  dishName: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  userName: string;
  planId: string;
  planName: string;
  items: OrderItem[];
  totalPrice: number;
  createdAt: string;
}

export interface Setting {
  id: string;
  deadline: string;
  activePlanId: string;
  storeName: string;
}
