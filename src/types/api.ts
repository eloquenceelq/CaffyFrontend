export interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'client' | 'admin' | string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
}

export interface MenuItem {
  id: number;
  title: string;
  price: number;
}

export interface Order {
  id: number;
  user_id: number;
  menu_item_id: number;
  quantity: number;
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
}