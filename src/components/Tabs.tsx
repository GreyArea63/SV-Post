import { useState, useRef, useEffect } from 'react';
import { X, Plus, Layers } from 'lucide-react';
import { HttpRequest, HttpResponse } from '../types';
import { getMethodColor } from '../utils/methodColors';

interface Tab {
  id: string;
  request: HttpRequest;
  response: HttpResponse | null;
  loading: boolean;
  error: string | null;
}

interface TabsProps {
  tabs: Tab[];
  activeTabId: string;
  onTabClick: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onNewTab: () => void;
  onTabsReorder?: (tabs: Tab[]) => void;
  unsavedTabIds?: Set<string>;
  maxTabs: number;
  onMaxTabsChange: (val: number) => void;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTabId,
  onTabClick,
  onTabClose,
  onNewTab,
  onTabsReorder,
  unsavedTabIds,
  maxTabs,
  onMaxTabsChange,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const tabsContainerRef = useRef<HTMLDivElement>(null);

  // 🔥 Стейты для Combo Box
  const [inputValue, setInputValue] = useState<string>(String(maxTabs));
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Синхронизация инпута с приходящим значением
  useEffect(() => {
    setInputValue(String(maxTabs));
  }, [maxTabs]);

  // Закрытие выпадающего списка по клику вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newTabs = [...tabs];
    const [draggedTab] = newTabs.splice(dragIndex, 1);
    newTabs.splice(dropIndex, 0, draggedTab);

    if (onTabsReorder) {
      onTabsReorder(newTabs);
    }

    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  const handleMiddleClick = (e: React.MouseEvent, tabId: string) => {
    if (e.button === 1) {
      e.preventDefault();
      onTabClose(tabId);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
    }
  };

  // 🔥 Обработка ручного ввода
  const commitLimit = (val: string) => {
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 1 && num <= 99) {
      onMaxTabsChange(num);
      setInputValue(String(num));
    } else {
      setInputValue(String(maxTabs)); // Откат при ошибке
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitLimit(inputValue);
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setInputValue(String(maxTabs));
      e.currentTarget.blur();
    }
  };

  return (
    <div className="h-[32px] bg-[#1e1e1e] border-b border-[rgba(255,255,255,0.08)] flex items-center px-2 shrink-0">
      <div
        ref={tabsContainerRef}
        className="flex-1 flex items-end gap-0.5 overflow-x-auto scrollbar-hide h-full"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTabId;
          const isDragOver = dragOverIndex === index;
          const hasUnsaved = unsavedTabIds?.has(tab.id) ?? false;

          return (
            <div
              key={tab.id}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              onMouseDown={handleMouseDown}
              onMouseUp={(e) => handleMiddleClick(e, tab.id)}
              className={`group flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer transition-all border-t-2 min-w-[120px] max-w-[200px] ${
                isActive
                  ? 'bg-[#252525] border-t-indigo-500 text-gray-200'
                  : isDragOver
                    ? 'bg-[#2d2d2d] border-t-gray-500 text-gray-400'
                    : 'bg-[#1e1e1e] border-t-transparent text-gray-500 hover:bg-[#252525] hover:text-gray-300'
              }`}
              onClick={() => onTabClick(tab.id)}
            >
              <span className={`font-bold text-[10px] ${getMethodColor(tab.request.method)}`}>
                {tab.request.method}
              </span>

              <span className="flex-1 truncate">
                {tab.request.name || 'Untitled'}
              </span>

              {hasUnsaved && !tab.loading && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
                  title="Есть несохранённые изменения"
                />
              )}
              {tab.loading && (
                <div className="w-2.5 h-2.5 border-2 border-gray-500 border-t-gray-300 rounded-full animate-spin shrink-0" />
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onTabClose(tab.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-white/10 rounded transition-all shrink-0"
                aria-label="Закрыть вкладку"
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-1 pl-2 shrink-0 h-full">
        <button
          onClick={onNewTab}
          className="p-1.5 hover:bg-white/5 rounded text-gray-400 hover:text-gray-200 transition-all"
          title="Новая вкладка (Ctrl+T)"
        >
          <Plus size={14} />
        </button>

        {/* 🔥 КАСТОМНЫЙ COMBO BOX (Инпут + Выпадающий список) */}
        <div className="flex items-center gap-2 mr-2 relative" ref={dropdownRef}>
          <Layers size={14} className="text-gray-500" />
          
          <div className="flex h-[24px] rounded border border-[rgba(255,255,255,0.08)] bg-[#2d2d2d] focus-within:border-indigo-500/50 transition-all overflow-hidden">
            
            {/* Поле ручного ввода */}
            <input
              type="number"
              min="1"
              max="99"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onBlur={() => commitLimit(inputValue)}
              onKeyDown={handleInputKeyDown}
              className="w-[36px] pl-2 bg-transparent text-[11px] text-gray-300 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            
            <span className="text-[11px] text-gray-400 mr-1 flex items-center pointer-events-none">
              вкладок
            </span>

            {/* Кнопка открытия выпадающего списка */}
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="px-1.5 bg-[#363636] hover:bg-[#444] text-gray-400 hover:text-gray-200 transition-colors flex items-center justify-center border-l border-[rgba(255,255,255,0.05)]"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Сам выпадающий список */}
          {isDropdownOpen && (
            <div className="absolute top-full right-0 mt-1 w-[120px] bg-[#252525] border border-[rgba(255,255,255,0.1)] rounded-lg shadow-2xl py-1 z-50 max-h-48 overflow-y-auto">
              {[1, 2, 3, 4, 5, 10, 15, 20, 30].map(num => (
                <button
                  key={num}
                  onClick={() => {
                    onMaxTabsChange(num);
                    setInputValue(String(num));
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-[11px] hover:bg-indigo-500/20 hover:text-indigo-300 transition-colors ${
                    maxTabs === num ? 'text-indigo-400 font-medium' : 'text-gray-300'
                  }`}
                >
                  {num} вкладок
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};