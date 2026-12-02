import { useState, useMemo } from 'react';
import { X, Folder, FolderOpen } from 'lucide-react';
import { Collection } from '../types';

interface MoveRequestModalProps {
  collections: Collection[];
  requestName: string;
  onConfirm: (targetCollectionId: string, targetFolderId: string | null) => void;
  onClose: () => void;
}

export const MoveRequestModal: React.FC<MoveRequestModalProps> = ({
  collections,
  requestName,
  onConfirm,
  onClose,
}) => {
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(collections[0]?.id || '');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);

  // Собираем плоский список папок для выбранной коллекции
  const availableFolders = useMemo(() => {
    const collection = collections.find(c => c.id === selectedCollectionId);
    if (!collection) return [];

    const flatten = (folders: any[], prefix = ''): { id: string; label: string }[] => {
      let result: { id: string; label: string }[] = [];
      for (const f of folders) {
        const path = prefix ? `${prefix} / ${f.name}` : f.name;
        result.push({ id: f.id, label: path });
        if (f.folders && f.folders.length > 0) {
          result = [...result, ...flatten(f.folders, path)];
        }
      }
      return result;
    };

    return flatten(collection.folders);
  }, [collections, selectedCollectionId]);

  const handleCollectionChange = (id: string) => {
    setSelectedCollectionId(id);
    setSelectedFolderId(null); // Сбрасываем папку при смене коллекции
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[500] p-4 animate-scale-in">
      <div className="bg-[#1e1e1e] border border-[rgba(255,255,255,0.08)] rounded-lg shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[rgba(255,255,255,0.08)]">
          <h3 className="text-sm font-bold text-gray-200">Переместить запрос</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-white/5 rounded transition-all">
            <X size={16} className="text-gray-400" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-gray-400">
            Выберите новое место для запроса <span className="text-gray-200 font-medium">"{requestName}"</span>
          </p>

          <div>
            <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1.5">
              Коллекция
            </label>
            <select
              value={selectedCollectionId}
              onChange={(e) => handleCollectionChange(e.target.value)}
              className="w-full px-3 py-2 bg-[#252525] border border-[rgba(255,255,255,0.08)] rounded-lg text-sm text-gray-300 focus:outline-none focus:border-indigo-500/50"
            >
              {collections.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-medium text-gray-400 uppercase tracking-wider mb-1.5">
              Папка
            </label>
            <select
              value={selectedFolderId || ''}
              onChange={(e) => setSelectedFolderId(e.target.value || null)}
              className="w-full px-3 py-2 bg-[#252525] border border-[rgba(255,255,255,0.08)] rounded-lg text-sm text-gray-300 focus:outline-none focus:border-indigo-500/50"
            >
              <option value="">📁 Корень коллекции</option>
              {availableFolders.map(f => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[rgba(255,255,255,0.08)] flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 bg-[#2d2d2d] hover:bg-[#363636] text-gray-300 rounded-lg text-xs font-medium transition-all">
            Отмена
          </button>
          <button
            onClick={() => onConfirm(selectedCollectionId, selectedFolderId)}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium transition-all"
          >
            Переместить
          </button>
        </div>
      </div>
    </div>
  );
};