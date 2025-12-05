import React, { useState, useEffect, useRef } from 'react';
import { Camera, MapPin, Star, Send, ArrowLeft, Loader2, CheckCircle, XCircle, Trash2, Filter, UploadCloud, MessageCircle, PlusCircle, Trophy, MoreVertical } from 'lucide-react';
import NavBar from './components/NavBar';
import ItemCard from './components/ItemCard';
import { analyzeItemImage } from './services/geminiService';
import { Item, User, Chat, Message, Category } from './types';

// --- MOCK DATA ---
const CURRENT_USER: User = {
  id: 'u1',
  name: 'Alex Rivera',
  avatar: 'https://picsum.photos/id/64/100/100',
  reputation: 4.8,
  location: 'Downtown',
  xp: 140
};

const MOCK_USERS: Record<string, User> = {
  'u1': CURRENT_USER,
  'u2': { id: 'u2', name: 'Sarah Chen', avatar: 'https://picsum.photos/id/65/100/100', reputation: 4.9, location: 'Westside', xp: 320 },
  'u3': { id: 'u3', name: 'Mike Johnson', avatar: 'https://picsum.photos/id/91/100/100', reputation: 4.5, location: 'North Hills', xp: 90 },
  'u4': { id: 'u4', name: 'Emily Davis', avatar: 'https://picsum.photos/id/10/100/100', reputation: 5.0, location: 'Uptown', xp: 450 },
  'u5': { id: 'u5', name: 'Chris Lee', avatar: 'https://picsum.photos/id/12/100/100', reputation: 4.2, location: 'Midtown', xp: 60 },
};

const INITIAL_ITEMS: Item[] = [
  {
    id: 'i1',
    ownerId: 'u2',
    title: 'Vintage Film Camera',
    description: 'Canon AE-1 in working condition. Comes with 50mm lens.',
    category: Category.Electronics,
    condition: 'Good',
    imageUrl: 'https://picsum.photos/id/250/400/400',
    createdAt: Date.now() - 100000,
  },
  {
    id: 'i2',
    ownerId: 'u3',
    title: 'Mountain Bike',
    description: 'Trek Marlin 5, barely used. Great for trails.',
    category: Category.Sports,
    condition: 'Like New',
    imageUrl: 'https://picsum.photos/id/146/400/400',
    createdAt: Date.now() - 200000,
  },
  {
    id: 'i3',
    ownerId: 'u2',
    title: 'Leather Jacket',
    description: 'Genuine leather, size M. Vintage look.',
    category: Category.Fashion,
    condition: 'Fair',
    imageUrl: 'https://picsum.photos/id/338/400/400',
    createdAt: Date.now() - 300000,
  },
  // User's own items
  {
    id: 'i4',
    ownerId: 'u1',
    title: 'Acoustic Guitar',
    description: 'Yamaha F310, great for beginners. New strings.',
    category: Category.Other,
    condition: 'Good',
    imageUrl: 'https://picsum.photos/id/145/400/400',
    createdAt: Date.now() - 500000,
  },
   {
    id: 'i5',
    ownerId: 'u1',
    title: 'Gaming Monitor',
    description: '24 inch 144hz monitor. No dead pixels.',
    category: Category.Electronics,
    condition: 'Like New',
    imageUrl: 'https://picsum.photos/id/3/400/400',
    createdAt: Date.now() - 600000,
  },
  {
    id: 'i6',
    ownerId: 'u4',
    title: 'Plant Collection',
    description: 'Monstera and Pothos. Need a new home.',
    category: Category.Home,
    condition: 'Good',
    imageUrl: 'https://picsum.photos/id/106/400/400',
    createdAt: Date.now() - 700000,
  },
  {
    id: 'i7',
    ownerId: 'u5',
    title: 'Calculus Textbook',
    description: 'Early Transcendentals, 8th Edition.',
    category: Category.Books,
    condition: 'Like New',
    imageUrl: 'https://picsum.photos/id/24/400/400',
    createdAt: Date.now() - 800000,
  }
];

// --- APP COMPONENT ---

