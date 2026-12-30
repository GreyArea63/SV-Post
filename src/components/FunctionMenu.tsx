import { useState, useRef, useEffect, useMemo, memo } from 'react';
import { Download, Upload, X, Settings, Trash2, Database, FileJson, Menu, Terminal, Sparkles } from 'lucide-react';
import { SnowflakeIcon } from './Snowfall';
import { Collection, Environment, KeyValuePair } from '../types';
import {
  detectPostmanFileType,
  convertPostmanCollectionToApp,
  convertPostmanEnvToApp,
  convertPostmanGlobalsToApp,
} from '../utils/helpers';
import { storage } from '../utils/storage';

interface FunctionMenuProps {
  onImport: (collections: Collection[]) => void;
  onExportAll: () => void;
  collections: Collection[];
  onOpenEnvManager: () => void;
  onOpenJsonBuilder: () => void;
  onClearHistory?: () => void;
  onClearAll?: () => void;
  onImportCurl: () => void;
  onOpenMultitool: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
}

interface Notification {
  type: 'success' | 'error' | 'info';
  message: string;
}

interface MenuItem {
  icon: React.ReactNode;
  label: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  toggle?: boolean;
}

// ============================================================
// ТУМБЛЕР (toggle switch)
// ============================================================
const ToggleSwitch = memo(({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
    className={`relative inline-flex items-center w-[34px] h-[18px] rounded-full transition-colors duration-200 flex-shrink-0 ${
      checked ? 'bg-indigo-500' : 'bg-[#3a3a3a]'
    }`}
  >
    <span
      className={`inline-block w-[14px] h-[14px] bg-white rounded-full shadow transform transition-transform duration-200 ${
        checked ? 'translate-x-[17px]' : 'translate-x-[2px]'
      }`}
    />
  </button>
));
ToggleSwitch.displayName = 'ToggleSwitch';

export const FunctionMenu: React.FC<FunctionMenuProps> = ({
  onImport,
  onExportAll,
  collections,
  onOpenEnvManager,
  onOpenJsonBuilder,
  onClearHistory,
  onClearAll,
  onImportCurl,
  onOpenMultitool,
  snowEnabled,
  onToggleSnow,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notification, setNotification] = useState<Notification | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const notificationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (notification) {
      if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);
      notificationTimerRef.current = setTimeout(() => setNotification(null), 3000);
    }
    return () => {
      if (notificationTimerRef.current) clearTimeout(notificationTimerRef.current);
    };
  }, [notification]);

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ type, message });
  };

  const handleImportClick = () => {
    setIsOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      // ✅ 1. Проверка на родной формат SV-Post (environments)
      if (data.type === 'sv-post-environments' && Array.isArray(data.environments)) {
        const envs: Environment[] = data.environments;
        const globals: KeyValuePair[] = data.globalVariables || [];
        
        const currentEnvs = await storage.getEnvironments();
        const mergedEnvs = [...currentEnvs];
        envs.forEach(newEnv => {
          const idx = mergedEnvs.findIndex(e => e.name === newEnv.name);
          if (idx >= 0) mergedEnvs[idx] = newEnv;
          else mergedEnvs.push(newEnv);
        });
        await storage.saveEnvironments(mergedEnvs);
        
        if (globals.length > 0) {
          const currentGlobals = await storage.getGlobalVariables();
          const mergedGlobals = [...currentGlobals];
          globals.forEach(newVar => {
            const idx = mergedGlobals.findIndex(g => g.key === newVar.key);
            if (idx >= 0) mergedGlobals[idx] = newVar;
            else mergedGlobals.push(newVar);
          });
          await storage.saveGlobalVariables(mergedGlobals);
        }
        showNotification('success', `Импортировано окружений: ${envs.length}`);
        setTimeout(() => window.location.reload(), 1000);
        return;
      }

      // ✅ 2. Проверка на Postman Environment / Globals
      const fileType = detectPostmanFileType(data);
      if (fileType === 'environment' || fileType === 'globals') {
        const currentEnvs = await storage.getEnvironments();
        const currentGlobals = await storage.getGlobalVariables();
        
        if (fileType === 'environment') {
          const importedEnv = convertPostmanEnvToApp(data);
          const idx = currentEnvs.findIndex(e => e.name === importedEnv.name);
          if (idx >= 0) currentEnvs[idx] = importedEnv;
          else currentEnvs.push(importedEnv);
          await storage.saveEnvironments(currentEnvs);
          showNotification('success', `Окружение "${importedEnv.name}" импортировано`);
        } else {
          const importedGlobals = convertPostmanGlobalsToApp(data);
          importedGlobals.forEach(newVar => {
            const idx = currentGlobals.findIndex(g => g.key === newVar.key);
            if (idx >= 0) currentGlobals[idx] = newVar;
            else currentGlobals.push(newVar);
          });
          await storage.saveGlobalVariables(currentGlobals);
          showNotification('success', `Глобальные переменные импортированы`);
        }
        setTimeout(() => window.location.reload(), 1000);
        return;
      }

      // ✅ 3. Импорт коллекций (существующая логика)
      let importedCollections: Collection[] = [];
      if (fileType === 'collection') {
        importedCollections = [convertPostmanCollectionToApp(data)];
      } else if (data.collections && Array.isArray(data.collections)) {
        importedCollections = data.collections;
      } else if (Array.isArray(data)) {
        importedCollections = data;
      } else {
        throw new Error('Неверный формат файла. Ожидается Postman Collection, Postman Environment или SV-Post export.');
      }

      const validCollections = importedCollections
        .filter((c: any) => c && typeof c === 'object' && c.id && c.name)
        .map((c: any) => ({
          ...c,
          folders: Array.isArray(c.folders) ? c.folders : [],
          requests: Array.isArray(c.requests) ? c.requests : [],
        }));

      if (validCollections.length === 0) {
        throw new Error('Не найдено валидных коллекций');
      }

      onImport(validCollections);
      showNotification('success', `Импортировано коллекций: ${validCollections.length}`);
    } catch (err: any) {
      showNotification('error', `Ошибка: ${err.message || 'неизвестно'}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExportClick = () => {
    setIsOpen(false);
    if (collections.length === 0) {
      showNotification('error', 'Нет коллекций для экспорта');
      return;
    }
    try {
      onExportAll();
      showNotification('success', `Экспортировано: ${collections.length} колл.`);
    } catch (err: any) {
      showNotification('error', `Ошибка: ${err.message}`);
    }
  };

  const handleShowStorageInfo = async () => {
    const stats = await storage.getStorageStats();
    showNotification('info', `IndexedDB: ${(stats.totalSize / 1024).toFixed(1)} KB`);
    setIsOpen(false);
  };

  const handleClearHistory = async () => {
    if (window.confirm('Очистить историю запросов?')) {
      await storage.clearHistory();
      if (onClearHistory) onClearHistory();
      showNotification('success', 'История очищена');
      setIsOpen(false);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Удалить ВСЕ данные приложения? Это действие необратимо.')) {
      await storage.clearAllData();
      if (onClearAll) onClearAll();
      showNotification('success', 'Все данные очищены');
      setIsOpen(false);
    }
  };

  const menuSections = useMemo<{ title: string; items: MenuItem[] }[]>(() => [
    {
      title: 'Коллекции',
      items: [
        { icon: <Upload size={14} />, label: 'Импорт', description: 'Postman / SV-Post', onClick: handleImportClick },
        { icon: <Download size={14} />, label: 'Экспорт', description: `${collections.length} колл.`, onClick: handleExportClick, disabled: collections.length === 0 },
      ]
    },
    {
      title: 'Запрос',
      items: [
        {
          icon: <Terminal size={14} />,
          label: 'Импорт из cURL',
          description: 'Вставить curl-команду',
          onClick: () => { setIsOpen(false); onImportCurl(); }
        },
        {
          icon: <Sparkles size={14} />,
          label: 'Multitool',
          description: '7 инструментов преобразования',
          onClick: () => { setIsOpen(false); onOpenMultitool(); }
        },
      ]
    },
    {
      title: 'Runner',
      items: [
        { icon: <FileJson size={14} />, label: 'Собрать JSON', description: 'Данные для Runner', onClick: () => { setIsOpen(false); onOpenJsonBuilder(); } },
      ]
    },
    {
      title: 'Настройки',
      items: [
        { icon: <Settings size={14} />, label: 'Окружения', description: 'Переменные', onClick: () => { setIsOpen(false); onOpenEnvManager(); } },
        { icon: <Database size={14} />, label: 'Хранилище', description: 'Статистика', onClick: handleShowStorageInfo },
      ]
    },
    {
      title: 'Оформление',
      items: [
        {
          icon: <SnowflakeIcon size={14} />,
          label: 'Снегопад',
          description: snowEnabled ? 'Включён' : 'Выключен',
          onClick: () => onToggleSnow(),
          toggle: true,
        },
      ]
    },
    {
      title: 'Очистка',
      items: [
        {
          icon: <Trash2 size={14} />,
          label: 'История',
          description: 'Удалить',
          danger: true,
          onClick: handleClearHistory
        },
        {
          icon: <Trash2 size={14} />,
          label: 'Все данные',
          description: 'Полный сброс',
          danger: true,
          onClick: handleClearAll
        },
      ]
    }
  ], [
    collections.length, 
    handleImportClick, 
    handleExportClick, 
    handleShowStorageInfo, 
    handleClearHistory, 
    handleClearAll, 
    onOpenJsonBuilder, 
    onOpenEnvManager, 
    onImportCurl, 
    onOpenMultitool, 
    snowEnabled, 
    onToggleSnow
  ]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs transition-all ${
          isOpen 
            ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' 
            : 'bg-[#2d2d2d] hover:bg-[#3d3d3d] text-gray-300 border border-[rgba(255,255,255,0.08)]'
        }`}
        aria-label="Открыть меню функций"
      >
        <Menu size={12} />
        <span>Функции</span>
      </button>
      
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-64 bg-[#1e1e1e] border border-[rgba(255,255,255,0.08)] rounded-lg shadow-2xl z-50 overflow-hidden animate-scale-in">
          {menuSections.map((section, sIdx) => (
            <div key={sIdx} className={sIdx > 0 ? 'border-t border-[rgba(255,255,255,0.08)]' : ''}>
              <div className="px-3 py-1.5 text-[9px] font-semibold text-gray-500 uppercase tracking-wider">
                {section.title}
              </div>
              {section.items.map((item, iIdx) => {
                const rowClass = `w-full flex items-center gap-2 px-3 py-2 transition-all text-left ${
                  item.disabled
                    ? 'opacity-40 cursor-not-allowed'
                    : item.danger
                      ? 'hover:bg-red-500/10 text-red-400 cursor-pointer'
                      : 'hover:bg-white/5 text-gray-300 cursor-pointer'
                }`;
                
                return (
                  <div
                    key={iIdx}
                    role="button"
                    tabIndex={item.disabled ? -1 : 0}
                    onClick={item.disabled ? undefined : item.onClick}
                    onKeyDown={(e) => {
                      if (!item.disabled && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        item.onClick();
                      }
                    }}
                    className={rowClass}
                  >
                    <div className={`flex-shrink-0 ${item.danger ? 'text-red-400' : 'text-indigo-400'}`}>
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium">{item.label}</div>
                      <div className={`text-[10px] ${item.danger ? 'text-red-400/60' : 'text-gray-500'}`}>
                        {item.description}
                      </div>
                    </div>
                    {item.toggle && (
                      <ToggleSwitch
                        checked={snowEnabled}
                        onChange={() => onToggleSnow()}
                        label="Снегопад"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
      
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
      />
      
      {notification && (
        <div className={`fixed top-16 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-lg shadow-lg z-[100] flex items-center gap-2 animate-fade-in bg-[#1e1e1e] border ${
          notification.type === 'success' ? 'border-emerald-500/30 text-emerald-400' :
          notification.type === 'error' ? 'border-red-500/30 text-red-400' :
          'border-blue-500/30 text-blue-400'
        }`}>
          <span className="text-xs">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="hover:opacity-70" aria-label="Закрыть уведомление">
            <X size={12} />
          </button>
        </div>
      )}
    </div>
  );
};