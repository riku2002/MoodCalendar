import React, { useEffect, useState } from 'react';
import { MoodEntry } from '../types';
import { useStore } from '../store';
import { t } from '../i18n';

interface Props {
  dateISO: string;
  initial?: MoodEntry;
  onSave: (entry: Partial<MoodEntry>) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const moods = [1, 2, 3, 4, 5];

export const EntryModal: React.FC<Props> = ({ dateISO, initial, onSave, onDelete, onClose }) => {
  const { tags } = useStore();
  const [mood, setMood] = useState<number>(initial?.mood || 3);
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.tags || []);
  const [note, setNote] = useState<string>(initial?.note || '');

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Enter' && e.target instanceof HTMLElement && e.target.tagName !== 'TEXTAREA') {
        handleSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const toggleTag = (id: string) => {
    setSelectedTags((prev) => {
      if (prev.includes(id)) return prev.filter((t) => t !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleSave = () => {
    onSave({ dateISO, mood: mood as any, tags: selectedTags, note });
    onClose();
  };

  const handleDelete = () => {
    if (onDelete && initial) {
      onDelete(initial.id);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-white dark:bg-gray-800 p-4 rounded space-y-2 w-80">
        <h2 className="font-bold">{dateISO}</h2>
        <div className="flex justify-between">
          {moods.map((m) => (
            <button
              key={m}
              onClick={() => setMood(m)}
              className={`w-10 h-10 rounded-full border ${mood === m ? 'bg-blue-500' : ''}`}
              aria-label={t('mood' + m)}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => toggleTag(tag.id)}
              className={`px-2 py-1 rounded text-sm border ${selectedTags.includes(tag.id) ? 'bg-gray-300' : ''}`}
            >
              {tag.name}
            </button>
          ))}
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 140))}
          className="w-full border rounded p-1"
          maxLength={140}
        />
        <div className="flex justify-end gap-2">
          {onDelete && initial && (
            <button onClick={handleDelete} className="text-red-600">
              {t('delete')}
            </button>
          )}
          <button onClick={onClose}>{t('cancel')}</button>
          <button onClick={handleSave} className="font-bold">
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EntryModal;