const App: React.FC = () => {
  // Navigation State
  const [currentTab, setCurrentTab] = useState('home');
  const [viewItem, setViewItem] = useState<Item | null>(null);
  const [viewChat, setViewChat] = useState<Chat | null>(null);
  const [showSwapModal, setShowSwapModal] = useState(false);

  // Data State
  const [items, setItems] = useState<Item[]>(INITIAL_ITEMS);
  const [chats, setChats] = useState<Chat[]>([]);
  const [users, setUsers] = useState<Record<string, User>>(MOCK_USERS);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');

  // Helper to get my items
  const myItems = items.filter(i => i.ownerId === CURRENT_USER.id);
  const myUser = users[CURRENT_USER.id]; // Get dynamic user state

  // --- ACTIONS ---

  const handleAddItem = (newItem: Item) => {
    setItems(prev => [newItem, ...prev]);
    setCurrentTab('home');
  };

  const handleStartSwap = (targetItem: Item) => {
    // Check if chat already exists
    const existingChat = chats.find(c => 
      c.itemId === targetItem.id && 
      c.participants.includes(CURRENT_USER.id)
    );

    if (existingChat) {
      setViewChat(existingChat);
      setViewItem(null);
      setCurrentTab('chats');
    } else {
      setShowSwapModal(true);
    }
  };

  const confirmSwapOffer = (myOfferedItem: Item) => {
    if (!viewItem) return;

    const newChat: Chat = {
      id: `c${Date.now()}`,
      participants: [CURRENT_USER.id, viewItem.ownerId],
      itemId: viewItem.id,
      messages: [
        {
          id: `m${Date.now()}`,
          senderId: CURRENT_USER.id,
          text: `Hi! I'm interested in swapping my ${myOfferedItem.title} for your ${viewItem.title}.`,
          timestamp: Date.now(),
          swapOfferItemId: myOfferedItem.id
        }
      ],
      status: 'pending'
    };

    setChats(prev => [newChat, ...prev]);
    setShowSwapModal(false);
    setViewItem(null);
    setViewChat(newChat);
    setCurrentTab('chats');
  };

  const handleCompleteSwap = (chatId: string) => {
    const chat = chats.find(c => c.id === chatId);
    if (!chat || chat.status === 'completed') return;

    // 1. Update Chat Status
    setChats(prev => prev.map(c => c.id === chatId ? { ...c, status: 'completed' } : c));

    // 2. Award XP to both participants
    const [p1, p2] = chat.participants;
    
    setUsers(prev => {
        const u1 = prev[p1];
        const u2 = prev[p2];
        return {
            ...prev,
            [p1]: { ...u1, xp: u1.xp + 10 },
            [p2]: { ...u2, xp: u2.xp + 10 }
        };
    });

    // 3. Add system message
    const systemMsg: Message = {
        id: `sys${Date.now()}`,
        senderId: 'system',
        text: 'Swap completed! +10 XP awarded to both swappers.',
        timestamp: Date.now(),
        isSystem: true
    };

    setChats(prev => prev.map(c => 
        c.id === chatId ? { ...c, messages: [...c.messages, systemMsg] } : c
    ));
    
    // Update local view chat if open
    if (viewChat && viewChat.id === chatId) {
        setViewChat(prev => prev ? ({...prev, status: 'completed', messages: [...prev.messages, systemMsg]}) : null);
    }
  };

  // --- RENDER HELPERS ---

  const renderContent = () => {
    if (viewChat) {
      return (
        <ChatRoom 
          chat={viewChat} 
          currentUser={myUser}
          users={users}
          items={items}
          onBack={() => setViewChat(null)}
          onSendMessage={(text) => {
            const msg: Message = {
              id: `m${Date.now()}`,
              senderId: CURRENT_USER.id,
              text,
              timestamp: Date.now()
            };
            const updatedChat = { ...viewChat, messages: [...viewChat.messages, msg] };
            setChats(prev => prev.map(c => c.id === viewChat.id ? updatedChat : c));
            setViewChat(updatedChat);
          }}
          onCompleteSwap={() => handleCompleteSwap(viewChat.id)}
        />
      );
    }

    if (viewItem) {
      return (
        <ItemDetailView 
          item={viewItem} 
          owner={users[viewItem.ownerId]} 
          onBack={() => setViewItem(null)}
          onSwap={() => handleStartSwap(viewItem)}
          isOwnItem={viewItem.ownerId === CURRENT_USER.id}
        />
      );
    }

    switch (currentTab) {
      case 'home':
        return (
          <Feed 
            items={items} 
            users={users} 
            onItemClick={setViewItem} 
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
          />
        );
      case 'upload':
        return <UploadItem onUpload={handleAddItem} />;
      case 'chats':
        return (
          <ChatList 
            chats={chats} 
            users={users} 
            items={items}
            currentUser={myUser}
            onChatClick={(chat) => { setViewChat(chat); }}
          />
        );
      case 'profile':
        return <Profile user={myUser} myItems={myItems} />;
      default:
        return <Feed items={items} users={users} onItemClick={setViewItem} selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} />;
    }
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto pb-20 no-scrollbar">
        {renderContent()}
      </div>

      {/* Navigation */}
      {!viewChat && !viewItem && (
        <NavBar currentTab={currentTab} onTabChange={setCurrentTab} />
      )}

      {/* Swap Selection Modal */}
      {showSwapModal && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/50 p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl animate-in slide-in-from-bottom-10 fade-in duration-300">
            <h3 className="text-xl font-bold mb-4">What do you want to offer?</h3>
            <p className="text-gray-500 mb-6 text-sm">Select an item from your inventory to propose a swap.</p>
            
            <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto mb-6">
              {myItems.map(item => (
                <div 
                  key={item.id} 
                  onClick={() => confirmSwapOffer(item)}
                  className="border rounded-lg p-2 cursor-pointer hover:border-brand-500 hover:bg-brand-50 transition"
                >
                  <img src={item.imageUrl} className="w-full h-24 object-cover rounded-md mb-2" alt={item.title}/>
                  <p className="font-medium text-xs truncate">{item.title}</p>
                </div>
              ))}
            </div>
            
            <button 
              onClick={() => setShowSwapModal(false)}
              className="w-full py-3 bg-gray-100 text-gray-800 font-semibold rounded-xl"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- SUB-COMPONENTS / PAGES ---

// 1. FEED
const Feed: React.FC<{
  items: Item[]; 
  users: Record<string, User>; 
  onItemClick: (i: Item) => void;
  selectedCategory: Category | 'All';
  onCategoryChange: (c: Category | 'All') => void;
}> = ({ items, users, onItemClick, selectedCategory, onCategoryChange }) => {
  const categories = ['All', ...Object.values(Category)];
  
  const filteredItems = items.filter(item => 
    selectedCategory === 'All' ? true : item.category === selectedCategory
  );

  // Leaderboard Sorting
  const sortedUsers = Object.values(users)
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 5); // Top 5

  return (
    <div className="p-4 space-y-6">
      <header className="flex justify-between items-center pt-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Discover</h1>
          <p className="text-gray-500 text-sm">Nearby items to swap</p>
        </div>
        <div className="bg-white p-2 rounded-full shadow-sm border">
          <MapPin className="text-brand-600" size={20} />
        </div>
      </header>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat as any)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat 
                ? 'bg-brand-600 text-white shadow-md' 
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Leaderboard Preview */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold flex items-center gap-2">
                <Trophy size={16} className="text-yellow-500" /> 
                Top Swappers
            </h2>
            <span className="text-xs text-brand-600 font-medium cursor-pointer">View All</span>
        </div>
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
            {sortedUsers.map((u, i) => (
                <div key={u.id} className="flex flex-col items-center min-w-[64px]">
                    <div className="relative">
                        <img src={u.avatar} className="w-12 h-12 rounded-full border-2 border-gray-50" />
                        <div className="absolute -top-1 -right-1 bg-yellow-400 text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full text-white shadow-sm">
                            {i + 1}
                        </div>
                    </div>
                    <span className="text-xs mt-1 font-medium truncate w-full text-center">{u.name.split(' ')[0]}</span>
                    <span className="text-[10px] text-gray-400 font-medium">{u.xp} XP</span>
                </div>
            ))}
        </div>
      </div>

      {/* Compact Grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3 pb-20">
        {filteredItems.map(item => (
          <ItemCard 
            key={item.id} 
            item={item} 
            owner={users[item.ownerId]} 
            onClick={() => onItemClick(item)} 
          />
        ))}
      </div>
    </div>
  );
};

// 2. ITEM DETAIL
const ItemDetailView: React.FC<{
  item: Item;
  owner: User;
  onBack: () => void;
  onSwap: () => void;
  isOwnItem: boolean;
}> = ({ item, owner, onBack, onSwap, isOwnItem }) => {
  return (
    <div className="min-h-full bg-white flex flex-col animate-in slide-in-from-right duration-300">
      <div className="relative h-96 w-full bg-gray-100">
        <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
        <button 
          onClick={onBack}
          className="absolute top-4 left-4 p-2 bg-white/50 backdrop-blur-md rounded-full hover:bg-white transition z-10"
        >
          <ArrowLeft size={24} />
        </button>
      </div>

      <div className="flex-1 p-6 -mt-6 bg-white rounded-t-3xl relative">
        <div className="flex justify-between items-start mb-4">
          <div>
            <span className="text-brand-600 font-semibold text-sm tracking-wider uppercase">{item.category}</span>
            <h1 className="text-2xl font-bold text-gray-900 mt-1">{item.title}</h1>
          </div>
          <span className="px-3 py-1 bg-gray-100 rounded-lg text-sm font-medium text-gray-600">
            {item.condition}
          </span>
        </div>

        <div className="flex items-center space-x-3 mb-6 p-3 bg-gray-50 rounded-xl border border-gray-100">
          <img src={owner.avatar} alt={owner.name} className="w-10 h-10 rounded-full" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">{owner.name}</p>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <div className="flex items-center">
                  <Star size={12} className="text-yellow-400 fill-yellow-400 mr-1" />
                  <span>{owner.reputation}</span>
              </div>
              <div className="flex items-center text-brand-600 font-medium">
                  <Trophy size={12} className="mr-1" />
                  <span>{owner.xp} XP</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
          <p className="text-gray-600 leading-relaxed text-sm">{item.description}</p>
        </div>

        {!isOwnItem && (
          <div className="sticky bottom-6 mt-auto">
            <button 
              onClick={onSwap}
              className="w-full py-4 bg-brand-600 text-white font-bold rounded-xl shadow-lg shadow-brand-200 hover:bg-brand-700 transition active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <MessageCircle size={20} />
              Propose Swap
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// 3. UPLOAD ITEM (AI Powered)
const UploadItem: React.FC<{ onUpload: (item: Item) => void }> = ({ onUpload }) => {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [formData, setFormData] = useState({ title: '', description: '', category: Category.Other, condition: 'Good' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setImage(base64);

      try {
        // Strip prefix for API
        const base64Data = base64.split(',')[1];
        const result = await analyzeItemImage(base64Data);
        
        if (result.isSafe) {
          setAnalysis(result);
          setFormData({
            title: result.title,
            description: result.description,
            category: result.category,
            condition: result.condition
          });
        } else {
          alert(`Image flagged as unsafe: ${result.safetyReason}`);
          setImage(null);
        }
      } catch (error) {
        console.error(error);
        alert("Failed to analyze image. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) return;

    const newItem: Item = {
      id: `i${Date.now()}`,
      ownerId: CURRENT_USER.id,
      title: formData.title,
      description: formData.description,
      category: formData.category as Category,
      condition: formData.condition as any,
      imageUrl: image,
      createdAt: Date.now()
    };
    onUpload(newItem);
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
        <Loader2 className="animate-spin text-brand-600" size={48} />
        <h2 className="text-xl font-bold">Analyzing your item...</h2>
        <p className="text-gray-500">Our AI is identifying the category, condition, and drafting a description.</p>
      </div>
    );
  }

  if (!image) {
    return (
      <div className="h-full flex flex-col p-6">
        <h1 className="text-2xl font-bold mb-6">List an Item</h1>
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="flex-1 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center bg-gray-50 cursor-pointer hover:bg-gray-100 transition"
        >
          <div className="bg-white p-4 rounded-full shadow-sm mb-4">
            <Camera className="text-brand-600" size={32} />
          </div>
          <p className="text-gray-600 font-medium">Take a photo or upload</p>
          <p className="text-xs text-gray-400 mt-2 max-w-xs text-center">AI will automatically detect item details for you.</p>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*"
            onChange={handleFileChange}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white overflow-y-auto pb-safe">
      <div className="relative h-64 w-full shrink-0">
        <img src={image} className="w-full h-full object-cover" alt="Preview" />
        <button 
          onClick={() => setImage(null)}
          className="absolute top-4 right-4 bg-black/50 p-2 rounded-full text-white"
        >
          <Trash2 size={20} />
        </button>
      </div>
      
      <form onSubmit={handleSubmit} className="p-6 flex-1 flex flex-col space-y-5">
        <div className="bg-brand-50 border border-brand-100 p-3 rounded-lg flex items-start gap-3">
          <Star className="text-brand-600 shrink-0 mt-0.5" size={18} />
          <p className="text-xs text-brand-800">
            AI suggested these details based on your photo. Feel free to edit them.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
          <input 
            type="text" 
            value={formData.title} 
            onChange={e => setFormData({...formData, title: e.target.value})}
            className="w-full p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-brand-500"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
          <select 
            value={formData.category} 
            onChange={e => setFormData({...formData, category: e.target.value as Category})}
            className="w-full p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-brand-500"
          >
            {Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Condition</label>
          <select 
            value={formData.condition} 
            onChange={e => setFormData({...formData, condition: e.target.value as any})}
            className="w-full p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-brand-500"
          >
            {['New', 'Like New', 'Good', 'Fair', 'Poor'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea 
            value={formData.description} 
            onChange={e => setFormData({...formData, description: e.target.value})}
            className="w-full p-3 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-brand-500 h-24 resize-none"
            required
          />
        </div>

        <button 
          type="submit"
          className="w-full py-4 bg-brand-600 text-white font-bold rounded-xl mt-4 shadow-lg shadow-brand-200"
        >
          Post Item
        </button>
      </form>
    </div>
  );
};

// 4. CHAT LIST
const ChatList: React.FC<{
  chats: Chat[];
  users: Record<string, User>;
  items: Item[];
  currentUser: User;
  onChatClick: (chat: Chat) => void;
}> = ({ chats, users, items, currentUser, onChatClick }) => {
  if (chats.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <MessageCircle size={48} className="mb-4 text-gray-300" />
        <p>No active swaps yet.</p>
        <p className="text-xs">Browse the feed and propose a swap!</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-6">Messages</h1>
      <div className="space-y-3">
        {chats.map(chat => {
          const otherUserId = chat.participants.find(id => id !== currentUser.id) || '';
          const otherUser = users[otherUserId];
          const item = items.find(i => i.id === chat.itemId);
          const lastMsg = chat.messages[chat.messages.length - 1];

          if (!otherUser || !item) return null;

          return (
            <div 
              key={chat.id} 
              onClick={() => onChatClick(chat)}
              className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex gap-4 cursor-pointer hover:bg-gray-50 transition"
            >
              <img src={otherUser.avatar} className="w-12 h-12 rounded-full object-cover" alt={otherUser.name} />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <h3 className="font-semibold text-gray-900 truncate">{otherUser.name}</h3>
                  <span className="text-xs text-gray-400 whitespace-nowrap ml-2">
                    {new Date(lastMsg.timestamp).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                    {chat.status === 'completed' && <CheckCircle size={12} className="text-green-500" />}
                    <p className="text-xs text-brand-600 font-medium mb-1 truncate">Swapping for: {item.title}</p>
                </div>
                <p className="text-sm text-gray-500 truncate">{lastMsg.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 5. CHAT ROOM
const ChatRoom: React.FC<{
  chat: Chat;
  currentUser: User;
  users: Record<string, User>;
  items: Item[];
  onBack: () => void;
  onSendMessage: (text: string) => void;
  onCompleteSwap: () => void;
}> = ({ chat, currentUser, users, items, onBack, onSendMessage, onCompleteSwap }) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const otherUserId = chat.participants.find(id => id !== currentUser.id) || '';
  const otherUser = users[otherUserId];
  const targetItem = items.find(i => i.id === chat.itemId);
  const isCompleted = chat.status === 'completed';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [chat.messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      onSendMessage(inputText);
      setInputText('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-white animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="px-4 py-3 border-b flex items-center gap-3 shadow-sm bg-white z-10">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <img src={otherUser.avatar} className="w-8 h-8 rounded-full" alt={otherUser.name} />
        <div className="flex-1">
          <h3 className="font-semibold text-sm">{otherUser.name}</h3>
          <p className="text-xs text-gray-500">Reputation: {otherUser.reputation}</p>
        </div>
        {/* Swap Action Area */}
        {targetItem && (
             <div className="flex items-center">
                 {!isCompleted ? (
                     <button 
                        onClick={onCompleteSwap}
                        className="bg-brand-600 text-white text-xs px-3 py-1.5 rounded-full font-semibold hover:bg-brand-700 transition shadow-sm animate-pulse"
                     >
                        Complete Swap
                     </button>
                 ) : (
                     <span className="text-xs font-bold text-green-600 flex items-center bg-green-50 px-2 py-1 rounded-md border border-green-200">
                        <CheckCircle size={12} className="mr-1"/> Completed
                     </span>
                 )}
             </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {chat.messages.map(msg => {
          if (msg.isSystem) {
              return (
                  <div key={msg.id} className="flex justify-center my-4">
                      <span className="bg-gray-200 text-gray-600 text-[10px] px-3 py-1 rounded-full font-medium">
                          {msg.text}
                      </span>
                  </div>
              )
          }

          const isMe = msg.senderId === currentUser.id;
          const offeredItem = msg.swapOfferItemId ? items.find(i => i.id === msg.swapOfferItemId) : null;

          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] ${isMe ? 'bg-brand-600 text-white rounded-l-2xl rounded-tr-2xl' : 'bg-white border text-gray-800 rounded-r-2xl rounded-tl-2xl'} p-3 shadow-sm`}>
                {offeredItem && (
                    <div className="mb-2 bg-black/10 rounded-lg p-2 flex gap-2 items-center">
                        <img src={offeredItem.imageUrl} className="w-10 h-10 rounded object-cover" />
                        <div>
                            <p className="text-xs opacity-75">Offered Item</p>
                            <p className="text-sm font-bold">{offeredItem.title}</p>
                        </div>
                    </div>
                )}
                <p className="text-sm">{msg.text}</p>
                <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-brand-100' : 'text-gray-400'}`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t bg-white flex items-center gap-2 pb-safe">
        <input 
          type="text" 
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          placeholder="Type a message..."
          disabled={isCompleted}
          className="flex-1 bg-gray-100 rounded-full px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
        />
        <button 
          type="submit" 
          disabled={!inputText.trim() || isCompleted}
          className="p-3 bg-brand-600 text-white rounded-full disabled:opacity-50 hover:bg-brand-700 transition"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};

// 6. PROFILE
const Profile: React.FC<{ user: User; myItems: Item[] }> = ({ user, myItems }) => {
  return (
    <div className="p-6">
      <div className="flex flex-col items-center mb-8">
        <div className="relative">
            <img src={user.avatar} className="w-24 h-24 rounded-full border-4 border-white shadow-md mb-3" alt={user.name} />
            <div className="absolute bottom-2 right-0 bg-green-500 p-1.5 rounded-full border-2 border-white"></div>
        </div>
        <h1 className="text-xl font-bold">{user.name}</h1>
        <p className="text-gray-500 text-sm flex items-center gap-1 mt-1">
          <MapPin size={14} /> {user.location}
        </p>
        <div className="flex gap-4 mt-4 w-full justify-center">
            <div className="bg-white p-3 rounded-xl shadow-sm border w-24 text-center">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Reputation</p>
                <div className="flex items-center justify-center gap-1 font-bold text-lg text-brand-600">
                    <Star size={18} className="fill-brand-600" /> {user.reputation}
                </div>
            </div>
            <div className="bg-white p-3 rounded-xl shadow-sm border w-24 text-center">
                <p className="text-xs text-gray-500 uppercase tracking-wide">XP Score</p>
                <div className="flex items-center justify-center gap-1 font-bold text-lg text-brand-600">
                    <Trophy size={18} className="text-brand-600" /> {user.xp}
                </div>
            </div>
        </div>
      </div>

      <h2 className="text-lg font-bold mb-4">My Inventory</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3 pb-20">
        {myItems.map(item => (
          <div key={item.id} className="border rounded-xl p-3 bg-white shadow-sm flex flex-col">
            <div className="aspect-square w-full mb-2 bg-gray-100 rounded-lg overflow-hidden">
                <img src={item.imageUrl} className="w-full h-full object-cover" alt={item.title}/>
            </div>
            <p className="font-medium text-xs truncate">{item.title}</p>
            <span className="text-[10px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md mt-1 inline-block self-start">{item.category}</span>
          </div>
        ))}
        {/* Add Item Placeholder */}
        <div className="border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center aspect-square text-gray-400 bg-gray-50 cursor-pointer hover:bg-gray-100 transition">
            <PlusCircle size={32} className="mb-2" />
            <span className="text-xs font-medium">Add Item</span>
        </div>
      </div>
    </div>
  );
};

export default App;