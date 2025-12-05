export enum Category {
  Electronics = 'Electronics',
  Fashion = 'Fashion',
  Home = 'Home',
  Sports = 'Sports',
  Books = 'Books',
  Other = 'Other',
}

export interface User {
  id: string;
  name: string;
  avatar: string;
  reputation: number; // 0-5 stars
  location: string;
  xp: number; // Experience Points
}

export interface Item {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  imageUrl: string;
  category: Category;
  condition: 'New' | 'Like New' | 'Good' | 'Fair' | 'Poor';
  createdAt: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  swapOfferItemId?: string; // If this message is an offer
}

export interface Chat {
  id: string;
  participants: string[];
  itemId: string; // The item being discussed
  messages: Message[];
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
}