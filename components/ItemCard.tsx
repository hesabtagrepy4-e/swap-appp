import React from 'react';
import { MapPin, User as UserIcon } from 'lucide-react';
import { Item, User } from '../types';

interface ItemCardProps {
  item: Item;
  owner?: User;
  onClick: () => void;
}

const ItemCard: React.FC<ItemCardProps> = ({ item, owner, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden cursor-pointer hover:shadow-md transition-shadow flex flex-col"
    >
      <div className="relative aspect-square bg-gray-100 w-full overflow-hidden">
        <img 
          src={item.imageUrl} 
          alt={item.title} 
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full text-[10px] font-semibold text-brand-700 shadow-sm">
          {item.category}
        </div>
      </div>
      <div className="p-2.5">
        <h3 className="font-semibold text-gray-900 text-sm truncate">{item.title}</h3>
        
        {owner && (
          <div className="flex flex-col mt-1 text-[10px] text-gray-500 gap-0.5">
            <div className="flex items-center">
              <UserIcon size={10} className="mr-1" />
              <span className="truncate max-w-[80px]">{owner.name}</span>
            </div>
            <div className="flex items-center">
              <MapPin size={10} className="mr-1" />
              <span className="truncate">{owner.location}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ItemCard;